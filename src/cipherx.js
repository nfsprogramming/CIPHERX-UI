/**
 * CIPHERX CLI Integration Adapter
 * 
 * Provides a structured, process-isolated bridge between CIPHER UI
 * and the real CIPHERX cybersecurity workbench binary (`cipherx.exe` / `cipherx`).
 * 
 * All interactions use strict argv array passing without shell interpolation,
 * honoring the non-root, non-simulated CIPHERX execution model.
 */

const { execFile } = require("child_process");
const fs = require("fs");
const path = require("path");

class CipherxAdapter {
    constructor(options = {}) {
        this.customPath = options.executablePath || null;
        this._cachedPath = null;
    }

    /**
     * Resolves the canonical path to the cipherx binary.
     * Searches configured path, CIPHERX_BIN env, cargo bin directory, PATH, and local target folder.
     * @returns {string|null}
     */
    findExecutable() {
        if (this.customPath && fs.existsSync(this.customPath)) {
            return this.customPath;
        }

        if (typeof window !== "undefined" && window.settings && window.settings.cipherxPath && window.settings.cipherxPath.trim() !== "") {
            const configPath = window.settings.cipherxPath.trim();
            if (fs.existsSync(configPath)) {
                return configPath;
            }
        }

        if (this._cachedPath && fs.existsSync(this._cachedPath)) {
            return this._cachedPath;
        }

        const candidates = [];

        if (process.env.CIPHERX_BIN) {
            candidates.push(process.env.CIPHERX_BIN);
        }

        const homeDir = process.env.USERPROFILE || process.env.HOME || "";
        if (homeDir) {
            candidates.push(path.join(homeDir, ".cargo", "bin", process.platform === "win32" ? "cipherx.exe" : "cipherx"));
        }

        // Relative paths if CIPHERX workspace is adjacent
        candidates.push(
            path.resolve(__dirname, "../../CIPHERX/target/release", process.platform === "win32" ? "cipherx.exe" : "cipherx"),
            path.resolve(__dirname, "../../CIPHERX/target/debug", process.platform === "win32" ? "cipherx.exe" : "cipherx"),
            path.resolve("E:/CIPHERX/target/release", process.platform === "win32" ? "cipherx.exe" : "cipherx"),
            path.resolve("E:/CIPHERX/target/debug", process.platform === "win32" ? "cipherx.exe" : "cipherx")
        );

        for (const candidate of candidates) {
            if (candidate && fs.existsSync(candidate)) {
                this._cachedPath = candidate;
                return candidate;
            }
        }

        // Fallback: search system PATH via which/where
        try {
            const which = require("which");
            const binName = process.platform === "win32" ? "cipherx.exe" : "cipherx";
            const resolved = which.sync(binName, { nothrow: true });
            if (resolved && fs.existsSync(resolved)) {
                this._cachedPath = resolved;
                return resolved;
            }
        } catch (_) {}

        return null;
    }

    /**
     * Checks if CIPHERX is installed and accessible.
     * @returns {boolean}
     */
    isAvailable() {
        return Boolean(this.findExecutable());
    }

