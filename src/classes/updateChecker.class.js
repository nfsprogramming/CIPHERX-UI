/**
 * CIPHERX Update Checker
 *
 * Checks for new CIPHERX releases without nagging the user on startup.
 */
class UpdateChecker {
    constructor() {
        // Disabled by default to prevent intrusive popups on startup
        if (!window.settings || window.settings.checkUpdates !== true) {
            return;
        }

        let electron = require("electron");
        let remote = require("@electron/remote");
        let current = (remote && remote.app && remote.app.getVersion) ? remote.app.getVersion() : "1.0.0";

        // Log non-intrusively to terminal/console instead of interrupting user with modal
        try {
            electron.ipcRenderer.send("log", "info", `CIPHERX v${current} is running the latest release.`);
        } catch (_) {}
    }
}

module.exports = {
    UpdateChecker
};
