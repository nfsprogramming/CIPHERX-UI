const signale = require("signale");
const {app, BrowserWindow, dialog, shell} = require("electron");
const identity = require("./identity.config.js");
const SERVICE_WINDOWS = new Set(); // webContents id -> marks service bootloader windows
const {spawn} = require("child_process");
const net = require("net");

process.on("uncaughtException", e => {
    signale.fatal(e);
    dialog.showErrorBox(`${identity.productName} crashed`, e.message || "Cannot retrieve error message.");
    if (tty) {
        tty.close();
    }
    if (extraTtys) {
        Object.keys(extraTtys).forEach(key => {
            if (extraTtys[key] !== null) {
                extraTtys[key].close();
            }
        });
    }
    process.exit(1);
});

signale.start(`Starting ${identity.productName} v${identity.version}`);
signale.info(`Developer: ${identity.developer} | License: ${identity.license}`);
signale.info(`With Node ${process.versions.node} and Electron ${process.versions.electron}`);
signale.info(`Renderer is Chrome ${process.versions.chrome}`);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
    signale.fatal(`Error: Another instance of ${identity.productName} is already running. Cannot proceed.`);
    app.exit(1);
}

signale.time("Startup");

const electron = require("electron");
require('@electron/remote/main').initialize()
const ipc = electron.ipcMain;
const path = require("path");
const url = require("url");
const fs = require("fs");
const which = require("which");
const wsl = require("./wsl.js");
const Terminal = require("./classes/terminal.class.js").Terminal;

ipc.on("log", (e, type, content) => {
    signale[type](content);
});

var win, tty, extraTtys;
const settingsFile = path.join(electron.app.getPath("userData"), "settings.json");
const shortcutsFile = path.join(electron.app.getPath("userData"), "shortcuts.json");
const lastWindowStateFile = path.join(electron.app.getPath("userData"), "lastWindowState.json");
const themesDir = path.join(electron.app.getPath("userData"), "themes");
const innerThemesDir = path.join(__dirname, "assets/themes");
const kblayoutsDir = path.join(electron.app.getPath("userData"), "keyboards");
const innerKblayoutsDir = path.join(__dirname, "assets/kb_layouts");
const fontsDir = path.join(electron.app.getPath("userData"), "fonts");
const innerFontsDir = path.join(__dirname, "assets/fonts");

// Unset proxy env variables to avoid connection problems on the internal websockets
// See #222
if (process.env.http_proxy) delete process.env.http_proxy;
if (process.env.https_proxy) delete process.env.https_proxy;

// Only bypass GPU acceleration blocklist on Linux where X11/Mesa requires it
if (process.platform === "linux") {
    app.commandLine.appendSwitch("ignore-gpu-blocklist");
    app.commandLine.appendSwitch("enable-gpu-rasterization");
    app.commandLine.appendSwitch("enable-video-decode");
}

// Support explicit software rendering fallback for systems with driver/overlay issues
if (process.argv.includes("--disable-gpu")) {
    app.disableHardwareAcceleration();
}

app.on("gpu-process-crashed", (event, killed) => {
    signale.warn("Chromium GPU process crashed; fallen back to software rendering.");
});

