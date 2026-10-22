/**
 * CIPHERX Unified Service Engine
 *
 * ONE engine for EVERY service. No tabs per service:
 * each service is launched through its own standalone window and
 * its own bootloader, all sharing the active app theme.
 *
 * "Open a new bootloader for the service, then show it."
 */

const {ipcRenderer} = require("electron");

/**
 * Service registry. Every service follows the same contract:
 * glyph, title, clearance and per-service boot log lines.
 * The runtime location is resolved in the service window itself.
 */
const SERVICES = {
    gods_eye: {
        id: "gods_eye",
        name: "GODS EYE",
        glyph: "&#9737;",
        title: "NFS // GODS EYE",
        subtitle: "GEOSURVEILLANCE RELAY",
        clearance: "SV-4 FEED CLEARANCE",
        hints: ["ORBITAL RELAY", "SAT UPLINK", "TILE CACHE"],
        bootLines: [
            "RESOLVING ORBITAL RELAY...",
            "SAT CRYPTO HANDSHAKE: STRONG",
            "SYNCING GEOSURVEILLANCE GRID...",
            "SERVICE READY // OPENING VIEWPORT"
        ]
    }
};
window.CIPHERX_SERVICES = SERVICES;

/**
 * Play the unified bootloader overlay for a service, then open its
 * standalone bootloader window. Sequence mirrors the NFS secure BIOS.
 */
let svcBootRunning = false;
window.bootService = serviceId => new Promise(async resolve => {
    const svc = SERVICES[serviceId];
    if (!svc || svcBootRunning) return resolve(null);
    svcBootRunning = true;

    const btn = document.querySelector(`ul#main_shell_tabs > li.service_launch_btn[data-service="${serviceId}"]`);
    if (btn) btn.setAttribute("class", "service_launch_btn launching");

    const overlay = document.createElement("section");
    overlay.setAttribute("id", "service_boot_screen");
    overlay.innerHTML = `
        <div class="nfs-boot-container">
            <div class="nfs-boot-emblem">
                <span class="nfs-boot-bolt">&#9889;</span>
                <span>${svc.glyph} ${svc.name} // SECURE SERVICE GATE</span>
            </div>
            <h1 data-text="${svc.title}" id="svc_boot_title">${svc.title}</h1>
            <div class="nfs-boot-meta-deck">
                <span class="nfs-boot-tag">MODE: <strong>${svc.subtitle}</strong></span>
                <span class="nfs-boot-tag">BUS: <strong>${svc.hints[0]}</strong></span>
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

    document.body.appendChild(overlay);
    const tasksDisplay = document.getElementById("svc_boot_tasks");
    const statusText = document.getElementById("svc_boot_status_text");
    const title = document.getElementById("svc_boot_title");
    const rgb = `${window.theme.r}, ${window.theme.g}, ${window.theme.b}`;
    if (title) title.setAttribute("style", `border: 0.46vh solid rgb(${rgb});`);

    if (window.audioManager && window.audioManager.theme) window.audioManager.theme.play();

    for (let i = 0; i < svc.bootLines.length; i++) {
        const line = svc.bootLines[i];
        const el = document.createElement("span");
        el.textContent = "> " + line;
        tasksDisplay.appendChild(el);
        if (window.audioManager && window.audioManager.stdout) {
            try { window.audioManager.stdout.play(); } catch(_) {}
        }
        await _delay(320);
        el.setAttribute("class", "on");
    }

    if (statusText) {
        statusText.innerHTML = `<strong style="color: rgb(${rgb});">${svc.name.toUpperCase()} // HANDOFF COMPLETE</strong>`;
    }
    if (window.audioManager && window.audioManager.granted) {
        try { window.audioManager.granted.play(); } catch(_) {}
    }
    if (title) {
        title.setAttribute("class", "glitch");
        await _delay(240);
        title.setAttribute("class", "");
        title.setAttribute("style", `border: 0.46vh solid rgb(${rgb});`);
    }

    await _delay(180);

    // Open the NEW bootloader window for this service (never a reused tab)
    ipcRenderer.send("openServiceWindow", {
        service: svc.id,
        title: svc.title,
        name: svc.name,
        themeName: window.settings.theme || "cipherx"
    });

    overlay.setAttribute("class", "hidden");
    setTimeout(() => {
        if (overlay.parentNode) overlay.remove();
        if (btn) btn.setAttribute("class", "service_launch_btn");
        svcBootRunning = false;
        resolve(svc.id);
    }, 400);
});
