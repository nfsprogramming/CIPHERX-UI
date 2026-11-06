const assert = require("assert");
const wsl = require("../src/wsl.js");

console.log("--- RUNNING PHASE 3 WSL INTEGRATION TESTS ---");

// Test 1: WSL Availability
const isAvailable = wsl.isAvailable();
console.log(`WSL available on host: ${isAvailable}`);
if (process.platform === "win32") {
    assert.strictEqual(typeof isAvailable, "boolean", "isAvailable must return boolean");
}

// Test 2: WSL Distro Auto-detection
const distros = wsl.getDistros();
console.log(`Detected WSL distros:`, distros);
assert(Array.isArray(distros), "getDistros must return an array");
if (isAvailable && distros.length > 0) {
    assert(distros.includes("Ubuntu"), "Must detect Ubuntu distribution");
    const defDistro = wsl.getDefaultDistro();
    assert.strictEqual(defDistro, "Ubuntu", "Default distro should be Ubuntu");
    console.log(`✓ Default WSL distro: ${defDistro}`);
}

// Test 3: Windows to WSL Path Translation
assert.strictEqual(wsl.toWslPath("E:\\CIPHER UI"), "/mnt/e/CIPHER UI", "Translate drive E to /mnt/e");
assert.strictEqual(wsl.toWslPath("C:\\Users\\test"), "/mnt/c/Users/test", "Translate drive C to /mnt/c");
assert.strictEqual(wsl.toWslPath("c:/Users/test/dir"), "/mnt/c/Users/test/dir", "Translate forward slash Windows paths");
assert.strictEqual(wsl.toWslPath("D:\\"), "/mnt/d", "Translate root drive D:\\");
assert.strictEqual(wsl.toWslPath("/already/wsl"), "/already/wsl", "Preserve existing linux paths");
console.log("✓ Windows -> WSL path mapping passed");

// Test 4: WSL to Windows Path Translation
assert.strictEqual(wsl.toWinPath("/mnt/e/CIPHER UI"), "E:\\CIPHER UI", "Translate /mnt/e to E:\\");
assert.strictEqual(wsl.toWinPath("/mnt/c/Users"), "C:\\Users", "Translate /mnt/c to C:\\");
assert.strictEqual(wsl.toWinPath("/home/user", "Ubuntu"), "\\\\wsl.localhost\\Ubuntu\\home\\user", "Translate native Linux root path to wsl.localhost share");
console.log("✓ WSL -> Windows path mapping passed");

// Test 5: isWslTarget detection
assert.strictEqual(wsl.isWslTarget({ useWsl: true }), true, "Explicit useWsl: true");
assert.strictEqual(wsl.isWslTarget({ shell: "wsl.exe" }), true, "shell is wsl.exe");
assert.strictEqual(wsl.isWslTarget({ shell: "C:\\Windows\\System32\\wsl.exe" }), true, "full path to wsl.exe");
assert.strictEqual(wsl.isWslTarget({ shell: "powershell.exe" }), false, "powershell is not wsl");
assert.strictEqual(wsl.isWslTarget({ shell: "cmd.exe" }), false, "cmd is not wsl");
console.log("✓ WSL shell target detection passed");

console.log("ALL PHASE 3 WSL INTEGRATION TESTS PASSED!");
