/**
 * Phase 5 Test Suite: CIPHERX Workspace Panel
 * 
 * Verifies the CIPHERX Workspace logic, tool catalog resolution,
 * category filtering, search, compatibility integration, and execution gate.
 */

const assert = require("assert");
const { cipherx } = require("../src/cipherx.js");

async function runTests() {
    console.log("=== PHASE 5: CIPHERX WORKSPACE TEST ===");

    // 1. Verify required backend data feeds
    const status = await cipherx.getStatus();
    assert.ok(status, "Status data must be available");
    assert.strictEqual(status.registry.registered, 12);

    const catalog = await cipherx.listTools();
    assert.strictEqual(catalog.tools.length, 12, "Must list all 12 registered tools");

    const compat = await cipherx.getCompatibility("all");
    assert.strictEqual(compat.tools.length, 12, "Must evaluate compatibility for all 12 tools");

    const doctor = await cipherx.getDoctor();
    assert.ok(doctor.checks.length > 0, "Must have diagnostic checks");

    // 2. Test Category Filtering Logic
    const categories = ["network", "defensive", "web", "reverse", "forensics", "android", "auditing"];
    for (const cat of categories) {
        const matching = catalog.tools.filter(t => t.category.toLowerCase() === cat.toLowerCase());
        assert.ok(matching.length > 0, `Category ${cat} should contain tools`);
        console.log(`[+] Category '${cat}': ${matching.length} tool(s) (${matching.map(m => m.name).join(", ")})`);
    }

    // 3. Test Search Logic
    const query = "vulnerability";
    const searchMatches = catalog.tools.filter(t => 
        t.name.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query)
    );
    assert.ok(searchMatches.length >= 2, "Search for 'vulnerability' should match Nuclei and Trivy");
    console.log(`[+] Search for '${query}': matched ${searchMatches.map(m => m.name).join(", ")}`);

    // 4. Test Compatibility Mapping
    const compatMap = {};
    compat.tools.forEach(c => {
        compatMap[c.tool_id] = c;
    });

    assert.ok(compatMap["nmap"], "Nmap compatibility must exist");
    assert.strictEqual(compatMap["nmap"].status, "READY");

    assert.ok(compatMap["exiftool"], "Exiftool compatibility must exist");
    assert.strictEqual(compatMap["exiftool"].status, "LIMITED");
    assert.ok(compatMap["exiftool"].missing_dependencies.includes("perl"), "Exiftool missing perl");

    assert.ok(compatMap["binwalk"], "Binwalk compatibility must exist");
    assert.strictEqual(compatMap["binwalk"].status, "UNSUPPORTED");

    // 5. Test Non-Root Execution Gate Guarantee
    const nmapInfo = await cipherx.getToolInfo("nmap");
    assert.strictEqual(nmapInfo.requirements.root, "conditional", "Nmap root model is conditional");

    const nucleiInfo = await cipherx.getToolInfo("nuclei");
    assert.strictEqual(nucleiInfo.requirements.root, false, "Nuclei requires no root");

    // 6. Test Dry-Run Safety Contract
    const plan = await cipherx.getInstallationPlan("nuclei");
    assert.strictEqual(plan.status, "dry-run", "Must be dry-run status");
    assert.strictEqual(plan.verified, false, "Must not claim installed");
    assert.ok(plan.plan.actions.includes("Check compatibility"));

    // 7. Verify Terminal Command String Generation
    const expectedLaunch = cipherx.buildTerminalCommand("run", "nuclei", "--help");
    assert.strictEqual(expectedLaunch, "cipherx run nuclei --help");

    console.log("=== ALL PHASE 5 CIPHERX WORKSPACE TESTS PASSED! ===");
}

runTests().catch(err => {
    console.error("[-] Test failed:", err);
    process.exit(1);
});
