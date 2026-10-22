// Disable eval()
window.eval = global.eval = function () {
    throw new Error("eval() is disabled for security reasons.");
};
// Security helper :)
window._escapeHtml = text => {
    let map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => {return map[m];});
};
window._encodePathURI = uri => {
    return encodeURI(uri).replace(/#/g, "%23");
};
window._purifyCSS = str => {
    if (typeof str === "undefined") return "";
    if (typeof str !== "string") {
        str = str.toString();
    }
    return str.replace(/[<]/g, "");
};
window._delay = ms => {
    return new Promise((resolve, reject) => {
        setTimeout(resolve, ms);
    });
};

// Initiate basic error handling
window.onerror = (msg, path, line, col, error) => {
    let bootScreen = document.getElementById("boot_screen");
    if (bootScreen) {
        bootScreen.style.color = "#00d4d4";
        bootScreen.style.background = "#090c10";
        bootScreen.style.padding = "20px";
        bootScreen.style.fontFamily = "monospace";
        bootScreen.style.zIndex = "9999999";
        bootScreen.innerHTML += `<div style="color: #ff5555; margin-bottom: 8px;"><b>BOOT ERROR:</b> ${error || msg}</div><div style="color: #888;">at ${path}:${line}:${col}</div>`;
    }
    console.error(error || msg, `at ${path}:${line}:${col}`);
    try { ipc.send("log", "error", `${error || msg} at ${path}:${line}:${col}`); } catch(_) {}
};

const path = require("path");
const fs = require("fs");
const electron = require("electron");
const remote = require("@electron/remote");
const ipc = electron.ipcRenderer;
window.remote = remote;
window.electron = electron;
const identity = require("./identity.config.js");
window.wsl = require("./wsl.js");
const _cipherxModule = require("./cipherx.js");
window.cipherx = _cipherxModule.cipherx;

const settingsDir = remote.app.getPath("userData");
const themesDir = path.join(settingsDir, "themes");
const keyboardsDir = path.join(settingsDir, "keyboards");
const fontsDir = path.join(settingsDir, "fonts");
const settingsFile = path.join(settingsDir, "settings.json");
const shortcutsFile = path.join(settingsDir, "shortcuts.json");
const lastWindowStateFile = path.join(settingsDir, "lastWindowState.json");

window.settingsDir = settingsDir;
window.themesDir = themesDir;
window.keyboardsDir = keyboardsDir;
window.fontsDir = fontsDir;
window.settingsFile = settingsFile;
window.shortcutsFile = shortcutsFile;
window.lastWindowStateFile = lastWindowStateFile;

// Load config with fallback defaults
let settingsData = {};
try {
    if (fs.existsSync(settingsFile)) {
        settingsData = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
    } else {
        const fallbackPath = path.join(remote.app.getPath("appData"), "CIPHERX", "settings.json");
        if (fs.existsSync(fallbackPath)) {
            settingsData = JSON.parse(fs.readFileSync(fallbackPath, "utf8"));
        }
    }
} catch(e) {
    console.warn("Could not read settings.json:", e.message);
}

window.settings = Object.assign({
    shell: (process.platform === "win32") ? "powershell.exe" : "bash",
    shellArgs: '',
    useWsl: false,
    wslDistro: "Ubuntu",
    cwd: settingsDir,
    keyboard: "en-US",
    theme: "cipherx",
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
    experimentalFeatures: false,
    checkUpdates: false
}, settingsData);

let shortcutsData = [];
try {
    if (fs.existsSync(shortcutsFile)) {
        shortcutsData = JSON.parse(fs.readFileSync(shortcutsFile, "utf8"));
    } else {
        const fallbackShortcuts = path.join(remote.app.getPath("appData"), "CIPHERX", "shortcuts.json");
        if (fs.existsSync(fallbackShortcuts)) {
            shortcutsData = JSON.parse(fs.readFileSync(fallbackShortcuts, "utf8"));
        }
    }
} catch(e) {}
window.shortcuts = shortcutsData;

let lastWindowStateData = { useFullscreen: true };
try {
    if (fs.existsSync(lastWindowStateFile)) {
        lastWindowStateData = JSON.parse(fs.readFileSync(lastWindowStateFile, "utf8"));
    } else {
        const fallbackState = path.join(remote.app.getPath("appData"), "CIPHERX", "lastWindowState.json");
        if (fs.existsSync(fallbackState)) {
            lastWindowStateData = JSON.parse(fs.readFileSync(fallbackState, "utf8"));
        }
    }
} catch(e) {}
window.lastWindowState = lastWindowStateData;

// Load CLI parameters
if (remote.process.argv.includes("--nointro")) {
    window.settings.nointroOverride = true;
} else {
    window.settings.nointroOverride = false;
}
if (remote.process.argv.includes("--nocursor")) {
    window.settings.nocursorOverride = true;
} else {
    window.settings.nocursorOverride = false;
}

// Fallback theme object to prevent undefined errors before async theme loads
window.theme = {
    colors: {
        r: 0, g: 212, b: 212,
        black: "#090c10", light_black: "#0d1117", grey: "#1c2430",
        red: "#f85149", yellow: "#d29922", green: "#3fb950"
    },
    r: 0, g: 212, b: 212,
    terminal: { fontFamily: "Fira Code" },
    cssvars: { font_main: "United Sans Medium", font_main_light: "United Sans Light" }
};

// Load UI theme
function _loadTheme(theme) {
    if (document.querySelector("style.theming")) {
        document.querySelector("style.theming").remove();
    }

    // Load fonts
    let mainFont = new FontFace(theme.cssvars.font_main, `url("${path.join(fontsDir, theme.cssvars.font_main.toLowerCase().replace(/ /g, '_')+'.woff2').replace(/\\/g, '/')}")`);
    let lightFont = new FontFace(theme.cssvars.font_main_light, `url("${path.join(fontsDir, theme.cssvars.font_main_light.toLowerCase().replace(/ /g, '_')+'.woff2').replace(/\\/g, '/')}")`);
    let termFont = new FontFace(theme.terminal.fontFamily, `url("${path.join(fontsDir, theme.terminal.fontFamily.toLowerCase().replace(/ /g, '_')+'.woff2').replace(/\\/g, '/')}")`);

    document.fonts.add(mainFont);
    document.fonts.load("12px "+theme.cssvars.font_main);
    document.fonts.add(lightFont);
    document.fonts.load("12px "+theme.cssvars.font_main_light);
    document.fonts.add(termFont);
    document.fonts.load("12px "+theme.terminal.fontFamily);

    document.querySelector("head").innerHTML += `<style class="theming">
    :root {
        --font_main: "${window._purifyCSS(theme.cssvars.font_main)}";
        --font_main_light: "${window._purifyCSS(theme.cssvars.font_main_light)}";
        --font_mono: "${window._purifyCSS(theme.terminal.fontFamily)}";
        --color_r: ${window._purifyCSS(theme.colors.r)};
        --color_g: ${window._purifyCSS(theme.colors.g)};
        --color_b: ${window._purifyCSS(theme.colors.b)};
        --color_black: ${window._purifyCSS(theme.colors.black)};
        --color_light_black: ${window._purifyCSS(theme.colors.light_black)};
        --color_grey: ${window._purifyCSS(theme.colors.grey)};

        /* Used for error and warning modals */
        --color_red: ${window._purifyCSS(theme.colors.red) || "red"};
        --color_yellow: ${window._purifyCSS(theme.colors.yellow) || "yellow"};
    }

    body {
        font-family: var(--font_main), sans-serif;
        cursor: ${(window.settings.nocursorOverride || window.settings.nocursor) ? "none" : "default"} !important;
    }

    * {
   	   ${(window.settings.nocursorOverride || window.settings.nocursor) ? "cursor: none !important;" : ""}
	}

    ${window._purifyCSS(theme.injectCSS || "")}
    </style>`;

    window.theme = theme;
    window.theme.r = theme.colors.r;
    window.theme.g = theme.colors.g;
    window.theme.b = theme.colors.b;

    if (window.settings && window.settings.reducedMotion) {
        document.body.classList.add("reduced-motion");
    } else {
        document.body.classList.remove("reduced-motion");
    }
}
window._loadTheme = _loadTheme;

function safeLoadTheme(themeName) {
    let themeObj = null;
    try {
        const themePath = path.join(themesDir, themeName + ".json");
        if (fs.existsSync(themePath)) {
            themeObj = JSON.parse(fs.readFileSync(themePath, "utf8"));
        } else {
            const innerPath = path.join(__dirname, "assets", "themes", themeName + ".json");
            if (fs.existsSync(innerPath)) {
                themeObj = JSON.parse(fs.readFileSync(innerPath, "utf8"));
            }
        }
    } catch(e) {
        console.warn(`Could not load theme ${themeName}: ${e.message}`);
    }
    if (!themeObj) {
        try {
            themeObj = JSON.parse(fs.readFileSync(path.join(__dirname, "assets", "themes", "cipherx.json"), "utf8"));
        } catch(_) {
            themeObj = window.theme;
        }
    }
    _loadTheme(themeObj);
}

// Immediately load active theme so styling and CSS variables are ready before boot screen
safeLoadTheme(window.settings.theme || "cipherx");

// Retrieve theme override (hotswitch)
ipc.once("getThemeOverride", (e, theme) => {
    if (theme !== null) {
        window.settings.theme = theme;
        window.settings.nointroOverride = true;
        safeLoadTheme(window.settings.theme);
    }
});
ipc.send("getThemeOverride");
// Same for keyboard override/hotswitch
ipc.once("getKbOverride", (e, layout) => {
    if (layout !== null) {
        window.settings.keyboard = layout;
        window.settings.nointroOverride = true;
    }
});
ipc.send("getKbOverride");

function initGraphicalErrorHandling() {
    window.cipherxErrorsModals = [];
    window.onerror = (msg, path, line, col, error) => {
        let errorModal = new Modal({
            type: "error",
            title: error,
            message: `${msg}<br/>        at ${path}  ${line}:${col}`
        });
        window.cipherxErrorsModals.push(errorModal);

        ipc.send("log", "error", `${error}: ${msg}`);
        ipc.send("log", "debug", `at ${path} ${line}:${col}`);
    };
}

function waitForFonts() {
    return new Promise(resolve => {
        // Safety timeout so UI never hangs if font loading events stall
        const timeout = setTimeout(() => {
            resolve();
        }, 1200);

        if (document.readyState === "complete" && (document.fonts ? document.fonts.status === "loaded" : true)) {
            clearTimeout(timeout);
            return resolve();
        }

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                clearTimeout(timeout);
                resolve();
            }).catch(() => {
                clearTimeout(timeout);
                resolve();
            });
        } else {
            document.addEventListener("DOMContentLoaded", () => {
                clearTimeout(timeout);
                resolve();
            }, { once: true });
        }
    });
}