// Fix userData folder not setup on Windows
try {
    fs.mkdirSync(electron.app.getPath("userData"));
    signale.info(`Created config dir at ${electron.app.getPath("userData")}`);
} catch(e) {
    signale.info(`Base config dir is ${electron.app.getPath("userData")}`);
}
// Create default settings file
if (!fs.existsSync(settingsFile)) {
    fs.writeFileSync(settingsFile, JSON.stringify({
        shell: (process.platform === "win32") ? "powershell.exe" : "bash",
        shellArgs: '',
        useWsl: false,
        wslDistro: "Ubuntu",
        cwd: electron.app.getPath("userData"),
        keyboard: "en-US",
        theme: identity.defaultTheme || "cipherx",
        termFontSize: 15,
        audio: true,
        audioVolume: 1.0,
        disableFeedbackAudio: false,
        clockHours: 24,
        pingAddr: "1.1.1.1",
        port: 3000,
        nointro: false,
        nocursor: false,
        forceFullscreen: true,
        allowWindowed: false,
        reducedMotion: false,
        cipherxPath: "",
        termStartupBanner: true,
        clipboardShortcutMode: "modern",
        excludeThreadsFromToplist: true,
        hideDotfiles: false,
        fsListView: false,
        experimentalGlobeFeatures: false,
        experimentalFeatures: false
    }, "", 4));
    signale.info(`Default settings written to ${settingsFile}`);
}
// Create default shortcuts file
if (!fs.existsSync(shortcutsFile)) {
    fs.writeFileSync(shortcutsFile, JSON.stringify([
        { type: "app", trigger: "Ctrl+Shift+C", action: "COPY", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+V", action: "PASTE", enabled: true },
        { type: "app", trigger: "Ctrl+Tab", action: "NEXT_TAB", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+Tab", action: "PREVIOUS_TAB", enabled: true },
        { type: "app", trigger: "Ctrl+X", action: "TAB_X", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+S", action: "SETTINGS", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+K", action: "SHORTCUTS", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+X", action: "CIPHERX_WORKBENCH", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+G", action: "FIREWALL_SHIELD", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+F", action: "FUZZY_SEARCH", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+L", action: "FS_LIST_VIEW", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+H", action: "FS_DOTFILES", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+P", action: "KB_PASSMODE", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+I", action: "DEV_DEBUG", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+F5", action: "DEV_RELOAD", enabled: true },
        { type: "shell", trigger: "Ctrl+Shift+Alt+Space", action: "neofetch", linebreak: true, enabled: false }
    ], "", 4));
    signale.info(`Default keymap written to ${shortcutsFile}`);
}
//Create default window state file
if(!fs.existsSync(lastWindowStateFile)) {
    fs.writeFileSync(lastWindowStateFile, JSON.stringify({
        useFullscreen: true
    }, "", 4));
    signale.info(`Default last window state written to ${lastWindowStateFile}`);
}

// Copy default themes & keyboard layouts & fonts
signale.pending("Mirroring internal assets...");
try {
    fs.mkdirSync(themesDir);
} catch(e) {
    // Folder already exists
}
fs.readdirSync(innerThemesDir).forEach(e => {
    fs.writeFileSync(path.join(themesDir, e), fs.readFileSync(path.join(innerThemesDir, e), {encoding:"utf-8"}));
});
try {
    fs.mkdirSync(kblayoutsDir);
} catch(e) {
    // Folder already exists
}
fs.readdirSync(innerKblayoutsDir).forEach(e => {
    fs.writeFileSync(path.join(kblayoutsDir, e), fs.readFileSync(path.join(innerKblayoutsDir, e), {encoding:"utf-8"}));
});
try {
    fs.mkdirSync(fontsDir);
} catch(e) {
    // Folder already exists
}
fs.readdirSync(innerFontsDir).forEach(e => {
    fs.writeFileSync(path.join(fontsDir, e), fs.readFileSync(path.join(innerFontsDir, e)));
});

// Version history logging
const versionHistoryPath = path.join(electron.app.getPath("userData"), "versions_log.json");
var versionHistory = fs.existsSync(versionHistoryPath) ? require(versionHistoryPath) : {};
var version = app.getVersion();
if (typeof versionHistory[version] === "undefined") {
	versionHistory[version] = {
		firstSeen: Date.now(),
		lastSeen: Date.now()
	};
} else {
	versionHistory[version].lastSeen = Date.now();
}
fs.writeFileSync(versionHistoryPath, JSON.stringify(versionHistory, 0, 2), {encoding:"utf-8"});

function createWindow(settings) {
    signale.info("Creating window...");

    let display;
    if (!isNaN(settings.monitor)) {
        display = electron.screen.getAllDisplays()[settings.monitor] || electron.screen.getPrimaryDisplay();
    } else {
        display = electron.screen.getPrimaryDisplay();
    }
    let {x, y, width, height} = display.bounds;
    width++; height++;
    win = new BrowserWindow({
        title: identity.displayName,
        x,
        y,
        width,
        height,
        show: false,
        resizable: true,
        movable: settings.allowWindowed || false,
        fullscreen: settings.forceFullscreen || false,
        autoHideMenuBar: true,
        frame: settings.allowWindowed || false,
        backgroundColor: '#000000',
        webPreferences: {
            devTools: true,
	    enableRemoteModule: true,
            contextIsolation: false,
            backgroundThrottling: false,
            webSecurity: true,
            nodeIntegration: true,
            nodeIntegrationInSubFrames: false,
            allowRunningInsecureContent: false,
            experimentalFeatures: settings.experimentalFeatures || false
        }
    });

    win.loadURL(url.format({
        pathname: path.join(__dirname, 'ui.html'),
        protocol: 'file:',
        slashes: true
    }));

    signale.complete("Frontend window created!");
    if (process.argv.includes("--debug")) {
        win.webContents.openDevTools();
    }
    win.show();
    if (!settings.allowWindowed) {
        win.setResizable(false);
    } else if (!require(lastWindowStateFile)["useFullscreen"]) {
        win.setFullScreen(false);
    }

    signale.watch("Waiting for frontend connection...");
}

app.on('ready', async () => {
    signale.pending(`Loading settings file...`);
    let settings = require(settingsFile);

    if (wsl.isWslTarget(settings)) {
        settings.shell = "wsl.exe";
        if (!settings.shellArgs || settings.shellArgs.trim() === "") {
            settings.shellArgs = `-d ${settings.wslDistro || wsl.getDefaultDistro()}`;
        }
    }

    signale.pending(`Resolving shell path...`);
    settings.shell = await which(settings.shell).catch(e => {
        if (wsl.isWslTarget(settings)) {
            return "wsl.exe";
        }
        throw(e);
    });
    signale.info(`Shell found at ${settings.shell}`);
    signale.success(`Settings loaded!`);

    if (!require("fs").existsSync(settings.cwd)) throw new Error("Configured cwd path does not exist.");

    // See #366
    let cleanEnv;
    if (wsl.isWslTarget(settings)) {
        cleanEnv = Object.assign({}, process.env);
    } else {
        cleanEnv = await require("shell-env")(settings.shell).catch(e => {
            signale.warn("shell-env probe failed, using process.env: " + e.message);
            return Object.assign({}, process.env);
        });
    }

    Object.assign(cleanEnv, {
        TERM: "xterm-256color",
        COLORTERM: "truecolor",
        TERM_PROGRAM: identity.productName,
        TERM_PROGRAM_VERSION: identity.version,
        CIPHERX_ENGINE: `${identity.productName} Core v${identity.version}`
    }, settings.env);

    signale.pending(`Creating new terminal process on port ${settings.port || '3000'}`);
    tty = new Terminal({
        role: "server",
        shell: settings.shell,
        params: settings.shellArgs || '',
        useWsl: wsl.isWslTarget(settings),
        wslDistro: settings.wslDistro || wsl.getDefaultDistro(),
        cwd: settings.cwd,
        env: cleanEnv,
        port: settings.port || 3000
    });
    signale.success(`Terminal back-end initialized!`);
    tty.onclosed = (code, signal) => {
        tty.ondisconnected = () => {};
        signale.complete("Terminal exited", code, signal);
        app.quit();
    };
    tty.onopened = () => {
        signale.success("Connected to frontend!");
        signale.timeEnd("Startup");
    };
    tty.onresized = (cols, rows) => {
        signale.info("Resized TTY to ", cols, rows);
    };
    tty.ondisconnected = () => {
        signale.error("Lost connection to frontend");
        signale.watch("Waiting for frontend connection...");
    };

    // Support for multithreaded systeminformation calls
    signale.pending("Starting multithreaded calls controller...");
    require("./_multithread.js");

    createWindow(settings);

    // Support for more terminals, used for creating tabs (currently limited to 4 extra terms)
    extraTtys = {};
    let basePort = settings.port || 3000;
    basePort = Number(basePort) + 2;

    for (let i = 0; i < 4; i++) {
        extraTtys[basePort+i] = null;
    }

    ipc.on("ttyspawn", (e, arg) => {
        let port = null;
        Object.keys(extraTtys).forEach(key => {
            if (extraTtys[key] === null && port === null) {
                extraTtys[key] = {};
                port = key;
            }
        });

        if (port === null) {
            signale.error("TTY spawn denied (Reason: exceeded max TTYs number)");
            e.sender.send("ttyspawn-reply", "ERROR: max number of ttys reached");
        } else {
            signale.pending(`Creating new TTY process on port ${port}`);
            let term = new Terminal({
                role: "server",
                shell: settings.shell,
                params: settings.shellArgs || '',
                useWsl: wsl.isWslTarget(settings),
                wslDistro: settings.wslDistro || wsl.getDefaultDistro(),
                cwd: tty.tty._cwd || settings.cwd,
                env: cleanEnv,
                port: port
            });
            signale.success(`New terminal back-end initialized at ${port}`);
            term.onclosed = (code, signal) => {
                term.ondisconnected = () => {};
                term.wss.close();
                signale.complete(`TTY exited at ${port}`, code, signal);
                extraTtys[term.port] = null;
                term = null;
            };
            term.onopened = pid => {
                signale.success(`TTY ${port} connected to frontend (process PID ${pid})`);
            };
            term.onresized = () => {};
            term.ondisconnected = () => {
                term.onclosed = () => {};
                term.close();
                term.wss.close();
                extraTtys[term.port] = null;
                term = null;
            };

            extraTtys[port] = term;
            e.sender.send("ttyspawn-reply", "SUCCESS: "+port);
        }
    });

    // Backend support for theme and keyboard hotswitch
    let themeOverride = null;
    let kbOverride = null;
    ipc.on("getThemeOverride", (e, arg) => {
        e.sender.send("getThemeOverride", themeOverride);
    });
    ipc.on("getKbOverride", (e, arg) => {
        e.sender.send("getKbOverride", kbOverride);
    });
    ipc.on("setThemeOverride", (e, arg) => {
        if (typeof arg === "string" && /^[a-zA-Z0-9_\-\.\s]+$/.test(arg) && !arg.includes("..")) {
            themeOverride = arg;
        } else {
            signale.warn("Rejected invalid themeOverride IPC payload:", arg);
        }
    });
    ipc.on("setKbOverride", (e, arg) => {
        if (typeof arg === "string" && /^[a-zA-Z0-9_\-\.\s]+$/.test(arg) && !arg.includes("..")) {
            kbOverride = arg;
        } else {
            signale.warn("Rejected invalid kbOverride IPC payload:", arg);
        }
    });

    // =========================================================
    // UNIFIED SERVICE ENGINE — no per-service tabs.
    // One button in the shell opens a NEW bootloader window per
    // service; the window inherits the active CIPHERX theme.
    // =========================================================
    const serviceWindows = {};
    ipc.on("openServiceWindow", (e, payload) => {
        if (!payload || typeof payload.service !== "string" || !/^[a-z_]{1,32}$/.test(payload.service)) {
            signale.warn("Rejected invalid openServiceWindow payload");
            return;
        }
        const svcId = payload.service;

        // Bring the existing service window forward instead of stacking
        if (serviceWindows[svcId] && !serviceWindows[svcId].isDestroyed()) {
            serviceWindows[svcId].show();
            serviceWindows[svcId].focus();
            return;
        }

        let display;
        if (!isNaN(settings.monitor)) {
            display = electron.screen.getAllDisplays()[settings.monitor] || electron.screen.getPrimaryDisplay();
        } else {
            display = electron.screen.getPrimaryDisplay();
        }

        const svcDisplay = new BrowserWindow({
            title: payload.title || identity.displayName + " // SERVICE",
            x: display.bounds.x,
            y: display.bounds.y,
            width: display.workArea.width,
            height: display.workArea.height,
            show: true,
            resizable: true,
            movable: settings.allowWindowed || false,
            fullscreen: settings.forceFullscreen || false,
            autoHideMenuBar: true,
            frame: settings.allowWindowed || false,
            backgroundColor: "#000000",
            webPreferences: {
                devTools: true,
                enableRemoteModule: true,
                contextIsolation: false,
                backgroundThrottling: false,
                webSecurity: true,
                nodeIntegration: true,
                nodeIntegrationInSubFrames: false,
                allowRunningInsecureContent: false,
                experimentalFeatures: settings.experimentalFeatures || false
            }
        });

        const target = url.format({
            pathname: path.join(__dirname, "service_boot.html"),
            protocol: "file:",
            slashes: true
        }) + `?service=${encodeURIComponent(svcId)}&theme=${encodeURIComponent((typeof payload.themeName === "string" && payload.themeName) ? payload.themeName : identity.defaultTheme || "cipherx")}`;

        const contents = svcDisplay.webContents;
        SERVICE_WINDOWS.add(contents.id);
        signale.pending(`Booting ${svcId} service window with theme "${payload.themeName || identity.defaultTheme}"...`);
        contents.loadURL(target);
        svcDisplay.on("closed", () => {
            SERVICE_WINDOWS.delete(contents.id);
            signale.complete(`${svcId} service window closed.`);
            delete serviceWindows[svcId];
        });
        if (!settings.allowWindowed) {
            svcDisplay.setResizable(false);
        }
        serviceWindows[svcId] = svcDisplay;
    });

    // Hand over the service window to its located runtime when granted
    ipc.on("openServiceRuntime", (e, payload) => {
        if (!payload || typeof payload.target !== "string" || !SERVICE_WINDOWS.has(e.sender.id)) {
            signale.warn("Rejected openServiceRuntime handoff");
            return;
        }
        const target = ({http: "http:", https: "https:", file: "file:"})[payload.target.split(":")[0]];
        if (!target) {
            signale.warn("Allowed service runtimes: http:, https:, file:");
            return;
        }
        e.sender.loadURL(payload.target.replace(/\\\\/g, "\\"));
    });

    // =========================================================
    // SERVICE RELAY MANAGER — a service that is not running yet
    // is brought ONLINE by CIPHERX itself: first boot installs the
    // runtime packages and starts the dev relay automatically.
    // =========================================================
    const SERVICE_RELAYS = {
        gods_eye: {
            id: "gods_eye",
            root: path.join(__dirname, "..", "Gods Eye"),
            port: () => Number(settings.godsEyePort) || 5173,
            installCmd: ["npm", ["install", "--no-audit", "--no-fund"]],
            serveCmd: ["npm", ["run", "dev", "--", "--strictPort"]],
            logName: "gods_eye_relay.log"
        }
    };
    const relayProcs = {};

    const tcpProbe = (port, host) => new Promise(resolve => {
        const sock = net.createConnection({host, port});
        const done = ok => {
            sock.destroy();
            resolve(ok);
        };
        sock.once("connect", () => done(true));
        sock.once("error", () => done(false));
        sock.setTimeout(900, () => done(false));
    });

    // Dual-stack: the relay may bind ::1 (IPv6) only on some machines.
    const portOpen = async port =>
        (await tcpProbe(port, "127.0.0.1")) || (await tcpProbe(port, "::1"));

    const waitForPort = async (port, timeoutMs, onTick) => {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
            if (await portOpen(port)) return true;
            if (typeof onTick === "function") onTick(Math.round((deadline - Date.now()) / 1000));
            await new Promise(r => setTimeout(r, 1500));
        }
        return false;
    };

    const runRelayStep = (svc, args, timeoutMs) => new Promise(resolve => {
        const [cmd, argList] = args;
        signale.pending(`${svc.id} relay step: ${cmd} ${argList.join(" ")}`);
        const proc = spawn("cmd.exe", ["/c", cmd, ...argList], {
            cwd: svc.root,
            windowsHide: true,
            env: Object.assign({}, process.env, {PORT: String(svc.port())})
        });
        let logStream = relayProcs[svc.id] && relayProcs[svc.id].logStream;
        if (!logStream) {
            logStream = fs.createWriteStream(path.join(electron.app.getPath("userData"), svc.logName), {flags: "a"});
            logStream.write(`\n===== ${new Date().toISOString()} :: ${cmd} ${argList.join(" ")} =====\n`);
        }
        proc.stdout.pipe(logStream, {end: false});
        proc.stderr.pipe(logStream, {end: false});
        const killer = setTimeout(() => {
            try { proc.kill(); } catch(_) {}
            resolve({ok: false, reason: `STEP TIMED OUT (${Math.round(timeoutMs / 60000)} MIN) : ${cmd} ${argList.join(" ")}`});
        }, timeoutMs);
        proc.once("exit", code => {
            clearTimeout(killer);
            logStream.write(`===== exited code ${code} =====\n`);
            resolve({ok: code === 0, reason: code === 0 ? "OK" : `EXIT CODE ${code} (SEE ${svc.logName})`});
        });
    });

    ipc.on("startServiceRelay", async (e, payload) => {
        if (!payload || !payload.service || !SERVICE_RELAYS[payload.service]) {
            e.sender.send("startServiceRelay-reply", {ok: false, reason: "UNKNOWN SERVICE RELAY"});
            return;
        }
        if (!SERVICE_WINDOWS.has(e.sender.id)) {
            e.sender.send("startServiceRelay-reply", {ok: false, reason: "CALLER NOT A SERVICE WINDOW"});
            return;
        }
        const svc = SERVICE_RELAYS[payload.service];
        if (!fs.existsSync(svc.root)) {
            e.sender.send("startServiceRelay-reply", {ok: false, reason: "SERVICE ROOT NOT FOUND"});
            return;
        }

        try {
            // Already up? Grant immediately.
            if (await portOpen(svc.port())) {
                signale.complete(`${svc.id} relay already online on port ${svc.port()}`);
                e.sender.send("startServiceRelay-reply", {ok: true, target: `http://localhost:${svc.port()}/`});
                return;
            }

            // First boot: install missing runtime packages (long but one-time)
            let freshInstall = false;
            if (!fs.existsSync(path.join(svc.root, "node_modules"))) {
                signale.pending(`${svc.id} first boot: installing runtime packages...`);
                const inst = await runRelayStep(svc, svc.installCmd, 15 * 60 * 1000);
                if (!inst.ok) {
                    e.sender.send("startServiceRelay-reply", {ok: false, reason: `INSTALL FAILED :: ${inst.reason}`});
                    return;
                }
                freshInstall = true;
                signale.complete(`${svc.id} runtime packages installed.`);
            }

            // One-time dependency warm-up: prebundle every mapped dependency so
            // the FIRST page load is instant. Without this, the dev relay
            // discovers dependencies lazily and forces several full page
            // reloads — the service splash sits at its default text for
            // minutes with no visible progress.
            const depsCache = path.join(svc.root, "node_modules", ".vite", "deps", "package.json");
            if (freshInstall || !fs.existsSync(depsCache)) {
                signale.pending(`${svc.id} warming dependency cache (one-time)...`);
                const warm = await runRelayStep(svc, ["npx", ["--no-install", "vite", "optimize"]], 10 * 60 * 1000);
                if (warm.ok) {
                    signale.complete(`${svc.id} dependency cache warmed.`);
                } else {
                    // Non-fatal: a cold optimize will happen lazily instead.
                    signale.warn(`${svc.id} cache warm-up skipped :: ${warm.reason}`);
                }
            }

            // Start the dev relay and wait for the port to come up
            signale.pending(`Starting ${svc.id} relay on port ${svc.port()}...`);
            const proc = spawn("cmd.exe", ["/c", svc.serveCmd[0], ...svc.serveCmd[1]], {
                cwd: svc.root,
                windowsHide: true,
                env: Object.assign({}, process.env, {PORT: String(svc.port())})
            });
            const logStream = fs.createWriteStream(path.join(electron.app.getPath("userData"), svc.logName), {flags: "a"});
            logStream.write(`\n===== ${new Date().toISOString()} :: serve =====\n`);
            proc.stdout.pipe(logStream, {end: false});
            proc.stderr.pipe(logStream, {end: false});
            relayProcs[svc.id] = {proc, logStream};
            proc.once("exit", code => signale.warn(`${svc.id} relay exited (code ${code})`));

            const up = await waitForPort(svc.port(), 90 * 1000);
            if (up) {
                signale.complete(`${svc.id} relay ONLINE on port ${svc.port()}`);
                e.sender.send("startServiceRelay-reply", {ok: true, target: `http://localhost:${svc.port()}/`});
            } else {
                e.sender.send("startServiceRelay-reply", {ok: false, reason: `RELAY DID NOT OPEN PORT ${svc.port()} IN TIME (SEE ${svc.logName})`});
            }
        } catch(err) {
            signale.error(`${svc.id} relay error: ${err.message}`);
            e.sender.send("startServiceRelay-reply", {ok: false, reason: `RELAY ERROR :: ${err.message}`});
        }
    });
});

app.on('web-contents-created', (e, contents) => {
    // Prevent creating more than one window
    contents.on('new-window', (e, url) => {
        e.preventDefault();
        shell.openExternal(url);
    });

    // Prevent loading something else than the UI (service windows are exempted)
    contents.on('will-navigate', (e, url) => {
        if (SERVICE_WINDOWS.has(contents.id)) return; // Service runtime handover allowed
        if (url !== contents.getURL()) e.preventDefault();
    });
});

app.on('window-all-closed', () => {
    signale.info("All windows closed");
    app.quit();
});

app.on('before-quit', () => {
    tty.close();
    Object.keys(extraTtys).forEach(key => {
        if (extraTtys[key] !== null) {
            extraTtys[key].close();
        }
    });
    signale.complete("Shutting down...");
});
