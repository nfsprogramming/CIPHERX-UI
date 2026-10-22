const assert = require("assert");
const nativeSysInfo = require("../src/nativeSysInfo");

async function testNativeSysInfo() {
    console.log("=== PHASE 9: NATIVE SYSTEM INFORMATION & WIDGET VERIFICATION ===");

    // 1. CPU
    const cpu = await nativeSysInfo.cpu();
    assert(cpu && cpu.cores > 0, "CPU must have positive core count");
    assert(typeof cpu.manufacturer === "string", "CPU manufacturer must be string");
    assert(typeof cpu.brand === "string", "CPU brand must be string");
    assert(typeof cpu.speed === "string", "CPU speed must be string");
    console.log(`[+] CPU Verified: ${cpu.cores} cores, brand: ${cpu.brand}, speed: ${cpu.speed} GHz`);

    // 2. Load
    const load1 = await nativeSysInfo.currentLoad();
    assert(load1 && Array.isArray(load1.cpus) && load1.cpus.length === cpu.cores, "CurrentLoad cpus count must match core count");
    console.log(`[+] CurrentLoad Verified: ${load1.cpus.length} cores tracked, currentLoad: ${load1.currentLoad}%`);

    // 3. Memory
    const mem = await nativeSysInfo.mem();
    assert(mem && mem.total > 0 && mem.free >= 0, "Memory must have positive total and non-negative free");
    assert.strictEqual(mem.free + mem.used, mem.total, "free + used must equal total in nativeSysInfo");
    console.log(`[+] Memory Verified: Total ${Math.round(mem.total / 1073741824)} GB, Used ${Math.round(mem.used / 1073741824)} GB`);

    // 4. System & Chassis
    const sys = await nativeSysInfo.system();
    assert(sys && typeof sys.manufacturer === "string" && typeof sys.model === "string", "System manufacturer and model must be string");
    const chassis = await nativeSysInfo.chassis();
    assert(chassis && typeof chassis.type === "string", "Chassis type must be string");
    console.log(`[+] Hardware Verified: ${sys.manufacturer} ${sys.model} (${chassis.type})`);

    // 5. Network Interfaces & Stats
    const ifaces = await nativeSysInfo.networkInterfaces();
    assert(Array.isArray(ifaces) && ifaces.length > 0, "Network interfaces must return non-empty array");
    const primary = ifaces[0];
    assert(primary && primary.ip4 && primary.operstate, "Primary interface must have ip4 and operstate");
    const stats = await nativeSysInfo.networkStats(primary.iface);
    assert(Array.isArray(stats) && stats.length > 0 && stats[0].rx_bytes > 0, "Network stats must return rx_bytes");
    console.log(`[+] Network Verified: Interface ${primary.iface} (${primary.ip4}), RX: ${stats[0].rx_bytes} bytes`);

    // 6. Network Connections
    const conns = await nativeSysInfo.networkConnections();
    assert(Array.isArray(conns), "networkConnections must return array");
    console.log(`[+] TCP Connections Verified: ${conns.length} active sockets`);

    // 7. Battery
    const bat = await nativeSysInfo.battery();
    assert(bat && typeof bat.percent === "number", "Battery must return numeric percent");
    console.log(`[+] Battery Verified: ${bat.percent}% (acConnected: ${bat.acConnected})`);

    // 8. Disk Storage
    const disks = await nativeSysInfo.fsSize();
    assert(Array.isArray(disks) && disks.length > 0, "fsSize must return at least one disk");
    const blocks = await nativeSysInfo.blockDevices();
    assert(Array.isArray(blocks) && blocks.length > 0, "blockDevices must return devices");
    console.log(`[+] Storage Verified: ${disks.length} drives detected (${disks.map(d => d.fs).join(", ")})`);

    console.log("=== ALL PHASE 9 NATIVE SYSTEM INFORMATION TESTS PASSED! ===");
}

testNativeSysInfo().catch(err => {
    console.error("[-] Test Failed:", err);
    process.exit(1);
});