    /**
     * Low-level safe execution of cipherx CLI with argv array.
     * Never invokes a system shell.
     * @param {string[]} args 
     * @param {object} options 
     * @returns {Promise<{code: number, stdout: string, stderr: string, json: object|null}>}
     */
    exec(args = [], options = {}) {
        return new Promise((resolve, reject) => {
            const exe = this.findExecutable();
            if (!exe) {
                return reject(new Error("CIPHERX executable not found. Please ensure cipherx is built and in PATH."));
            }

            // Ensure --json flag is appended if not already present
            const finalArgs = [...args];
            if (!finalArgs.includes("--json")) {
                finalArgs.push("--json");
            }

            const execOptions = {
                timeout: options.timeout || 15000,
                maxBuffer: 4 * 1024 * 1024,
                windowsHide: true,
                cwd: options.cwd || process.cwd(),
                env: { ...process.env, ...(options.env || {}) }
            };

            execFile(exe, finalArgs, execOptions, (error, stdout, stderr) => {
                let json = null;
                const trimmedOut = (stdout || "").trim();
                if (trimmedOut) {
                    try {
                        json = JSON.parse(trimmedOut);
                    } catch (_) {
                        json = null;
                    }
                }

                const exitCode = error ? (typeof error.code === "number" ? error.code : 1) : 0;

                // CIPHERX CLI commands like `doctor` or validation commands return exit code 1 or 2
                // to indicate diagnostic status, while still outputting valid JSON envelopes.
                if (json !== null) {
                    return resolve({
                        code: exitCode,
                        stdout: trimmedOut,
                        stderr: (stderr || "").trim(),
                        json
                    });
                }

                if (error) {
                    return reject(new Error(`CIPHERX execution failed (exit ${exitCode}): ${stderr || error.message}`));
                }

                resolve({
                    code: 0,
                    stdout: trimmedOut,
                    stderr: (stderr || "").trim(),
                    json: null
                });
            });
        });
    }

    /**
     * Get version information from CIPHERX
     */
    async getVersion() {
        const res = await this.exec(["version"]);
        return res.json && res.json.data ? res.json.data : null;
    }

    /**
     * Get system environment, database, registry, and storage status
     */
    async getStatus() {
        const res = await this.exec(["status"]);
        return res.json && res.json.data ? res.json.data : null;
    }

    /**
     * Run system diagnostics (PASS / WARN / FAIL / SKIPPED)
     */
    async getDoctor() {
        const res = await this.exec(["doctor"]);
        return res.json && res.json.data ? res.json.data : null;
    }

    /**
     * List registered tools, optionally filtered by category
     * @param {string} [category]
     */
    async listTools(category = null) {
        const args = ["list"];
        if (category) {
            args.push("--category", String(category));
        }
        const res = await this.exec(args);
        return res.json && res.json.data ? res.json.data : { tools: [], total: 0 };
    }

    /**
     * Search tool registry with ranked query matching
     * @param {string} query
     */
    async searchTools(query) {
        if (!query || typeof query !== "string" || !query.trim()) {
            return { query: "", results: [] };
        }
        const res = await this.exec(["search", query.trim()]);
        return res.json && res.json.data ? res.json.data : { query, results: [] };
    }

    /**
     * Show detailed metadata for a registered tool
     * @param {string} toolId
     */
    async getToolInfo(toolId) {
        if (!toolId) throw new Error("Missing tool ID");
        const res = await this.exec(["info", String(toolId).trim()]);
        return res.json && res.json.data ? res.json.data.tool : null;
    }

    /**
     * Check compatibility for a tool or all tools
     * @param {string} [target="all"]
     */
    async getCompatibility(target = "all") {
        const res = await this.exec(["compatibility", String(target).trim()]);
        return res.json && res.json.data ? res.json.data : null;
    }

    /**
     * Generate dry-run installation plan without mutating the environment
     * @param {string} toolId
     */
    async getInstallationPlan(toolId) {
        if (!toolId) throw new Error("Missing tool ID");
        const res = await this.exec(["install", String(toolId).trim(), "--dry-run"]);
        return res.json && res.json.data ? res.json.data : null;
    }

    /**
     * Build a formatted command string suitable for launching in terminal
     * @param {string} subcommand
     * @param  {...string} args
     */
    buildTerminalCommand(subcommand, ...args) {
        const parts = ["cipherx", subcommand, ...args];
        return parts.join(" ");
    }

    /**
     * Execute a command directly in the active terminal tab
     * @param {string} commandString
     */
    runInTerminal(commandString) {
        if (typeof window !== "undefined" && window.term && window.term[window.currentTerm]) {
            window.term[window.currentTerm].writelr(commandString);
            return true;
        }
        return false;
    }
}

// Singleton instance for convenience
const defaultAdapter = new CipherxAdapter();

module.exports = {
    CipherxAdapter,
    cipherx: defaultAdapter
};