// A proxy function used to add multithreading to systeminformation calls - see backend process manager @ _multithread.js
function initSystemInformationProxy() {
    const { nanoid } = require("nanoid/non-secure");

    window.si = new Proxy({}, {
        apply: () => {throw new Error("Cannot use sysinfo proxy directly as a function")},
        set: () => {throw new Error("Cannot set a property on the sysinfo proxy")},
        get: (target, prop, receiver) => {
            return function(...args) {
                let callback = (typeof args[args.length - 1] === "function") ? true : false;

                return new Promise((resolve, reject) => {
                    let id = nanoid();
                    ipc.once("systeminformation-reply-"+id, (e, res) => {
                        if (callback) {
                            args[args.length - 1](res);
                        }
                        resolve(res);
                    });
                    ipc.send("systeminformation-call", prop, id, ...args);
                });
            };
        }
    });
}

// Init audio
window.audioManager = new AudioManager();

// See #223
if (remote && remote.app && typeof remote.app.focus === "function") {
    remote.app.focus();
}

let i = 0;
if (window.settings.nointro || window.settings.nointroOverride) {
    initGraphicalErrorHandling();
    initSystemInformationProxy();
    document.getElementById("boot_screen").remove();
    document.body.setAttribute("class", "");
    waitForFonts().then(initUI);
} else {
    displayLine();
}

