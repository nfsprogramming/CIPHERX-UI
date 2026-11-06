/**
 * CIPHERX Service Bootloader (standalone per-service window)
 *
 * Every service gets the SAME unified boot here: active theme vars,
 * the NFS secure-BIOS sequence and REAL runtime checks. No tabs.
 *
 * Supported services:
 *   - gods_eye : auto-locates the local Gods Eye runtime (dev relay
 *                on the configured port, or a static build) and loads
 *                it once clearance is granted.
 */

const {ipcRenderer, remote} = require("electron");
const fs = require("fs");
const path = require("path");
const url = require("url");
const http = require("http");

// ------------------------------------------------------------- settings/theme
const settingsFile = path.join(remote.app.getPath("userData"), "settings.json");
let settings = {};
try {
    settings = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
} catch(e) { /* defaults below */ }

const themesDir = path.join(remote.app.getPath("userData"), "themes");
const innerThemesDir = path.join(__dirname, "assets", "themes");
const fontsDir = path.join(remote.app.getPath("userData"), "fonts");
const innerFontsDir = path.join(__dirname, "assets", "fonts");

const _purifyCSS = s => `${s}`.replace(/[^a-zA-Z0-9,"'\. \-_\/\(\)\\#]/g, "").replace(/\\/g, "");

const SERVICES = {
    gods_eye: {
        id: "gods_eye",
        name: "GODS EYE",
        subtitle: "GEOSURVEILLANCE RELAY",
        clearance: "SV-4 FEED CLEARANCE",
        root: path.join(__dirname, "..", "Gods Eye"),
        defaultPort: Number(settings.godsEyePort) || 5173,
        serveCommand: `cd "Gods Eye" && npm install && npm run dev`,
        docsHint: `Gods Eye/README.md`
    }
};

function log(msg) {
    console.info("[CIPHERX Service] " + msg);
    try {
        ipcRenderer.send("log", "info", "SERVICE BOOT :: " + msg);
    } catch(e) { /* console only */ }
}

async function _delay(ms) {
    await new Promise(r => setTimeout(r, ms));
}

// --------------------------------------------------------------- theme loader
function loadLocalTheme(themeName) {
    for (const base of [themesDir, innerThemesDir]) {
        try {
            return JSON.parse(fs.readFileSync(path.join(base, themeName + ".json"), "utf8"));
        } catch(e) { /* try next source */ }
    }
    try {
        return JSON.parse(fs.readFileSync(path.join(innerThemesDir, "cipherx.json"), "utf8"));
    } catch(e) {
        return {
            colors: {
                r: 0, g: 212, b: 212,
                black: "#090c10", light_black: "#0d1117", grey: "#1c2430",
                red: "#f85149", yellow: "#d29922", green: "#3fb950"
            },
            cssvars: { font_main: "monospace", font_main_light: "monospace" },
            terminal: { fontFamily: "monospace" }
        };
    }
}

function applyTheme(themeName) {
    const theme = loadLocalTheme(themeName || settings.theme || "cipherx");
    const css = `:root {
        --font_main: "${_purifyCSS((theme.cssvars || {}).font_main || "monospace")}";
        --font_main_light: "${_purifyCSS((theme.cssvars || {}).font_main_light || "monospace")}";
        --font_mono: "${_purifyCSS((theme.terminal || {}).fontFamily || "monospace")}";
        --color_r: ${Number(theme.colors.r) || 0};
        --color_g: ${Number(theme.colors.g) || 212};
        --color_b: ${Number(theme.colors.b) || 212};
        --color_black: ${_purifyCSS(theme.colors.black || "#090c10")};
        --color_light_black: ${_purifyCSS(theme.colors.light_black || "#0d1117")};
        --color_grey: ${_purifyCSS(theme.colors.grey || "#1c2430")};
        --color_red: ${_purifyCSS(theme.colors.red || "#f85149")};
        --color_yellow: ${_purifyCSS(theme.colors.yellow || "#d29922")};
    }
    body { font-family: var(--font_main), sans-serif; }`;
    const styleTag = document.createElement("style");
    styleTag.textContent = css;
    document.head.appendChild(styleTag);
    document.body.style.background = theme.colors.black || "#090c10";
    return theme;
}

async function loadFonts(theme) {
    const fontDir = fs.existsSync(fontsDir) ? fontsDir : innerFontsDir;
    const families = [
        ((theme.cssvars || {}).font_main),
        ((theme.terminal || {}).fontFamily)
    ].filter(Boolean);
    for (const fam of families) {
        try {
            const file = path.join(fontDir, fam.toLowerCase().replace(/ /g, "_") + ".woff2");
            if (!fs.existsSync(file)) continue;
            const ff = new FontFace(fam, `url("${file.replace(/\\/g, "/")}")`);
            document.fonts.add(ff);
            await document.fonts.load("12px " + fam);
        } catch(err) { log("font load skipped: " + err.message); }
    }
}

// ----------------------------------------------------------- runtime discovery
function probeOnce(host, port, timeout = 1200) {
    return new Promise(resolve => {
        let settled = false;
        const req = http.request({ host, port, path: "/", timeout }, res => {
            res.resume();
            settled = true;
            clearTimeout(tid);
            resolve(true);
        });
        const tid = setTimeout(() => {
            if (!settled) req.destroy();
            resolve(false);
        }, timeout);
        req.on("error", () => {
            clearTimeout(tid);
            resolve(false);
        });
        req.end();
    });
}

// Dual-stack: the relay may bind ::1 (IPv6) only on some machines.
async function probeHTTP(port, timeout = 1200) {
    if (await probeOnce("127.0.0.1", port, timeout)) return true;
    return probeOnce("::1", port, timeout);
}

async function locateRuntime(svc) {
    // 1) Relay already running: dev server or vite preview
    if (await probeHTTP(svc.defaultPort)) {
        log(`${svc.id} relay detected on port ${svc.defaultPort}`);
        return { ok: true, reason: "RELAY DETECTED", target: `http://localhost:${svc.defaultPort}/` };
    }

    // 2) Static production build shipped with the checkout
    const buildCandidates = [
        path.join(svc.root, "build", "html"),
        path.join(svc.root, "dist")
    ];
    for (const b of buildCandidates) {
        if (fs.existsSync(path.join(b, "index.html"))) {
            log(`${svc.id} static build detected at ${b}`);
            return {
                ok: true,
                reason: "STATIC BUILD",
                target: url.format({ pathname: path.join(b, "index.html"), protocol: "file:", slashes: true })
            };
        }
    }

    return { ok: false, reason: "NO RELAY + NO STATIC BUILD", target: null };
}

// ------------------------------------------------------------- offline panel
function showOfflinePanel(root, svc, reason) {    root.innerHTML = `
    <div class="svc-offline">
        <h2>${svc.name} :: OFFLINE</h2>
        <p>
            THE SERVICE BOOTLOADER VERIFIED THE MACHINE AND FOUND NO ${svc.name} RUNTIME.<br>
            DIAGNOSTIC: <strong>${reason}</strong> // PORT ${svc.defaultPort}: <strong>CLOSED</strong>
        </p>
        <p>
            BRING THE RELAY ONLINE FROM THE PROJECT ROOT, THEN RELAUNCH:<br>
            <code>${svc.serveCommand}</code><br>
            <strong>PORT</strong>: <code>${svc.defaultPort}</code>
        </p>
        <div class="svc-offline-actions">
            <button class="svc-btn" data-svc-action="copy">${"COPY COMMAND"}</button>
            <button class="svc-btn" data-svc-action="retry">RETRY BOOT</button>
            <button class="svc-btn exit" data-svc-action="close">RETURN TO CIPHERX</button>
        </div>
    </div>`;

    root.querySelectorAll("button[data-svc-action]").forEach(btn => {
        btn.addEventListener("click", () => {
            const a = btn.getAttribute("data-svc-action");
            if (a === "copy") {
                navigator.clipboard.writeText(svc.serveCommand).then(() => {
                    btn.textContent = "COPIED";
                    setTimeout(() => { btn.textContent = "COPY COMMAND"; }, 1500);
                });
            } else if (a === "retry") {
                window.location.reload(true);
            } else if (a === "close") {
                window.close();
            }
        });
    });

    window.addEventListener("keydown", e => {
        if (e.key === "Escape") window.close();
    });
}

// --------------------------------------------------------------- main handler
window.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const svcId = params.get("service") || "gods_eye";
    const svc = SERVICES[svcId];
    if (!svc) {
        document.body.innerHTML = "";
        showOfflinePanel(document.getElementById("service_boot_screen") || document.body, {
            id: "unknown", name: "SERVICE", defaultPort: "-", serveCommand: "", subtitle: ""
        }, "UNKNOWN SERVICE ID");
        return;
    }

    const themeName = params.get("theme") || settings.theme || "cipherx";
    const theme = applyTheme(themeName);
    await loadFonts(theme);
    const rgb = `${theme.colors.r}, ${theme.colors.g}, ${theme.colors.b}`;

    const root = document.getElementById("service_boot_screen");
    root.innerHTML = `
    <div class="nfs-boot-container">
        <div class="nfs-boot-emblem">
            <span class="nfs-boot-bolt">&#9889;</span>
            <span>NFS PROGRAMMING // SERVICE GATE: ${svc.name}</span>
        </div>
        <h1 data-text="NFS // ${svc.name}" id="svc_boot_title">NFS // ${svc.name}</h1>
        <div class="nfs-boot-meta-deck">
            <span class="nfs-boot-tag">MODE: <strong>${svc.subtitle}</strong></span>
            <span class="nfs-boot-tag">RELAY: <strong>PORT ${svc.defaultPort}</strong></span>
            <span class="nfs-boot-clearance">${svc.clearance}</span>
        </div>
        <div class="nfs-boot-tasklist" id="svc_boot_tasks"></div>
        <div class="nfs-boot-meter">
            <div class="nfs-boot-meter-bar"></div>
        </div>
        <div class="nfs-boot-handshake">
            <span class="nfs-boot-dot"></span>
            <span id="svc_boot_status_text">${svc.name.toUpperCase()} BOOTLOADER ENGAGED...</span>
        </div>
    </div>`;

    const tasks = document.getElementById("svc_boot_tasks");
    const statusText = document.getElementById("svc_boot_status_text");
    const title = document.getElementById("svc_boot_title");
    const addTask = async text => {
        const el = document.createElement("span");
        el.textContent = "> " + text;
        tasks.appendChild(el);
        await _delay(120);
        el.setAttribute("class", "on");
        await _delay(180);
        return el;
    };

    if (window.audioManager === undefined) {
        // Standalone window: mirror main-window task sounds is out of scope.
        // Keep silent; the engine handles audio on the CIPHERX side.
    }

    await _delay(300);
    statusText.innerText = `${svc.name.toUpperCase()} BOOTLOADER ENGAGED...`;

    await addTask("MOUNTING SECURE SERVICE GATE... OK");
    const probeTask = await addTask(`LOCATING ${svc.name.toUpperCase()} RUNTIME...`);

    const runtime = await locateRuntime(svc);
    probeTask.textContent = `> LOCATING ${svc.name.toUpperCase()} RUNTIME... ${runtime.reason}`;

    // ------------------------------------------------- grant + viewport handover
    const grantAccess = async target => {
        await addTask(`BINDING ${svc.subtitle} RELAY... OK`);
        await addTask("GRANTING FEED CLEARANCE...");
        statusText.innerHTML = `<strong style="color: ${theme.colors.green || "#3fb950"}">${svc.name.toUpperCase()} // ACCESS GRANTED — OPENING VIEWPORT</strong>`;
        if (title) {
            title.setAttribute("class", "glitch");
            await _delay(220);
            title.setAttribute("class", "");
            title.setAttribute("style", `border: 0.46vh solid rgb(${rgb});`);
        }
        await _delay(420);

        // Handover: navigate the BOOTLOADER window into the service runtime
        root.setAttribute("class", "hidden");
        await _delay(200);
        try {
            ipcRenderer.send("openServiceRuntime", { service: svcId, target });
        } catch(e) {
            window.location.href = target;
        }
    };

    if (runtime.ok) {
        await grantAccess(runtime.target);
        return;
    }

    // ------------------------------------- runtime missing: bring the relay ONLINE
    // CIPHERX itself installs the runtime packages on first boot and starts the
    // dev relay — one click, no terminal required by the operator.
    const RELAY_TIMEOUT = 20 * 60 * 1000; // first-boot npm install can take minutes
    const requestRelayStart = id => new Promise(resolve => {
        const tid = setTimeout(
            () => resolve({ok: false, reason: "RELAY BRING-ONLINE TIMED OUT"}),
            RELAY_TIMEOUT
        );
        ipcRenderer.once("startServiceRelay-reply", (e, reply) => {
            clearTimeout(tid);
            resolve(reply || {ok: false, reason: "NO RELAY REPLY"});
        });
        ipcRenderer.send("startServiceRelay", {service: id});
    });

    const diag = await addTask("DIAGNOSTIC: " + runtime.reason);
    diag.textContent = "> DIAGNOSTIC: " + runtime.reason;
    statusText.innerHTML = `<strong style="color: ${theme.colors.yellow || "#d29922"}">${svc.name.toUpperCase()} RUNTIME OFFLINE — CIPHERX RELAY ASSIST ENGAGED</strong>`;
    const bringTask = await addTask("REQUESTING RELAY BRING-ONLINE (FIRST BOOT INSTALLS PACKAGES)...");

    // Narrate the long wait (first boot npm install can take several minutes).
    const waitNotes = [
        "CONTACTING CIPHERX RELAY ASSIST...",
        "FIRST BOOT: INSTALLING RUNTIME PACKAGES...",
        "THIS CAN TAKE SEVERAL MINUTES — HOLDING SECURE WATCH...",
        "PREPARING SERVICE RELAY LAUNCH...",
        "HOLDING SECURE WATCH — RELAY SPINNING UP..."
    ];
    let noteIdx = 0;
    const ticker = setInterval(() => {
        statusText.innerHTML = `<strong style="color: ${
            theme.colors.yellow || "#d29922"
        }">${waitNotes[noteIdx++ % waitNotes.length]}</strong>`;
    }, 9000);

    try {
        const reply = await requestRelayStart(svcId);
        clearInterval(ticker);
        if (reply.ok) {
            bringTask.textContent = `> REQUESTING RELAY BRING-ONLINE... ${reply.reason || "RELAY ONLINE"}`;
            log(`${svc.id} relay brought online by CIPHERX assist`);
            await grantAccess(reply.target);
            return;
        }
        bringTask.textContent = "> REQUESTING RELAY BRING-ONLINE... FAILED";
        statusText.innerHTML = `<strong style="color: ${theme.colors.red || "#f85149"}">${svc.name.toUpperCase()} RELAY COULD NOT COME ONLINE</strong>`;
        await _delay(600);
        showOfflinePanel(root, svc, reply.reason || runtime.reason);
    } catch(err) {
        clearInterval(ticker);
        log("relay assist error: " + err.message);
        showOfflinePanel(root, svc, "RELAY ASSIST ERROR :: " + err.message);
    }
});
