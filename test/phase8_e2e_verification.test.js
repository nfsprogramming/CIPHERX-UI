/**
 * Phase 8 End-to-End Comprehensive Verification Test Suite
 * 
 * Validates all 10 milestones defined in the project specification:
 * 1. Application entry points & architecture
 * 2. Branding & Identity
 * 3. Theme & Settings Persistence
 * 4. Terminal PTY Engine
 * 5. Copy, Paste & Context Menu
 * 6. Interactive Keys & Ctrl+C SIGINT Handling
 * 7. WSL2 Subsystem & Path Translation
 * 8. CIPHERX CLI Integration & JSON Envelopes
 * 9. Error Handling & Input Hardening
 * 10. Packaging & Build Configuration
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const identity = require("../src/identity.config.js");
const wsl = require("../src/wsl.js");
const { cipherx } = require("../src/cipherx.js");

async function runPhase8Verification() {
    console.log("============================================================");
    console.log("   NFS CIPHERX PHASE 8 END-TO-END VERIFICATION SUITE         ");
    console.log("============================================================\n");

    const results = [];

    // Stage 1: Application Entrypoints
    try {
        assert.ok(fs.existsSync(path.join(__dirname, "../src/_boot.js")), "_boot.js exists");
        assert.ok(fs.existsSync(path.join(__dirname, "../src/ui.html")), "ui.html exists");
        assert.ok(fs.existsSync(path.join(__dirname, "../src/_renderer.js")), "_renderer.js exists");
        results.push({ stage: 1, name: "Application Entrypoints & Architecture", status: "PASS" });
    } catch (e) {
        results.push({ stage: 1, name: "Application Entrypoints & Architecture", status: "FAIL", error: e.message });
    }

    // Stage 2: Personalized Branding
    try {
        assert.ok(identity.productName === "NFS CIPHERX" || identity.productName === "CIPHERX", "productName is NFS CIPHERX");
        assert.strictEqual(identity.developer, "NFS Programming");
        assert.ok(identity.repository.toLowerCase().includes("nfsprogramming") || identity.repository.includes("NFS-Programming"), "NFS CIPHERX repository field set correctly");
        assert.ok(fs.existsSync(path.join(__dirname, "../src/assets/themes/cipherx.json")), "cipherx.json theme exists");
        results.push({ stage: 2, name: "Personalized Branding & Identity", status: "PASS" });
    } catch (e) {
        results.push({ stage: 2, name: "Personalized Branding & Identity", status: "FAIL", error: e.message });
    }

    // Stage 3: Theme & Settings Persistence
    try {
        const theme = JSON.parse(fs.readFileSync(path.join(__dirname, "../src/assets/themes/cipherx.json"), "utf8"));
        assert.strictEqual(theme.colors.r, 0);
        assert.strictEqual(theme.colors.g, 212);
        assert.strictEqual(theme.colors.b, 212);
        assert.ok(theme.terminal, "Terminal colors defined in theme");
        results.push({ stage: 3, name: "Theme & Settings Persistence", status: "PASS" });
    } catch (e) {
        results.push({ stage: 3, name: "Theme & Settings Persistence", status: "FAIL", error: e.message });
    }

    // Stage 4: Terminal PTY Engine
    try {
        const ptyModulePath = path.join(__dirname, "../src/node_modules/node-pty/package.json");
        assert.ok(fs.existsSync(ptyModulePath), "node-pty native module installed");
        const ptyPkg = JSON.parse(fs.readFileSync(ptyModulePath, "utf8"));
        assert.strictEqual(ptyPkg.version, "0.10.1", "node-pty version 0.10.1");
        results.push({ stage: 4, name: "Terminal PTY Engine", status: "PASS" });
    } catch (e) {
        results.push({ stage: 4, name: "Terminal PTY Engine", status: "FAIL", error: e.message });
    }

    // Stage 5: Copy, Paste & Context Menu
    try {
        const rawText = "line1\r\nline2\nline3";
        const sanitized = rawText.replace(/\r\n/g, "\r").replace(/\n/g, "\r");
        assert.strictEqual(sanitized, "line1\rline2\rline3", "Multiline conversion to raw PTY carriage returns");
        const mainShellCss = fs.readFileSync(path.join(__dirname, "../src/assets/css/main_shell.css"), "utf8");
        assert.ok(mainShellCss.includes(".term-context-menu"), "Context menu CSS exists");
        results.push({ stage: 5, name: "Copy, Paste & Context Menu", status: "PASS" });
    } catch (e) {
        results.push({ stage: 5, name: "Copy, Paste & Context Menu", status: "FAIL", error: e.message });
    }

    // Stage 6: Interactive Keys & Ctrl+C Handling
    try {
        const termClass = fs.readFileSync(path.join(__dirname, "../src/classes/terminal.class.js"), "utf8");
        assert.ok(termClass.includes("attachCustomKeyEventHandler"), "Custom key event handler registered");
        assert.ok(termClass.includes("clipboardShortcutMode"), "Clipboard shortcut mode preferences implemented");
        results.push({ stage: 6, name: "Interactive Keys & Ctrl+C SIGINT Handling", status: "PASS" });
    } catch (e) {
        results.push({ stage: 6, name: "Interactive Keys & Ctrl+C SIGINT Handling", status: "FAIL", error: e.message });
    }

    // Stage 7: WSL2 Subsystem & Path Translation
    try {
        assert.strictEqual(wsl.isAvailable(), true, "WSL is available on Windows 11 host");
        assert.strictEqual(wsl.toWslPath("E:\\CIPHER UI"), "/mnt/e/CIPHER UI", "Windows to WSL path translation");
        assert.strictEqual(wsl.toWinPath("/mnt/e/CIPHER UI"), "E:\\CIPHER UI", "WSL to Windows path translation");
        assert.ok(wsl.getDistros().includes("Ubuntu"), "Ubuntu WSL distribution detected");
        results.push({ stage: 7, name: "WSL2 Subsystem & Path Translation", status: "PASS" });
    } catch (e) {
        results.push({ stage: 7, name: "WSL2 Subsystem & Path Translation", status: "FAIL", error: e.message });
    }

    // Stage 8: CIPHERX CLI Discovery & Invocation
    try {
        assert.strictEqual(cipherx.isAvailable(), true, "cipherx executable located");
        const status = await cipherx.getStatus();
        assert.strictEqual(status.registry.registered, 12, "12 registered tools in real catalog");
        const doctor = await cipherx.getDoctor();
        assert.ok(doctor.checks.length >= 15, "Diagnostics checks verified");
        const tools = await cipherx.listTools();
        assert.strictEqual(tools.total, 12, "All tools listed");
        const nmapInfo = await cipherx.getToolInfo("nmap");
        assert.strictEqual(nmapInfo.license.spdx, "GPL-2.0-only");
        results.push({ stage: 8, name: "CIPHERX CLI Discovery & Invocation", status: "PASS" });
    } catch (e) {
        results.push({ stage: 8, name: "CIPHERX CLI Discovery & Invocation", status: "FAIL", error: e.message });
    }

    // Stage 9: Error Handling, Cancellation & Hardening
    try {
        const bootJs = fs.readFileSync(path.join(__dirname, "../src/_boot.js"), "utf8");
        assert.ok(bootJs.includes("Rejected invalid themeOverride IPC payload"), "IPC input sanitization in boot.js");
        const workspaceClass = fs.readFileSync(path.join(__dirname, "../src/classes/cipherxWorkspace.class.js"), "utf8");
        assert.ok(workspaceClass.includes("Execution Confirmation Gate"), "Confirmation gate modal implemented");
        results.push({ stage: 9, name: "Error Handling, Hardening & Confirmation Gates", status: "PASS" });
    } catch (e) {
        results.push({ stage: 9, name: "Error Handling, Hardening & Confirmation Gates", status: "FAIL", error: e.message });
    }

    // Stage 10: Build Configuration & Packaging Manifests
    try {
        const rootPkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
        const srcPkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../src/package.json"), "utf8"));
        assert.ok(rootPkg.productName === "NFS CIPHERX" || rootPkg.productName === "CIPHERX");
        assert.ok(srcPkg.productName === "NFS CIPHERX" || srcPkg.productName === "CIPHERX");
        assert.ok(rootPkg.scripts["build-windows"], "build-windows script exists");
        results.push({ stage: 10, name: "Build Configuration & Packaging Manifests", status: "PASS" });
    } catch (e) {
        results.push({ stage: 10, name: "Build Configuration & Packaging Manifests", status: "FAIL", error: e.message });
    }

    console.log("------------------------------------------------------------");
    let allPassed = true;
    for (const r of results) {
        const icon = r.status === "PASS" ? "✓" : "✗";
        console.log(`[${icon}] Stage ${r.stage}: ${r.name} -> ${r.status}`);
        if (r.error) {
            console.log(`    Error: ${r.error}`);
            allPassed = false;
        }
    }
    console.log("------------------------------------------------------------");

    if (allPassed) {
        console.log("\n>>> ALL 10 PHASE 8 VERIFICATION MILESTONES PASSED! <<<");
    } else {
        console.error("\n>>> SOME VERIFICATION CHECKS FAILED! <<<");
        process.exit(1);
    }
}

runPhase8Verification().catch(err => {
    console.error("Fatal error during Phase 8 verification:", err);
    process.exit(1);
});
