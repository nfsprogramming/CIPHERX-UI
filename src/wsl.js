const cp = require("child_process");
const fs = require("fs");
const path = require("path");

const wsl = {
    isAvailable: () => {
        if (process.platform !== "win32") return false;
        try {
            const res = cp.spawnSync("wsl.exe", ["--status"], { timeout: 3000 });
            return res.status === 0;
        } catch (_) {
            return false;
        }
    },

    getDistros: () => {
        if (process.platform !== "win32") return [];
        try {
            const buf = cp.execSync("wsl.exe -l -q", { timeout: 4000 });
            // wsl.exe -l -q output in Windows is UTF-16LE
            const str = buf.toString("utf16le");
            const lines = str.split(/\r?\n/).map(s => s.trim().replace(/\0/g, "")).filter(Boolean);
            return lines;
        } catch (e) {
            return [];
        }
    },

    getDefaultDistro: () => {
        const distros = wsl.getDistros();
        if (distros.length === 0) return "Ubuntu";
        const nonDocker = distros.filter(d => !d.toLowerCase().includes("docker"));
        return nonDocker.length > 0 ? nonDocker[0] : distros[0];
    },

    toWslPath: (winPath) => {
        if (!winPath || typeof winPath !== "string") return winPath;
        let p = winPath.trim();
        const match = p.match(/^([a-zA-Z]):[/\\]?(.*)$/);
        if (match) {
            const drive = match[1].toLowerCase();
            const rest = match[2].replace(/\\/g, "/");
            return `/mnt/${drive}${rest ? "/" + rest : ""}`;
        }
        return p.replace(/\\/g, "/");
    },

    toWinPath: (wslPath, distro = "Ubuntu") => {
        if (!wslPath || typeof wslPath !== "string") return wslPath;
        let p = wslPath.trim();
        const match = p.match(/^\/mnt\/([a-zA-Z])(\/.*)?$/);
        if (match) {
            const drive = match[1].toUpperCase() + ":";
            const rest = (match[2] || "").replace(/\//g, "\\");
            return drive + (rest || "\\");
        }
        if (p.startsWith("/")) {
            const normalized = p.replace(/\//g, "\\");
            return `\\\\wsl.localhost\\${distro}${normalized}`;
        }
        return p;
    },

    isWslTarget: (settings) => {
        if (process.platform !== "win32") return false;
        if (!settings) return false;
        if (settings.useWsl === true) return true;
        const shell = (settings.shell || "").toLowerCase();
        return shell.endsWith("wsl.exe") || shell.endsWith("wsl") || shell === "bash.exe";
    }
};

module.exports = wsl;