// Startup boot log
function displayLine() {
    let bootScreen = document.getElementById("boot_screen");
    if (!bootScreen) {
        setTimeout(displayTitleScreen, 300);
        return;
    }
    let log = fs.readFileSync(path.join(__dirname, "assets", "misc", "boot_log.txt")).toString().split('\n');

    function isArchUser() {
        return require("os").platform() === "linux"
                && fs.existsSync("/etc/os-release")
                && fs.readFileSync("/etc/os-release").toString().includes("arch");
    }

    if (typeof log[i] === "undefined") {
        setTimeout(displayTitleScreen, 300);
        return;
    }

    if (log[i] === "Boot Complete") {
        window.audioManager.granted.play();
    } else {
        window.audioManager.stdout.play();
    }
    const logLine = (log[i] || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    bootScreen.innerHTML += logLine + "<br/>";
    i++;

    switch(true) {
        case i === 2:
            bootScreen.innerHTML += `${identity.productName} Kernel v${identity.version} boot at ${Date().toString()}; arch:${process.arch}<br/>`;
        case i === 4:
            setTimeout(displayLine, 500);
            break;
        case i > 4 && i < 25:
            setTimeout(displayLine, 30);
            break;
        case i === 25:
            setTimeout(displayLine, 400);
            break;
        case i === 42:
            setTimeout(displayLine, 300);
            break;
        case i > 42 && i < 82:
            setTimeout(displayLine, 25);
            break;
        case i === 83:
            if (isArchUser())
                bootScreen.innerHTML += "btw i use arch<br/>";
            setTimeout(displayLine, 25);
            break;
        case i >= log.length-2 && i < log.length:
            setTimeout(displayLine, 300);
            break;
        default:
            setTimeout(displayLine, Math.pow(1 - (i/1000), 3)*25);
    }
}

// Show "logo" and background grid
async function displayTitleScreen() {
    let bootScreen = document.getElementById("boot_screen");
    if (bootScreen === null) {
        bootScreen = document.createElement("section");
        bootScreen.setAttribute("id", "boot_screen");
        bootScreen.setAttribute("style", "z-index: 9999999");
        document.body.appendChild(bootScreen);
    }
    bootScreen.innerHTML = "";
    if (window.audioManager && window.audioManager.theme) window.audioManager.theme.play();

    await _delay(300);

    document.body.setAttribute("class", "");
    bootScreen.setAttribute("class", "center");
    bootScreen.innerHTML = `
    <div class="nfs-boot-container">
        <div class="nfs-boot-emblem">
            <span class="nfs-boot-bolt">&#9889;</span>
            <span>NFS PROGRAMMING // SECURE BIOS</span>
        </div>
        <h1 data-text="NFS // CIPHERX" id="nfs_boot_title">NFS // CIPHERX</h1>
        <div class="nfs-boot-meta-deck">
            <span class="nfs-boot-tag">HOST: <strong>ACER PREDATOR HELIOS</strong></span>
            <span class="nfs-boot-tag">CPU: <strong>INTEL i7-14700HX</strong></span>
            <span class="nfs-boot-clearance">LEVEL 5 ROOT CLEARANCE</span>
        </div>
        <div class="nfs-boot-meter">
            <div class="nfs-boot-meter-bar"></div>
        </div>
        <div class="nfs-boot-handshake">
            <span class="nfs-boot-dot"></span>
            <span id="nfs_boot_status_text">AUTHENTICATING OPERATOR: NFS...</span>
        </div>
    </div>`;

    let title = document.getElementById("nfs_boot_title") || document.querySelector("section > h1");
    let statusText = document.getElementById("nfs_boot_status_text");

    await _delay(250);

    document.body.setAttribute("class", "solidBackground");

    await _delay(200);

    if (title) {
        title.setAttribute("style", `background-color: rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b});border-bottom: 5px solid rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b});`);
    }

    await _delay(300);

    if (statusText) statusText.innerText = "VERIFYING CRYPTOGRAPHIC ENCLAVE... OK";

    if (title) {
        title.setAttribute("style", `border: 5px solid rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b});`);
    }

    await _delay(200);

    if (window.settings.reducedMotion) {
        if (title) title.setAttribute("style", `border: 5px solid rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b}); opacity: 0.95;`);
        await _delay(500);
    } else {
        if (title) {
            title.setAttribute("style", "");
            title.setAttribute("class", "glitch");
        }

        await _delay(600);

        document.body.setAttribute("class", "");
        if (title) {
            title.setAttribute("class", "");
            title.setAttribute("style", `border: 5px solid rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b});`);
        }
    }

    if (statusText) {
        statusText.innerHTML = `<strong style="color: #3fb950;">OPERATOR: NFS VERIFIED // ACCESS GRANTED</strong>`;
    }
    if (window.audioManager && window.audioManager.granted) {
        window.audioManager.granted.play();
    }

    await _delay(800);
    if (window.term) {
        if (bootScreen && bootScreen.parentNode) bootScreen.remove();
        return true;
    }
    initGraphicalErrorHandling();
    initSystemInformationProxy();
    waitForFonts().then(() => {
        if (bootScreen && bootScreen.parentNode) bootScreen.remove();
        initUI();
    });
}

// Returns the user's desired display name
async function getDisplayName() {
    let user = settings.username || null;
    if (user)
        return user;

    try {
        user = await require("username")();
    } catch (e) {}

    return user;
}

// Create the UI's html structure and initialize the terminal client and the keyboard
async function initUI() {
    document.body.innerHTML += `<section class="mod_column" id="mod_column_left">
        <h3 class="title"><p>PANEL</p><p>SYSTEM</p></h3>
    </section>
    <section id="main_shell" style="height:0%;width:0%;opacity:0;margin-bottom:30vh;" augmented-ui="bl-clip tr-clip exe">
        <h3 class="title" style="opacity:0;"><p>TERMINAL</p><p>MAIN SHELL</p></h3>
        <h1 id="main_shell_greeting"></h1>
    </section>
    <section class="mod_column" id="mod_column_right">
        <h3 class="title"><p>PANEL</p><p>NETWORK</p></h3>
    </section>`;

    await _delay(10);

    window.audioManager.expand.play();
    document.getElementById("main_shell").setAttribute("style", "height:0%;margin-bottom:30vh;");

    await _delay(500);

    document.getElementById("main_shell").setAttribute("style", "margin-bottom: 30vh;");
    document.querySelector("#main_shell > h3.title").setAttribute("style", "");

    await _delay(700);

    document.getElementById("main_shell").setAttribute("style", "opacity: 0;");
    document.body.innerHTML += `
    <section id="filesystem" style="width: 0px;" class="${window.settings.hideDotfiles ? "hideDotfiles" : ""} ${window.settings.fsListView ? "list-view" : ""}">
    </section>
    <section id="keyboard" style="opacity:0;">
    </section>`;
function getKeyboardPath(layoutName) {
    const userKbPath = path.join(keyboardsDir, layoutName + ".json");
    if (fs.existsSync(userKbPath)) {
        return userKbPath;
    }
    const innerKbPath = path.join(__dirname, "assets", "kb_layouts", layoutName + ".json");
    if (fs.existsSync(innerKbPath)) {
        return innerKbPath;
    }
    return path.join(__dirname, "assets", "kb_layouts", "en-US.json");
}

    window.keyboard = new Keyboard({
        layout: getKeyboardPath(settings.keyboard),
        container: "keyboard"
    });

    await _delay(10);

    document.getElementById("main_shell").setAttribute("style", "");

    await _delay(270);

    let greeter = document.getElementById("main_shell_greeting");

    getDisplayName().then(user => {
        if (user) {
            greeter.innerHTML += `Welcome back, <em>${user}</em>`;
        } else {
            greeter.innerHTML += "Welcome back";
        }
    });

    greeter.setAttribute("style", "opacity: 1;");

    document.getElementById("filesystem").setAttribute("style", "");
    document.getElementById("keyboard").setAttribute("style", "");
    document.getElementById("keyboard").setAttribute("class", "animation_state_1");
    window.audioManager.keyboard.play();

    await _delay(100);

    document.getElementById("keyboard").setAttribute("class", "animation_state_1 animation_state_2");

    await _delay(1000);

    greeter.setAttribute("style", "opacity: 0;");

    await _delay(100);

    document.getElementById("keyboard").setAttribute("class", "");

    await _delay(400);

    greeter.remove();

    // Initialize modules
    window.mods = {};

    // Left column
    window.mods.clock = new Clock("mod_column_left");
    window.mods.sysinfo = new Sysinfo("mod_column_left");
    window.mods.hardwareInspector = new HardwareInspector("mod_column_left");
    window.mods.cpuinfo = new Cpuinfo("mod_column_left");
    window.mods.ramwatcher = new RAMwatcher("mod_column_left");
    window.mods.toplist = new Toplist("mod_column_left");

    // Right column
    window.mods.netstat = new Netstat("mod_column_right");
    window.mods.globe = new LocationGlobe("mod_column_right");
    window.mods.conninfo = new Conninfo("mod_column_right");

    // Fade-in animations
    document.querySelectorAll(".mod_column").forEach(e => {
        e.setAttribute("class", "mod_column activated");
    });
    let i = 0;
    let left = document.querySelectorAll("#mod_column_left > div");
    let right = document.querySelectorAll("#mod_column_right > div");
    let x = setInterval(() => {
        if (!left[i] && !right[i]) {
            clearInterval(x);
        } else {
            window.audioManager.panels.play();
            if (left[i]) {
                left[i].setAttribute("style", "animation-play-state: running;");
            }
            if (right[i]) {
                right[i].setAttribute("style", "animation-play-state: running;");
            }
            i++;
        }
    }, 500);

    await _delay(100);

    // Initialize the terminal
    let shellContainer = document.getElementById("main_shell");
    shellContainer.innerHTML += `
        <ul id="main_shell_tabs">
            <li id="shell_tab0" onclick="window.focusShellTab(0);" class="active"><p>MAIN SHELL</p></li>
            <li id="shell_tab1" onclick="window.focusShellTab(1);"><p>EMPTY</p></li>
            <li id="shell_tab2" onclick="window.focusShellTab(2);"><p>EMPTY</p></li>
            <li id="shell_tab3" onclick="window.focusShellTab(3);"><p>EMPTY</p></li>
            <li id="shell_tab4" onclick="window.focusShellTab(4);"><p>EMPTY</p></li>
            <li id="shell_tab_cipherx" onclick="if(window.audioManager&&window.audioManager.granted)window.audioManager.granted.play(); window.openCipherxWorkspace();" title="CIPHERX Cyber Security Workbench (Ctrl+Shift+X)"><p>&#9889; CIPHERX</p></li>
            <li id="shell_tab_firewall" onclick="if(window.audioManager&&window.audioManager.alarm)window.audioManager.alarm.play(); window.openFirewallSim();" title="CIPHERX Firewall Shield cinematic mock trace (Ctrl+Shift+G)"><p>&#9968; FIREWALL</p></li>
            <li class="service_launch_btn" id="service_btn_gods_eye" data-service="gods_eye" onclick="if(window.audioManager&&window.audioManager.theme)window.audioManager.theme.play(); window.bootService('gods_eye');" title="Launch GODS EYE surveillance through its own secure bootloader">&#9737; GODS EYE</li>
        </ul>
        <div id="main_shell_innercontainer">
            <pre id="terminal0" class="active"></pre>
            <pre id="terminal1"></pre>
            <pre id="terminal2"></pre>
            <pre id="terminal3"></pre>
            <pre id="terminal4"></pre>
        </div>`;
    window.term = {
        0: new Terminal({
            role: "client",
            parentId: "terminal0",
            port: window.settings.port || 3000
        })
    };
    window.currentTerm = 0;
    window.term[0].onprocesschange = p => {
        document.getElementById("shell_tab0").innerHTML = `<p>MAIN - ${p}</p>`;
    };
    // Prevent losing hardware keyboard focus on the terminal when using touch keyboard
    window.onmouseup = e => {
        if (window.keyboard.linkedToTerm) window.term[window.currentTerm].term.focus();
    };
    if (window.settings.termStartupBanner !== false) {
        window.term[0].term.writeln("\033[1;36m" + `Welcome to ${identity.productName} v${identity.version} - ${identity.tagline}` + "\033[0m");
        window.term[0].term.writeln("\033[2;37m" + `Developer: ${identity.developer} | Architecture: ${process.arch} | Platform: ${process.platform}` + "\033[0m\r\n");
    }

    await _delay(100);

    try {
        window.fsDisp = new FilesystemDisplay({
            parentId: "filesystem"
        });
    } catch(err) {
        console.error("Error creating FilesystemDisplay:", err);
    }

    await _delay(200);

    const fsSection = document.getElementById("filesystem");
    if (fsSection) {
        fsSection.setAttribute("style", "opacity: 1;");
    }

    // Always resend terminal CWD to fsDisp on startup
    if (window.term && window.term[window.currentTerm] && typeof window.term[window.currentTerm].resendCWD === "function") {
        window.term[window.currentTerm].resendCWD();
    }

    await _delay(200);

    window.updateCheck = new UpdateChecker();
}

window.themeChanger = theme => {
    if (window.audioManager && window.audioManager.theme) {
        try { window.audioManager.theme.play(); } catch(_) {}
    }
    ipc.send("setThemeOverride", theme);
    setTimeout(() => {
        window.location.reload(true);
    }, 100);
};

window.remakeKeyboard = layout => {
    if (window.audioManager && window.audioManager.keyboard) {
        try { window.audioManager.keyboard.play(); } catch(_) {}
    }
    document.getElementById("keyboard").innerHTML = "";
    window.keyboard = new Keyboard({
        layout: getKeyboardPath(layout || settings.keyboard),
        container: "keyboard"
    });
    ipc.send("setKbOverride", layout);
};

window.focusShellTab = number => {
    if (window.audioManager && window.audioManager.folder) {
        try { window.audioManager.folder.play(); } catch(_) {}
    }

    // Dismiss any active terminal context menu on tab change
    const ctxMenu = document.getElementById("terminal-context-menu");
    if (ctxMenu) ctxMenu.classList.remove("visible");

    if (number !== window.currentTerm && window.term[number]) {
        window.currentTerm = number;

        document.querySelectorAll(`ul#main_shell_tabs > li:not(:nth-child(${number+1}))`).forEach(e => {
            e.setAttribute("class", "");
        });
        document.getElementById("shell_tab"+number).setAttribute("class", "active");

        document.querySelectorAll(`div#main_shell_innercontainer > pre:not(:nth-child(${number+1}))`).forEach(e => {
            e.setAttribute("class", "");
        });
        document.getElementById("terminal"+number).setAttribute("class", "active");

        if (window.term[number]) {
            if (typeof window.term[number].fit === "function") window.term[number].fit();
            if (window.term[number].term && typeof window.term[number].term.focus === "function") window.term[number].term.focus();
            if (typeof window.term[number].resendCWD === "function") window.term[number].resendCWD();
        }

        if (window.fsDisp && typeof window.fsDisp.followTab === "function") {
            window.fsDisp.followTab();
        }
    } else if (number > 0 && number <= 4 && window.term[number] !== null && typeof window.term[number] !== "object") {
        window.term[number] = null;

        document.getElementById("shell_tab"+number).innerHTML = "<p>LOADING...</p>";
        ipc.send("ttyspawn", "true");
        ipc.once("ttyspawn-reply", (e, r) => {
            if (r.startsWith("ERROR")) {
                document.getElementById("shell_tab"+number).innerHTML = "<p>ERROR</p>";
            } else if (r.startsWith("SUCCESS")) {
                let port = Number(r.substr(9));

                window.term[number] = new Terminal({
                    role: "client",
                    parentId: "terminal"+number,
                    port
                });

                window.term[number].onclose = e => {
                    delete window.term[number].onprocesschange;
                    document.getElementById("shell_tab"+number).innerHTML = "<p>EMPTY</p>";
                    document.getElementById("terminal"+number).innerHTML = "";
                    window.term[number].term.dispose();
                    delete window.term[number];
                    window.useAppShortcut("PREVIOUS_TAB");
                };

                window.term[number].onprocesschange = p => {
                    document.getElementById("shell_tab"+number).innerHTML = `<p>#${number+1} - ${p}</p>`;
                };

                document.getElementById("shell_tab"+number).innerHTML = `<p>::${port}</p>`;
                setTimeout(() => {
                    window.focusShellTab(number);
                }, 500);
            }
        });
    }
};

// Settings editor
window.openSettings = async () => {
    if (document.getElementById("settingsEditor")) return;
    if (window.audioManager && window.audioManager.panels) {
        try { window.audioManager.panels.play(); } catch(_) {}
    }

    // Build lists of available keyboards, themes, monitors
    let keyboards, themes, monitors, ifaces;
    fs.readdirSync(keyboardsDir).forEach(kb => {
        if (!kb.endsWith(".json")) return;
        kb = kb.replace(".json", "");
        if (kb === window.settings.keyboard) return;
        keyboards += `<option>${kb}</option>`;
    });
    fs.readdirSync(themesDir).forEach(th => {
        if (!th.endsWith(".json")) return;
        th = th.replace(".json", "");
        if (th === window.settings.theme) return;
        themes += `<option>${th}</option>`;
    });
    for (let i = 0; i < electron.remote.screen.getAllDisplays().length; i++) {
        if (i !== window.settings.monitor) monitors += `<option>${i}</option>`;
    }
    let nets = await window.si.networkInterfaces();
    nets.forEach(net => {
        if (net.iface !== window.mods.netstat.iface) ifaces += `<option>${net.iface}</option>`;
    });

    // Unlink the tactile keyboard from the terminal emulator to allow filling in the settings fields
    window.keyboard.detach();

    const wslDistros = (window.wsl && process.platform === "win32") ? window.wsl.getDistros() : [];
    let wslDistroOptions = "";
    if (wslDistros.length > 0) {
        wslDistros.forEach(d => {
            wslDistroOptions += `<option value="${d}" ${(window.settings.wslDistro === d) ? 'selected' : ''}>${d}</option>`;
        });
    } else {
        wslDistroOptions = `<option value="Ubuntu">Ubuntu</option>`;
    }

    new Modal({
        type: "custom",
        title: `Settings <i>(v${electron.remote.app.getVersion()})</i>`,
        html: `<table id="settingsEditor">
                    <tr>
                        <th>Key</th>
                        <th>Description</th>
                        <th>Value</th>
                    </tr>
                    <tr>
                        <td>shell</td>
                        <td>The program to run as a terminal emulator</td>
                        <td><input type="text" id="settingsEditor-shell" value="${window.settings.shell}"></td>
                    </tr>
                    <tr>
                        <td>shellArgs</td>
                        <td>Arguments to pass to the shell</td>
                        <td><input type="text" id="settingsEditor-shellArgs" value="${window.settings.shellArgs || ''}"></td>
                    </tr>
                    <tr>
                        <td>useWsl</td>
                        <td>Run Windows Subsystem for Linux (WSL) as terminal backend</td>
                        <td><select id="settingsEditor-useWsl">
                            <option value="false" ${(!window.settings.useWsl) ? 'selected' : ''}>false</option>
                            <option value="true" ${(window.settings.useWsl) ? 'selected' : ''}>true</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>wslDistro</td>
                        <td>Target WSL distribution (detected: ${wslDistros.join(', ') || 'Ubuntu'})</td>
                        <td><select id="settingsEditor-wslDistro">
                            ${wslDistroOptions}
                        </select></td>
                    </tr>
                    <tr>
                        <td>cwd</td>
                        <td>Working Directory to start in</td>
                        <td><input type="text" id="settingsEditor-cwd" value="${window.settings.cwd}"></td>
                    </tr>
                    <tr>
                        <td>env</td>
                        <td>Custom shell environment override</td>
                        <td><input type="text" id="settingsEditor-env" value="${window.settings.env}"></td>
                    </tr>
                    <tr>
                        <td>username</td>
                        <td>Custom username to display at boot</td>
                        <td><input type="text" id="settingsEditor-username" value="${window.settings.username}"></td>
                    </tr>
                    <tr>
                        <td>keyboard</td>
                        <td>On-screen keyboard layout code</td>
                        <td><select id="settingsEditor-keyboard">
                            <option>${window.settings.keyboard}</option>
                            ${keyboards}
                        </select></td>
                    </tr>
                    <tr>
                        <td>theme</td>
                        <td>Name of the theme to load</td>
                        <td><select id="settingsEditor-theme">
                            <option>${window.settings.theme}</option>
                            ${themes}
                        </select></td>
                    </tr>
                    <tr>
                        <td>termFontSize</td>
                        <td>Size of the terminal text in pixels</td>
                        <td><input type="number" id="settingsEditor-termFontSize" value="${window.settings.termFontSize}"></td>
                    </tr>
                    <tr>
                        <td>audio</td>
                        <td>Activate audio sound effects</td>
                        <td><select id="settingsEditor-audio">
                            <option>${window.settings.audio}</option>
                            <option>${!window.settings.audio}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>audioVolume</td>
                        <td>Set default volume for sound effects (0.0 - 1.0)</td>
                        <td><input type="number" id="settingsEditor-audioVolume" value="${window.settings.audioVolume || '1.0'}"></td>
                    </tr>
                    <tr>
                        <td>disableFeedbackAudio</td>
                        <td>Disable recurring feedback sound FX (input/output, mostly)</td>
                        <td><select id="settingsEditor-disableFeedbackAudio">
                            <option>${window.settings.disableFeedbackAudio}</option>
                            <option>${!window.settings.disableFeedbackAudio}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>port</td>
                        <td>Local port to use for UI-shell connection</td>
                        <td><input type="number" id="settingsEditor-port" value="${window.settings.port}"></td>
                    </tr>
                    <tr>
                        <td>pingAddr</td>
                        <td>IPv4 address to test Internet connectivity</td>
                        <td><input type="text" id="settingsEditor-pingAddr" value="${window.settings.pingAddr || "1.1.1.1"}"></td>
                    </tr>
                    <tr>
                        <td>clockHours</td>
                        <td>Clock format (12/24 hours)</td>
                        <td><select id="settingsEditor-clockHours">
                            <option>${(window.settings.clockHours === 12) ? "12" : "24"}</option>
                            <option>${(window.settings.clockHours === 12) ? "24" : "12"}</option>
                        </select></td>
                    <tr>
                        <td>monitor</td>
                        <td>Which monitor to spawn the UI in (defaults to primary display)</td>
                        <td><select id="settingsEditor-monitor">
                            ${(typeof window.settings.monitor !== "undefined") ? "<option>"+window.settings.monitor+"</option>" : ""}
                            ${monitors}
                        </select></td>
                    </tr>
                    <tr>
                        <td>nointro</td>
                        <td>Skip the intro boot log and logo${(window.settings.nointroOverride) ? " (Currently overridden by CLI flag)" : ""}</td>
                        <td><select id="settingsEditor-nointro">
                            <option>${window.settings.nointro}</option>
                            <option>${!window.settings.nointro}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>nocursor</td>
                        <td>Hide the mouse cursor${(window.settings.nocursorOverride) ? " (Currently overridden by CLI flag)" : ""}</td>
                        <td><select id="settingsEditor-nocursor">
                            <option>${window.settings.nocursor}</option>
                            <option>${!window.settings.nocursor}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>iface</td>
                        <td>Override the interface used for network monitoring</td>
                        <td><select id="settingsEditor-iface">
                            <option>${window.mods.netstat.iface}</option>
                            ${ifaces}
                        </select></td>
                    </tr>
                    <tr>
                        <td>allowWindowed</td>
                        <td>Allow using F11 key to set the UI in windowed mode</td>
                        <td><select id="settingsEditor-allowWindowed">
                            <option>${window.settings.allowWindowed}</option>
                            <option>${!window.settings.allowWindowed}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>keepGeometry</td>
                        <td>Try to keep a 16:9 aspect ratio in windowed mode</td>
                        <td><select id="settingsEditor-keepGeometry">
                            <option>${(window.settings.keepGeometry === false) ? 'false' : 'true'}</option>
                            <option>${(window.settings.keepGeometry === false) ? 'true' : 'false'}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>excludeThreadsFromToplist</td>
                        <td>Display threads in the top processes list</td>
                        <td><select id="settingsEditor-excludeThreadsFromToplist">
                            <option>${window.settings.excludeThreadsFromToplist}</option>
                            <option>${!window.settings.excludeThreadsFromToplist}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>hideDotfiles</td>
                        <td>Hide files and directories starting with a dot in file display</td>
                        <td><select id="settingsEditor-hideDotfiles">
                            <option>${window.settings.hideDotfiles}</option>
                            <option>${!window.settings.hideDotfiles}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>fsListView</td>
                        <td>Show files in a more detailed list instead of an icon grid</td>
                        <td><select id="settingsEditor-fsListView">
                            <option>${window.settings.fsListView}</option>
                            <option>${!window.settings.fsListView}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>experimentalGlobeFeatures</td>
                        <td>Toggle experimental features for the network globe</td>
                        <td><select id="settingsEditor-experimentalGlobeFeatures">
                            <option>${window.settings.experimentalGlobeFeatures}</option>
                            <option>${!window.settings.experimentalGlobeFeatures}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>experimentalFeatures</td>
                        <td>Toggle Chrome's experimental web features (DANGEROUS)</td>
                        <td><select id="settingsEditor-experimentalFeatures">
                            <option>${window.settings.experimentalFeatures}</option>
                            <option>${!window.settings.experimentalFeatures}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>reducedMotion</td>
                        <td>Disable intense animations and glitch effects for visual comfort</td>
                        <td><select id="settingsEditor-reducedMotion">
                            <option>${Boolean(window.settings.reducedMotion)}</option>
                            <option>${!Boolean(window.settings.reducedMotion)}</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>cipherxPath</td>
                        <td>Custom executable path for CIPHERX CLI (empty for auto-discovery)</td>
                        <td><input type="text" id="settingsEditor-cipherxPath" value="${window.settings.cipherxPath || ''}"></td>
                    </tr>
                    <tr>
                        <td>termStartupBanner</td>
                        <td>Show CIPHERX identity startup banner on terminal launch</td>
                        <td><select id="settingsEditor-termStartupBanner">
                            <option value="true" ${(window.settings.termStartupBanner !== false) ? 'selected' : ''}>true</option>
                            <option value="false" ${(window.settings.termStartupBanner === false) ? 'selected' : ''}>false</option>
                        </select></td>
                    </tr>
                    <tr>
                        <td>clipboardShortcutMode</td>
                        <td>Terminal copy/paste shortcut style (modern: Ctrl+C selection, legacy: Ctrl+Shift+C)</td>
                        <td><select id="settingsEditor-clipboardShortcutMode">
                            <option value="modern" ${(window.settings.clipboardShortcutMode !== 'legacy') ? 'selected' : ''}>modern</option>
                            <option value="legacy" ${(window.settings.clipboardShortcutMode === 'legacy') ? 'selected' : ''}>legacy</option>
                        </select></td>
                    </tr>
                </table>
                <h6 id="settingsEditorStatus">Loaded values from memory</h6>
                <br>`,
        buttons: [
            {label: "CIPHERX Workbench", action: "window.openCipherxWorkspace()"},
            {label: "Firewall Shield", action: "window.openFirewallSim()"},
            {label: `About ${identity.productName}`, action: "window.openAbout()"},
            {label: "Open in External Editor", action:`electron.shell.openPath('${settingsFile}');electronWin.minimize();`},
            {label: "Save to Disk", action: "window.writeSettingsFile()"},
            {label: "Reload UI", action: "window.location.reload(true);"},
            {label: `Restart ${identity.productName}`, action: "electron.remote.app.relaunch();electron.remote.app.quit();"}
        ]
    }, () => {
        // Link the keyboard back to the terminal
        window.keyboard.attach();

        // Focus back on the term
        window.term[window.currentTerm].term.focus();
    });

    // Wire up dynamic WSL toggle in settings
    setTimeout(() => {
        const useWslEl = document.getElementById("settingsEditor-useWsl");
        const wslDistroEl = document.getElementById("settingsEditor-wslDistro");
        const shellEl = document.getElementById("settingsEditor-shell");
        const shellArgsEl = document.getElementById("settingsEditor-shellArgs");

        if (useWslEl && shellEl) {
            useWslEl.addEventListener("change", () => {
                if (useWslEl.value === "true") {
                    shellEl.value = "wsl.exe";
                    const distro = wslDistroEl ? wslDistroEl.value : "Ubuntu";
                    shellArgsEl.value = `-d ${distro}`;
                } else {
                    shellEl.value = (process.platform === "win32") ? "powershell.exe" : "bash";
                    shellArgsEl.value = "";
                }
            });
        }

        if (wslDistroEl && shellArgsEl) {
            wslDistroEl.addEventListener("change", () => {
                if (useWslEl && useWslEl.value === "true") {
                    shellArgsEl.value = `-d ${wslDistroEl.value}`;
                }
            });
        }
    }, 50);
};

// Display About NFS CIPHERX modal
window.openAbout = () => {
    if (document.getElementById("aboutModal")) return;
    if (window.audioManager && window.audioManager.info) {
        try { window.audioManager.info.play(); } catch(_) {}
    }

    window.keyboard.detach();
    new Modal({
        type: "custom",
        title: `About ${identity.productName} <i>(v${identity.version})</i>`,
        html: `
            <div id="aboutModal" style="text-align: left; line-height: 1.6; padding: 4px;">
                <h3 style="color: rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b}); margin-top: 0; font-size: 1.4rem;">${identity.productName}</h3>
                <p><strong>${identity.tagline}</strong></p>
                <p style="margin-bottom: 12px;">${identity.aboutText}</p>
                <hr style="border: 0; border-top: 1px solid rgba(${window.theme.r}, ${window.theme.g}, ${window.theme.b}, 0.3); margin: 12px 0;">
                <table style="width: 100%; font-size: 0.9em; border-collapse: collapse;">
                    <tr><td style="width: 38%; padding: 4px 0;"><strong>Developer / Author:</strong></td><td>${identity.developer}</td></tr>
                    <tr><td style="padding: 4px 0;"><strong>License:</strong></td><td>${identity.license} (GNU General Public License v3.0)</td></tr>
                    <tr><td style="padding: 4px 0;"><strong>Core Subsystems:</strong></td><td>Electron ${process.versions.electron} / Node ${process.versions.node} / Chrome ${process.versions.chrome}</td></tr>
                    <tr><td style="padding: 4px 0;"><strong>Cybersecurity Workbench:</strong></td><td>CIPHERX Core CLI + Windows / WSL2 Linux Subsystem</td></tr>
                </table>
            </div>
        `,
        buttons: [
            {label: "GitHub Repository", action: `electron.shell.openExternal('${identity.repository}')`},
            {label: "Close", action: ""}
        ]
    }, () => {
        window.keyboard.attach();
        if (window.term && window.term[window.currentTerm]) {
            window.term[window.currentTerm].term.focus();
        }
    });
};

window.writeFile = (path) => {
    fs.writeFile(path, document.getElementById("fileEdit").value, "utf-8", () => {
        document.getElementById("fedit-status").innerHTML = "<i>File saved.</i>";
        if (window.audioManager && window.audioManager.granted) {
            try { window.audioManager.granted.play(); } catch(_) {}
        }
    });
};

window.writeSettingsFile = () => {
    const isWslSelected = document.getElementById("settingsEditor-useWsl") ? (document.getElementById("settingsEditor-useWsl").value === "true") : Boolean(window.settings.useWsl);
    const selectedDistro = document.getElementById("settingsEditor-wslDistro") ? document.getElementById("settingsEditor-wslDistro").value : (window.settings.wslDistro || "Ubuntu");

    window.settings = {
        shell: document.getElementById("settingsEditor-shell").value,
        shellArgs: document.getElementById("settingsEditor-shellArgs").value,
        useWsl: isWslSelected,
        wslDistro: selectedDistro,
        cwd: document.getElementById("settingsEditor-cwd").value,
        env: document.getElementById("settingsEditor-env").value,
        username: document.getElementById("settingsEditor-username").value,
        keyboard: document.getElementById("settingsEditor-keyboard").value,
        theme: document.getElementById("settingsEditor-theme").value,
        termFontSize: Number(document.getElementById("settingsEditor-termFontSize").value),
        audio: (document.getElementById("settingsEditor-audio").value === "true"),
        audioVolume: Number(document.getElementById("settingsEditor-audioVolume").value),
        disableFeedbackAudio: (document.getElementById("settingsEditor-disableFeedbackAudio").value === "true"),
        pingAddr: document.getElementById("settingsEditor-pingAddr").value,
        clockHours: Number(document.getElementById("settingsEditor-clockHours").value),
        port: Number(document.getElementById("settingsEditor-port").value),
        monitor: Number(document.getElementById("settingsEditor-monitor").value),
        nointro: (document.getElementById("settingsEditor-nointro").value === "true"),
        nocursor: (document.getElementById("settingsEditor-nocursor").value === "true"),
        iface: document.getElementById("settingsEditor-iface").value,
        allowWindowed: (document.getElementById("settingsEditor-allowWindowed").value === "true"),
        forceFullscreen: window.settings.forceFullscreen,
        keepGeometry: (document.getElementById("settingsEditor-keepGeometry").value === "true"),
        excludeThreadsFromToplist: (document.getElementById("settingsEditor-excludeThreadsFromToplist").value === "true"),
        hideDotfiles: (document.getElementById("settingsEditor-hideDotfiles").value === "true"),
        fsListView: (document.getElementById("settingsEditor-fsListView").value === "true"),
        experimentalGlobeFeatures: (document.getElementById("settingsEditor-experimentalGlobeFeatures").value === "true"),
        experimentalFeatures: (document.getElementById("settingsEditor-experimentalFeatures").value === "true"),
        reducedMotion: (document.getElementById("settingsEditor-reducedMotion").value === "true"),
        cipherxPath: document.getElementById("settingsEditor-cipherxPath") ? document.getElementById("settingsEditor-cipherxPath").value.trim() : (window.settings.cipherxPath || ""),
        termStartupBanner: document.getElementById("settingsEditor-termStartupBanner") ? (document.getElementById("settingsEditor-termStartupBanner").value === "true") : true,
        clipboardShortcutMode: document.getElementById("settingsEditor-clipboardShortcutMode") ? document.getElementById("settingsEditor-clipboardShortcutMode").value : "modern"
    };

    // Range validation
    if (isNaN(window.settings.termFontSize) || window.settings.termFontSize < 8 || window.settings.termFontSize > 36) {
        window.settings.termFontSize = 15;
    }
    if (isNaN(window.settings.audioVolume) || window.settings.audioVolume < 0.0 || window.settings.audioVolume > 1.0) {
        window.settings.audioVolume = 1.0;
    }
    if (isNaN(window.settings.port) || window.settings.port < 1024 || window.settings.port > 65530) {
        window.settings.port = 3000;
    }

    if (window.settings.reducedMotion) {
        document.body.classList.add("reduced-motion");
    } else {
        document.body.classList.remove("reduced-motion");
    }

    Object.keys(window.settings).forEach(key => {
        if (window.settings[key] === "undefined") {
            delete window.settings[key];
        }
    });

    fs.writeFileSync(settingsFile, JSON.stringify(window.settings, "", 4));
    if (window.audioManager && window.audioManager.granted) {
        try { window.audioManager.granted.play(); } catch(_) {}
    }
    document.getElementById("settingsEditorStatus").innerText = "New values written to settings.json file at "+new Date().toTimeString();
};

window.toggleFullScreen = () => {
    let useFullscreen = (electronWin.isFullScreen() ? false : true);
    electronWin.setFullScreen(useFullscreen);

    //Update settings
    window.lastWindowState["useFullscreen"] = useFullscreen;

    fs.writeFileSync(lastWindowStateFile, JSON.stringify(window.lastWindowState, "", 4));
};

// Display available keyboard shortcuts and custom shortcuts helper
window.openShortcutsHelp = () => {
    if (document.getElementById("settingsEditor")) return;
    if (window.audioManager && window.audioManager.info) {
        try { window.audioManager.info.play(); } catch(_) {}
    }

    const shortcutsDefinition = {
        "COPY": "Copy selected buffer from the terminal.",
        "PASTE": "Paste system clipboard to the terminal.",
        "SELECT_ALL": "Select all text buffer in the active terminal.",
        "CLEAR": "Clear active terminal buffer.",
        "NEXT_TAB": "Switch to the next opened terminal tab (left to right order).",
        "PREVIOUS_TAB": "Switch to the previous opened terminal tab (right to left order).",
        "TAB_X": "Switch to terminal tab <strong>X</strong>, or create it if it hasn't been opened yet.",
        "SETTINGS": "Open the settings editor.",
        "SHORTCUTS": "List and edit available keyboard shortcuts.",
        "FUZZY_SEARCH": "Search for entries in the current working directory.",
        "FS_LIST_VIEW": "Toggle between list and grid view in the file browser.",
        "FS_DOTFILES": "Toggle hidden files and directories in the file browser.",
        "KB_PASSMODE": "Toggle the on-screen keyboard's \"Password Mode\", which allows you to safely<br>type sensitive information even if your screen might be recorded (disable visual input feedback).",
        "DEV_DEBUG": "Open Chromium Dev Tools, for debugging purposes.",
        "DEV_RELOAD": "Trigger front-end hot reload.",
        "CIPHERX_WORKBENCH": "Open the CIPHERX Cybersecurity Workbench (Tool Catalog, Diagnostics, Compatibility).",
        "FIREWALL_SHIELD": "Play the CIPHERX Firewall Shield cinematic mock trace (auto-running perimeter animation, like the earth intro).",
        "CIPHERX_STATUS": "Print real CIPHERX status and environment metrics to the active terminal.",
        "CIPHERX_DOCTOR": "Run real CIPHERX system diagnostics directly in the active terminal.",
        "ABOUT": `Open About ${identity.productName} dialog.`
    };

    let appList = "";
    window.shortcuts.filter(e => e.type === "app").forEach(cut => {
        let action = (cut.action.startsWith("TAB_")) ? "TAB_X" : cut.action;

        appList += `<tr>
                        <td>${(cut.enabled) ? 'YES' : 'NO'}</td>
                        <td><input disabled type="text" maxlength=25 value="${cut.trigger}"></td>
                        <td>${shortcutsDefinition[action]}</td>
                    </tr>`;
    });

    let customList = "";
    window.shortcuts.filter(e => e.type === "shell").forEach(cut => {
        customList += `<tr>
                            <td>${(cut.enabled) ? 'YES' : 'NO'}</td>
                            <td><input disabled type="text" maxlength=25 value="${cut.trigger}"></td>
                            <td>
                                <input disabled type="text" placeholder="Run terminal command..." value="${cut.action}">
                                <input disabled type="checkbox" name="shortcutsHelpNew_Enter" ${(cut.linebreak) ? 'checked' : ''}>
                                <label for="shortcutsHelpNew_Enter">Enter</label>
                            </td>
                        </tr>`;
    });

    window.keyboard.detach();
    new Modal({
        type: "custom",
        title: `Available Keyboard Shortcuts <i>(v${electron.remote.app.getVersion()})</i>`,
        html: `<h5>Using either the on-screen or a physical keyboard, you can use the following shortcuts:</h5>
                <details open id="shortcutsHelpAccordeon1">
                    <summary>Emulator shortcuts</summary>
                    <table class="shortcutsHelp">
                        <tr>
                            <th>Enabled</th>
                            <th>Trigger</th>
                            <th>Action</th>
                        </tr>
                        ${appList}
                    </table>
                </details>
                <br>
                <details id="shortcutsHelpAccordeon2">
                    <summary>Custom command shortcuts</summary>
                    <table class="shortcutsHelp">
                        <tr>
                            <th>Enabled</th>
                            <th>Trigger</th>
                            <th>Command</th>
                        <tr>
                       ${customList}
                    </table>
                </details>
                <br>`,
        buttons: [
            {label: "Open Shortcuts File", action:`electron.shell.openPath('${shortcutsFile}');electronWin.minimize();`},
            {label: "Reload UI", action: "window.location.reload(true);"},
        ]
    }, () => {
        window.keyboard.attach();
        window.term[window.currentTerm].term.focus();
    });

    let wrap1 = document.getElementById('shortcutsHelpAccordeon1');
    let wrap2 = document.getElementById('shortcutsHelpAccordeon2');

    wrap1.addEventListener('toggle', e => {
        wrap2.open = !wrap1.open;
    });

    wrap2.addEventListener('toggle', e => {
        wrap1.open = !wrap2.open;
    });
};

window.useAppShortcut = action => {
    switch(action) {
        case "COPY":
            window.term[window.currentTerm].clipboard.copy();
            return true;
        case "PASTE":
            window.term[window.currentTerm].clipboard.paste();
            return true;
        case "SELECT_ALL":
            if (window.audioManager && window.audioManager.keyboard) {
                try { window.audioManager.keyboard.play(); } catch(_) {}
            }
            window.term[window.currentTerm].clipboard.selectAll();
            return true;
        case "CLEAR":
            if (window.audioManager && window.audioManager.denied) {
                try { window.audioManager.denied.play(); } catch(_) {}
            }
            window.term[window.currentTerm].clipboard.clear();
            return true;
        case "NEXT_TAB":
                if (window.term[window.currentTerm+1]) {
                    window.focusShellTab(window.currentTerm+1);
                } else if (window.term[window.currentTerm+2]) {
                    window.focusShellTab(window.currentTerm+2);
                } else if (window.term[window.currentTerm+3]) {
                    window.focusShellTab(window.currentTerm+3);
                } else if (window.term[window.currentTerm+4]) {
                    window.focusShellTab(window.currentTerm+4);
                } else {
                    window.focusShellTab(0);
                }
            return true;
        case "PREVIOUS_TAB":
                let i = window.currentTerm || 4;
                if (window.term[i] && i !== window.currentTerm) {
                    window.focusShellTab(i);
                } else if (window.term[i-1]) {
                    window.focusShellTab(i-1);
                } else if (window.term[i-2]) {
                    window.focusShellTab(i-2);
                } else if (window.term[i-3]) {
                    window.focusShellTab(i-3);
                } else if (window.term[i-4]) {
                    window.focusShellTab(i-4);
                }
            return true;
        case "TAB_1":
            window.focusShellTab(0);
            return true;
        case "TAB_2":
            window.focusShellTab(1);
            return true;
        case "TAB_3":
            window.focusShellTab(2);
            return true;
        case "TAB_4":
            window.focusShellTab(3);
            return true;
        case "TAB_5":
            window.focusShellTab(4);
            return true;
        case "SETTINGS":
            if (window.audioManager && window.audioManager.panels) {
                try { window.audioManager.panels.play(); } catch(_) {}
            }
            window.openSettings();
            return true;
        case "ABOUT":
            if (window.audioManager && window.audioManager.info) {
                try { window.audioManager.info.play(); } catch(_) {}
            }
            window.openAbout();
            return true;
        case "SHORTCUTS":
            if (window.audioManager && window.audioManager.info) {
                try { window.audioManager.info.play(); } catch(_) {}
            }
            window.openShortcutsHelp();
            return true;
        case "FUZZY_SEARCH":
            if (window.audioManager && window.audioManager.scan) {
                try { window.audioManager.scan.play(); } catch(_) {}
            }
            window.activeFuzzyFinder = new FuzzyFinder();
            return true;
        case "CIPHERX_WORKBENCH":
            if (window.audioManager && window.audioManager.granted) {
                try { window.audioManager.granted.play(); } catch(_) {}
            }
            window.openCipherxWorkspace();
            return true;
        case "FIREWALL_SHIELD":
            if (window.audioManager && window.audioManager.alarm) {
                try { window.audioManager.alarm.play(); } catch(_) {}
            }
            window.openFirewallSim();
            return true;
        case "CIPHERX_STATUS":
            if (window.audioManager && window.audioManager.stdin) {
                try { window.audioManager.stdin.play(); } catch(_) {}
            }
            if (window.term && window.term[window.currentTerm]) {
                window.term[window.currentTerm].writelr("cipherx status");
            }
            return true;
        case "CIPHERX_DOCTOR":
            if (window.audioManager && window.audioManager.stdin) {
                try { window.audioManager.stdin.play(); } catch(_) {}
            }
            if (window.term && window.term[window.currentTerm]) {
                window.term[window.currentTerm].writelr("cipherx doctor");
            }
            return true;
        case "FS_LIST_VIEW":
            if (window.fsDisp && typeof window.fsDisp.toggleListview === "function") {
                window.fsDisp.toggleListview();
            }
            return true;
        case "FS_DOTFILES":
            if (window.fsDisp && typeof window.fsDisp.toggleHidedotfiles === "function") {
                window.fsDisp.toggleHidedotfiles();
            }
            return true;
        case "KB_PASSMODE":
            window.keyboard.togglePasswordMode();
            return true;
        case "DEV_DEBUG":
            electron.remote.getCurrentWindow().webContents.toggleDevTools();
            return true;
        case "DEV_RELOAD":
            window.location.reload(true);
            return true;
        default:
            console.warn(`Unknown "${action}" app shortcut action`);
            return false;
    }
};

// Global keyboard shortcuts
const globalShortcut = electron.remote.globalShortcut;
globalShortcut.unregisterAll();

window.registerKeyboardShortcuts = () => {
    window.shortcuts.forEach(cut => {
        if (!cut.enabled) return;

        if (cut.type === "app") {
            if (cut.action === "TAB_X") {
                for (let i = 1; i <= 5; i++) {
                    let trigger = cut.trigger.replace("X", i);
                    let dfn = () => { window.useAppShortcut(`TAB_${i}`) };
                    globalShortcut.register(trigger, dfn);
                }
            } else {
                globalShortcut.register(cut.trigger, () => {
                    window.useAppShortcut(cut.action);
                });
            }
        } else if (cut.type === "shell") {
            globalShortcut.register(cut.trigger, () => {
                let fn = (cut.linebreak) ? "writelr" : "write";
                window.term[window.currentTerm][fn](cut.action);
            });
        } else {
            console.warn(`${cut.trigger} has unknown type`);
        }
    });
};
window.registerKeyboardShortcuts();

// See #361
window.addEventListener("focus", () => {
    window.registerKeyboardShortcuts();
});

window.addEventListener("blur", () => {
    globalShortcut.unregisterAll();
});

// Prevent showing menu, exiting fullscreen or app with keyboard shortcuts
document.addEventListener("keydown", e => {
    if (e.key === "Alt") {
        e.preventDefault();
    }
    if (e.code.startsWith("Alt") && e.ctrlKey && e.shiftKey) {
        e.preventDefault();
    }
    if (e.key === "F11" && !settings.allowWindowed) {
        e.preventDefault();
    }
    if (e.code === "KeyD" && e.ctrlKey) {
        e.preventDefault();
    }
    if (e.code === "KeyA" && e.ctrlKey) {
        e.preventDefault();
    }
});

// Fix #265
window.addEventListener("keyup", e => {
    if (require("os").platform() === "win32" && e.key === "F4" && e.altKey === true) {
        electron.remote.app.quit();
    }
});

// Fix double-tap zoom on touchscreens
electron.webFrame.setVisualZoomLevelLimits(1, 1);

// Resize terminal with window
window.onresize = () => {
    if (typeof window.currentTerm !== "undefined") {
        if (typeof window.term[window.currentTerm] !== "undefined") {
            window.term[window.currentTerm].fit();
        }
    }
};

// See #413
window.resizeTimeout = null;
let electronWin = (typeof remote !== "undefined" && remote.getCurrentWindow) ? remote.getCurrentWindow() : null;
window.electronWin = electronWin;
if (electronWin) {
    electronWin.on("resize", () => {
        if (settings.keepGeometry === false) return;
        clearTimeout(window.resizeTimeout);
        window.resizeTimeout = setTimeout(() => {
            let win = remote.getCurrentWindow();
            if (win.isFullScreen()) return false;
            if (win.isMaximized()) {
                win.unmaximize();
                win.setFullScreen(true);
                return false;
            }

            let size = win.getSize();

            if (size[0] >= size[1]) {
                win.setSize(size[0], parseInt(size[0] * 9 / 16));
            } else {
                win.setSize(size[1], parseInt(size[1] * 9 / 16));
            }
        }, 100);
    });

    electronWin.on("leave-full-screen", () => {
        remote.getCurrentWindow().setSize(960, 540);
    });
}
