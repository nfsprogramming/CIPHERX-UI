/**
 * Phase 4 Test Suite: CIPHERX CLI Integration
 * 
 * Verifies real interaction between the CIPHERX process adapter
 * and the actual `cipherx.exe` binary.
 */

const assert = require("assert");
const path = require("path");
const { CipherxAdapter, cipherx } = require("../src/cipherx.js");

async function runTests() {
    console.log("=== PHASE 4: CIPHERX CLI INTEGRATION TEST ===");

    // Test 1: Executable detection
    const exePath = cipherx.findExecutable();
    console.log(`[+] Executable located: ${exePath}`);
    assert.ok(exePath, "cipherx executable should be discovered");
    assert.strictEqual(cipherx.isAvailable(), true, "cipherx.isAvailable() should return true");

    // Test 2: Version retrieval
    const version = await cipherx.getVersion();
    console.log(`[+] CIPHERX Version: ${version.version} (${version.platform} / ${version.architecture})`);
    assert.ok(version, "Version data should not be null");
    assert.strictEqual(version.version, "0.1.0");
    assert.strictEqual(version.architecture, "x86_64");
    assert.strictEqual(version.platform, "windows");
    assert.strictEqual(version.environment, "non-termux");

    // Test 3: Status check
    const status = await cipherx.getStatus();
    console.log(`[+] CIPHERX Status: system=${status.system}, registered tools=${status.registry.registered}`);
    assert.strictEqual(status.system, "healthy");
    assert.strictEqual(status.registry.registered, 12);
    assert.strictEqual(status.config, "ready");

    // Test 4: Doctor diagnostics
    const doctor = await cipherx.getDoctor();
    console.log(`[+] CIPHERX Doctor: ${doctor.summary.pass} PASS, ${doctor.summary.warn} WARN, ${doctor.summary.fail} FAIL`);
    assert.ok(doctor.checks && Array.isArray(doctor.checks), "Doctor should return an array of checks");
    assert.ok(doctor.checks.length > 10, "Doctor should run all diagnostics");
    const execCheck = doctor.checks.find(c => c.id === "executable");
    assert.ok(execCheck, "Executable check should exist");
    assert.strictEqual(execCheck.status, "PASS");

    // Test 5: List tools
    const toolCatalog = await cipherx.listTools();
    console.log(`[+] CIPHERX Tools: total=${toolCatalog.total}, tools=${toolCatalog.tools.length}`);
    assert.strictEqual(toolCatalog.total, 12);
    assert.strictEqual(toolCatalog.tools.length, 12);

    const nmapSummary = toolCatalog.tools.find(t => t.id === "nmap");
    assert.ok(nmapSummary, "Nmap should be in the tool catalog");
    assert.strictEqual(nmapSummary.name, "Nmap");
    assert.strictEqual(nmapSummary.category, "network");

    // Test 6: Search tools
    const searchRes = await cipherx.searchTools("scanner");
    console.log(`[+] CIPHERX Search for 'scanner': ${searchRes.results.length} matches`);
    assert.ok(searchRes.results.length >= 1, "Should find scanner tools");
    const foundNmap = searchRes.results.some(r => r.id === "nmap");
    assert.ok(foundNmap, "Search for 'scanner' should find Nmap");

    // Test 7: Tool detailed metadata
    const nmapInfo = await cipherx.getToolInfo("nmap");
    console.log(`[+] CIPHERX Tool Info (Nmap): License=${nmapInfo.license.spdx}, Upstream=${nmapInfo.provenance.upstream_project}`);
    assert.strictEqual(nmapInfo.id, "nmap");
    assert.strictEqual(nmapInfo.license.spdx, "GPL-2.0-only");
    assert.strictEqual(nmapInfo.provenance.upstream_project, "Nmap");
    assert.strictEqual(nmapInfo.requirements.root, "conditional");

    // Test 8: Compatibility engine
    const compat = await cipherx.getCompatibility("all");
    console.log(`[+] CIPHERX Compatibility Sweep: ${compat.tools.length} tools evaluated`);
    assert.strictEqual(compat.tools.length, 12);
    const nmapCompat = compat.tools.find(t => t.tool_id === "nmap");
    assert.ok(nmapCompat, "Nmap compatibility evaluation should exist");
    assert.strictEqual(nmapCompat.status, "READY");

    // Test 9: Dry-run installation plan
    const installPlan = await cipherx.getInstallationPlan("nmap");
    console.log(`[+] CIPHERX Dry-Run Plan: Status=${installPlan.status}, Actions=${installPlan.plan.actions.length}`);
    assert.strictEqual(installPlan.status, "dry-run");
    assert.strictEqual(installPlan.plan.tool_id, "nmap");
    assert.ok(installPlan.plan.actions.includes("Verify license"));

    // Test 10: Terminal command formatting
    const termCmd = cipherx.buildTerminalCommand("run", "nmap", "--help");
    assert.strictEqual(termCmd, "cipherx run nmap --help");

    console.log("=== ALL PHASE 4 CIPHERX CLI TESTS PASSED! ===");
}

runTests().catch(err => {
    console.error("[-] Test failed:", err);
    process.exit(1);
});
