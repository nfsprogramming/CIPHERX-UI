# CIPHERX UI — Configuration Reference

Settings are stored as JSON in the user data directory:
- **Windows:** `%APPDATA%\eDEX-UI\settings.json` (or `%APPDATA%\CIPHERX\settings.json`)
- **Linux:** `~/.config/eDEX-UI/settings.json`
- **macOS:** `~/Library/Application Support/eDEX-UI/settings.json`

---

## 1. `settings.json` Parameters

| Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `shell` | string | `"powershell.exe"` | Path or command of the shell binary to launch (`powershell.exe`, `cmd.exe`, `wsl.exe`, `bash`). |
| `shellArgs` | string | `""` | Arguments passed to the shell (e.g. `"-d Ubuntu"`). |
| `useWsl` | boolean | `false` | When `true`, spawns WSL2 as the terminal backend automatically. |
| `wslDistro` | string | `"Ubuntu"` | Target WSL2 distribution to spawn (auto-detected from `wsl.exe -l -q`). |
| `cwd` | string | `%USERPROFILE%` | Initial working directory on startup. |
| `keyboard` | string | `"en-US"` | On-screen virtual keyboard layout filename (from `assets/kb_layouts/`). |
| `theme` | string | `"cipherx"` | UI color theme (from `assets/themes/`). Custom CIPHERX cyan theme. |
| `termFontSize` | number | `15` | Terminal font size in pixels (clamped between 8 and 36). |
| `audio` | boolean | `true` | Enable or disable all UI audio sound effects. |
| `audioVolume` | number | `1.0` | Global sound volume (0.0 to 1.0). |
| `disableFeedbackAudio` | boolean | `false` | Disable repetitive keypress feedback sounds while keeping system alerts. |
| `clockHours` | number | `24` | Clock format: `12` or `24` hours. |
| `pingAddr` | string | `"1.1.1.1"` | IP address used for network latency monitoring. |
| `port` | number | `3000` | Base local TCP port for the loopback WebSocket terminal server. |
| `nointro` | boolean | `false` | Skip startup boot log and logo glitch animation. |
| `nocursor` | boolean | `false` | Hide OS mouse cursor for touch/kiosk display setups. |
| `forceFullscreen` | boolean | `true` | Launch in borderless fullscreen mode. |
| `allowWindowed` | boolean | `false` | Allow pressing `F11` to toggle windowed/fullscreen mode. |
| `keepGeometry` | boolean | `true` | Maintain 16:9 aspect ratio in windowed mode. |
| `reducedMotion` | boolean | `false` | Suppresses glitch/radar animations and sets instant CSS transitions for visual comfort. |
| `cipherxPath` | string | `""` | Custom path to the `cipherx.exe` binary. If empty, auto-discovers from Cargo bin or PATH. |
| `termStartupBanner` | boolean | `true` | Display the CIPHERX identity startup banner on terminal initialization. |
| `clipboardShortcutMode` | string | `"modern"` | `"modern"`: Ctrl+C copies selection (SIGINT if no selection); `"legacy"`: Ctrl+Shift+C copies. |
| `excludeThreadsFromToplist` | boolean | `true` | Show only parent processes in the CPU process list. |
| `hideDotfiles` | boolean | `false` | Hide files starting with a dot in the filesystem browser. |
| `fsListView` | boolean | `false` | Show filesystem browser as detailed list instead of icon grid. |

---

## 2. Keyboard Shortcuts (`shortcuts.json`)

Shortcuts are stored in `%APPDATA%\eDEX-UI\shortcuts.json`:

| Trigger | Action | Description |
| :--- | :--- | :--- |
| `Ctrl+C` | Terminal Copy / SIGINT | Copies selection if text is highlighted; sends `SIGINT` (`\x03`) if no selection. |
| `Ctrl+V` | Terminal Paste | Pastes sanitized multiline clipboard content into active terminal. |
| `Ctrl+Shift+C` | `COPY` | Explicit copy selection to clipboard. |
| `Ctrl+Shift+V` | `PASTE` | Explicit paste clipboard into active terminal. |
| `Ctrl+Shift+A` | `SELECT_ALL` | Select all text buffer in active terminal. |
| `Ctrl+Shift+X` | `CIPHERX_WORKBENCH` | Open the interactive CIPHERX Cybersecurity Workspace. |
| `Ctrl+Tab` | `NEXT_TAB` | Cycle to next terminal tab (1 to 5). |
| `Ctrl+Shift+Tab` | `PREVIOUS_TAB` | Cycle to previous terminal tab. |
| `Ctrl+Shift+S` | `SETTINGS` | Open the graphical Settings Editor. |
| `Ctrl+Shift+K` | `SHORTCUTS` | Display the keyboard shortcuts reference dialog. |
| `Ctrl+Shift+F` | `FUZZY_SEARCH` | Open the interactive Fuzzy cwd file search popup. |
| `Ctrl+Shift+L` | `FS_LIST_VIEW` | Toggle filesystem browser between grid and list mode. |
| `Ctrl+Shift+H` | `FS_DOTFILES` | Toggle hidden dotfiles display in filesystem browser. |
| `Ctrl+Shift+P` | `KB_PASSMODE` | Toggle on-screen keyboard Password Mode (suppress visual echo). |
| `F11` | Windowed Mode | Toggle fullscreen/windowed mode (when `allowWindowed: true`). |
