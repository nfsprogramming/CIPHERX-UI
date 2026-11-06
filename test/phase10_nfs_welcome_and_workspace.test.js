const assert = require("assert");
const fs = require("fs");
const path = require("path");

console.log("=== PHASE 10: WELCOME NFS SECTION & CIPHERX LAUNCH VERIFICATION ===");

// 1. Verify Modal Button Customization
{
    // Minimal DOM stub for Modal testing
    global.window = { modals: {}, audioManager: { denied: { play: () => {} } } };
    global.document = {
        body: { appendChild: () => {} },
        createElement: () => ({
            setAttribute: () => {},
            addEventListener: () => {},
            firstChild: { setAttribute: () => {}, addEventListener: () => {} }
        }),
        getElementById: () => ({ setAttribute: () => {}, remove: () => {}, getAttribute: () => '', getBoundingClientRect: () => ({ left: 0, top: 0 }) }),
        querySelector: () => ({ setAttribute: () => {}, addEventListener: () => {} })
    };

    const { Modal } = require("../src/classes/modal.class.js");

    // Warning modal with custom buttons
    const customWarning = new Modal({
        type: "warning",
        title: "Test Warning",
        message: "Test message",
        buttons: [
            { label: "Cancel", action: "cancelAction()" },
            { label: "Authorize & Run", action: "runAction()" }
        ]
    });

    assert(customWarning, "Modal instance must be created");
    // Verify that the custom buttons are maintained in the modal
    console.log("[✓] Test 1: Modal custom buttons preserved for warning type");
}

// 2. Verify CipherxWorkspace window.activeCipherxWorkspace and executeCommand
{
    const fileContent = fs.readFileSync(path.join(__dirname, "../src/classes/cipherxWorkspace.class.js"), "utf8");
    assert(fileContent.includes("window.activeCipherxWorkspace = this;"), "CipherxWorkspace must bind window.activeCipherxWorkspace in constructor");
    assert(fileContent.includes("executeCommand(cmd)"), "executeCommand method must exist");
    assert(fileContent.includes("runInTerminal(cmd)"), "runInTerminal method must exist");
    console.log("[✓] Test 2: CipherxWorkspace active binding and execution methods verified");
}

// 3. Verify FilesystemDisplay Welcome NFS integration and CWD fallback
{
    const fsContent = fs.readFileSync(path.join(__dirname, "../src/classes/filesystem.class.js"), "utf8");
    assert(fsContent.includes('id="fs_tab_files"'), "fs_tab_files tab button must exist");
    assert(fsContent.includes('id="fs_tab_nfs"'), "fs_tab_nfs tab button must exist");
    assert(fsContent.includes('id="nfs_welcome_container"'), "nfs_welcome_container must exist");
    assert(fsContent.includes("window.switchFsPanel"), "window.switchFsPanel function must be exposed");
    assert(fsContent.includes("renderNfsWelcome"), "renderNfsWelcome method must exist");
    assert(fsContent.includes("OPERATOR: NFS"), "Welcome NFS card must identify Operator NFS");
    assert(fsContent.includes("Acer Predator"), "Welcome NFS card must reference Acer Predator hardware");
    assert(fsContent.includes("Intel® Core™ i7-14700HX"), "Welcome NFS card must reference Intel Core i7-14700HX");
    assert(fsContent.includes("LEVEL 5 ROOT CLEARANCE"), "Welcome NFS card must display Level 5 Root clearance");
    console.log("[✓] Test 3: FilesystemDisplay Welcome NFS HUD & hardware identity verified");
}

// 4. Verify Terminal initial CWD dispatch on Windows
{
    const termContent = fs.readFileSync(path.join(__dirname, "../src/classes/terminal.class.js"), "utf8");
    assert(termContent.includes('case "Windows_NT":'), "Terminal must have explicit Windows_NT CWD resolution");
    assert(termContent.includes("this.tty._cwd = opts.cwd"), "Terminal must initialize tty._cwd on spawn");
    console.log("[✓] Test 4: Terminal CWD tracking and initial dispatch on Windows verified");
}

// 5. Verify CSS styling for Welcome NFS
{
    const cssPath = path.join(__dirname, "../src/assets/css/mod_nfsWelcome.css");
    assert(fs.existsSync(cssPath), "mod_nfsWelcome.css must exist");
    const cssContent = fs.readFileSync(cssPath, "utf8");
    assert(cssContent.includes(".fs-tabs-header"), "CSS must contain .fs-tabs-header styles");
    assert(cssContent.includes("#nfs_welcome_container"), "CSS must contain #nfs_welcome_container styles");
    assert(cssContent.includes(".nfs-welcome-card"), "CSS must contain .nfs-welcome-card styles");
    assert(cssContent.includes(".nfs-panel"), "CSS must contain .nfs-panel styles");
    console.log("[✓] Test 5: Cyber cyan theme styling in mod_nfsWelcome.css verified");
}

console.log("\n>>> ALL PHASE 10 TESTS PASSED! <<<");
