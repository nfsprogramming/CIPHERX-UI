# NFS CIPHERX — Cybersecurity Workbench & Sci-Fi Terminal

<p align="center">
  <br>
  <img alt="CIPHERX Logo" src="media/logo.png" width="480">
  <br><br>
</p>

**NFS CIPHERX** is an open-source, sci-fi desktop terminal interface and cybersecurity workbench. Built on Electron and xterm.js, CIPHERX combines multi-tab terminal emulation, native Windows & WSL2 subsystem integration, real-time hardware and network telemetry, and an integrated security tooling workspace.

> **Author:** [NFS Programming](https://github.com/nfsprogramming)  
> **License:** [GNU General Public License v3.0](LICENSE)  
> **Repository:** [https://github.com/nfsprogramming/CIPHERX-UI](https://github.com/nfsprogramming/CIPHERX-UI)

---

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Building & Packaging](#building--packaging)
- [Testing & Quality Verification](#testing--quality-verification)
- [Project Structure](#project-structure)
- [Configuration & Keybindings](#configuration--keybindings)
- [Releases & Downloads](#releases--downloads)
- [Limitations & Notes](#limitations--notes)
- [Contributing & Security](#contributing--security)
- [License & Attribution](#license--attribution)

---

## Features

### 🖥️ Advanced Terminal Emulation
- **Multi-Tab Workspace:** Open, switch, and manage independent terminal sessions concurrently.
- **xterm.js & PTY Integration:** Powered by xterm.js with WebGL acceleration and `node-pty` for pseudo-terminal emulation.
- **Full Shell Compatibility:** Supports PowerShell, CMD, Bash, Zsh, and interactive curses/TUI applications (e.g. `htop`, `vim`, `nano`).
- **Sanitized Multiline Input & Clipboard:** Configurable clipboard modes (`Ctrl+Shift+C`/`V` or modern `Ctrl+C`/`V`), multiline newline-to-carriage-return normalization, and right-click context menu.

### 🐧 Windows & WSL2 Subsystem Integration
- **Automatic Environment Detection:** Discovers available WSL distributions (Ubuntu, Debian, Kali, docker-desktop).
- **Distro Selection & Launching:** Switch terminal execution between host Windows shells and WSL Linux distributions.
- **Bidirectional Path Translation:** Automatically converts file paths between Windows (`C:\path\...`) and WSL (`/mnt/c/path/...`).

### 🛡️ Dedicated Cybersecurity Workspace
- **Integrated Tooling HUD:** Unified visual adapter connecting directly to the CIPHERX CLI engine.
- **12+ Tool Categories:** Preconfigured wrappers for network scanning (`nmap`), web auditing (`ffuf`, `nuclei`, `sqlmap`, `nikto`, `gobuster`), defensive security (`trivy`, `yara`), reverse engineering (`gdb`, `radare2`), forensics (`binwalk`, `exiftool`), and Android auditing (`apktool`, `jadx`).
- **Hardened Execution:** Isolated parameter execution preventing shell injection, automatic sensitive token/credential masking from output logs, and dry-run capability.

### 📊 Real-Time Hardware & Network Telemetry
- **Hardware Telemetry:** Multi-core CPU load charts, clock speeds, CPU temperature, RAM usage, swap monitoring, battery status, and disk partitions.
- **Network & Connections:** Interface transfer graphs, bandwidth utilization, and active TCP socket connections.
- **3D Geospatial IP Globe:** Interactive WebGL rotating globe rendering real-time GeoIP positions of active outbound and inbound network connections.
- **Animated Threat Matrix & Firewall HUD:** Canvas-rendered visual traffic and firewall inspection monitor.

### 🎨 Customization, Accessibility & Audio
- **15+ Sci-Fi Themes:** Includes the default `cipherx` cyber-cyan theme, `blade`, `matrix`, `cyborg`, `apollo`, `interstellar`, `nord`, `tron`, and color-blind / reduced-motion variants.
- **Virtual Touch Keyboard:** On-screen touch-friendly keyboard supporting 18 international layouts (QWERTY, AZERTY, QWERTZ, Dvorak, Colemak, Workman, Norman, Bepo).
- **Password Mode (`Ctrl+Shift+P`):** Suppresses on-screen key visual echo for secure password entry during screen-sharing or recordings.
- **Tactical Audio FX:** Multi-channel sci-fi sound effects (keypresses, scan sweeps, alarm alerts, access confirmation) with master mute options.

### 🛰️ Service Bootloader & Gods Eye View
- **Microservice Manager:** Background service orchestrator managing auxiliary tooling runtimes.
- **GODS EYE Integration:** Native launch support for tactical 3D geospatial surveillance, live air traffic (OpenSky), maritime AIS vessel tracking, and traffic camera feeds.

---

## Screenshots

<p align="center">
  <img src="media/screenshot_default.png" alt="CIPHERX Default Cyan Theme" width="800">
  <br>
  <em>CIPHERX Cyber-Cyan Theme with On-Screen Keyboard, Telemetry HUD, and Multi-Tab Terminal</em>
</p>

<p align="center">
  <img src="media/screenshot_blade.png" alt="CIPHERX Blade Theme" width="800">
  <br>
  <em>CIPHERX "Blade" Theme with File Browser, Network Connections, and Terminal</em>
</p>

<p align="center">
  <img src="media/screenshot_horizon.png" alt="CIPHERX Horizon Theme" width="800">
  <br>
  <em>CIPHERX "Horizon" Theme highlighting hardware telemetry and process inspector</em>
</p>

<p align="center">
  <img src="media/screenshot_disrupted.png" alt="CIPHERX Disrupted Theme" width="800">
  <br>
  <em>CIPHERX "Disrupted" High-Contrast Tactical Theme</em>
</p>

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Runtime & Windowing** | [Electron](https://www.electronjs.org/) (v12.1.0), Node.js |
| **Terminal Core** | [xterm.js](https://xtermjs.org/) (v4.14.1), [node-pty](https://github.com/microsoft/node-pty) (v0.10.1) |
| **System Diagnostics** | [systeminformation](https://systeminformation.io/), Native Fallback Module (`src/nativeSysInfo.js`) |
| **Visualizations** | [SmoothieCharts](https://github.com/joewalnes/smoothie), [Encom Globe](https://github.com/arscan/encom-globe), HTML5 Canvas |
| **Audio Engine** | [Howler.js](https://howlerjs.com/) (Web Audio API) |
| **Security CLI Adapter** | Custom CIPHERX IPC Engine, WSL2 Integration Layer |
| **Installer & Packaging**| [electron-builder](https://www.electron.build/) (NSIS Windows Installer, Linux AppImage, macOS DMG) |

---

## Prerequisites

- **Node.js:** v16 or later (tested on Node v16 through v26)
- **npm:** v7 or later
- **Operating System:**
  - **Windows:** Windows 10 or 11 (64-bit). WSL2 is recommended for Linux cybersecurity tools.
  - **Linux:** Ubuntu, Debian, Fedora, Arch, or other desktop distributions.
  - **macOS:** macOS 10.13 or newer.

---

## Quick Start

### 1. Clone the Repository
```powershell
git clone https://github.com/nfsprogramming/CIPHERX-UI.git
cd CIPHERX-UI
```

### 2. Install Dependencies
```powershell
# Install root build dependencies
npm install

# Install runtime dependencies inside src/
cd src
npm install
cd ..
```

> **Windows Native Modules Tip:** If running from source without pre-compiled binaries, ensure Python and C++ build tools are installed (`npm install -g --production windows-build-tools` or Visual Studio C++ Build Tools).

### 3. Launch Application
```powershell
# Standard launch with audio boot sequence
npm start

# Fast launch (skips intro animation)
npm run start:fast
```

---

## Building & Packaging

Production executables and installers are generated via `electron-builder`:

### Windows (NSIS Installer)
```powershell
npm run build-windows
```
*Output artifact:* `dist/CIPHERX-Windows-x64.exe` (Standalone multi-page NSIS installer).

### Linux (AppImage)
```bash
npm run build-linux
```
*Output artifact:* `dist/CIPHERX-Linux-x64.AppImage` (x64, ia32, armv7l, arm64).

### macOS (DMG)
```bash
npm run build-darwin
```
*Output artifact:* `dist/CIPHERX-macOS-x64.dmg`.

---

## Testing & Quality Verification

CIPHERX includes a multi-phase test suite validating terminal logic, WSL translation, IPC security, native system metrics, and end-to-end integration:

```powershell
# Run primary Phase 8 E2E verification suite
npm test

# Run the complete test suite across all subsystems (Phases 2 through 11)
npm run test-all
```

### Verification Matrix
- **Phase 2:** PTY newline sanitization and keyboard shortcut handling.
- **Phase 3:** WSL availability, distro detection, and bidirectional path translation.
- **Phase 4:** CIPHERX CLI discovery, doctor status, and compatibility sweeps.
- **Phase 5:** Cybersecurity workspace category mapping and tool registry.
- **Phase 6 & 7:** IPC sanitization, secret isolation, and settings boundary validation.
- **Phase 8:** 10-stage end-to-end architectural and packaging verification.
- **Phase 9:** Native system metrics fallback (CPU, memory, storage, battery, network).
- **Phase 10:** Welcome HUD, modal controls, and cyber-cyan styling.
- **Phase 11:** Terminal cleanliness, WMIC resilience, and TTY process resolution.

---

## Project Structure

```
CIPHERX-UI/
├── .github/
│   ├── ISSUE_TEMPLATE/        # GitHub issue and discussion templates
│   └── workflows/             # CI build and CodeQL analysis workflows
├── docs/                      # Architectural and integration documentation
│   ├── BUILD_AND_LAUNCH.md
│   ├── CIPHERX_INTEGRATION_GUIDE.md
│   ├── CONFIGURATION_REFERENCE.md
│   └── VERIFICATION_AND_COMPLIANCE_REPORT.md
├── media/                     # Application icons, logos, and screenshots
│   ├── icon.ico / icon.icns   # Desktop icons
│   ├── logo.png               # High-resolution header logo
│   └── screenshot_*.png       # Interface screenshots
├── src/                       # Application source code
│   ├── _boot.js               # Electron main process entrypoint
│   ├── _renderer.js           # Electron renderer process controller
│   ├── ui.html                # Main terminal HUD layout
│   ├── cipherx.js             # CIPHERX CLI adapter
│   ├── nativeSysInfo.js       # Native system telemetry engine
│   ├── wsl.js                 # WSL2 bridge and path mapper
│   ├── service_boot.js        # Background microservice bootloader
│   ├── classes/               # Modular UI widgets (terminal, cpu, ram, globe, etc.)
│   └── assets/                # Audio, CSS, fonts, themes, keyboard layouts
├── test/                      # Comprehensive multi-phase test suite
├── Gods Eye/                  # Tactical 3D surveillance & geospatial intelligence module
├── LICENSE                    # GNU General Public License v3.0
├── package.json               # Root build manifest
└── README.md                  # Project documentation
```

---

## Configuration & Keybindings

Configuration settings are stored locally in your user profile under `settings.json`. You can modify settings directly through the UI or configuration file.

### Default Shortcuts

| Shortcut | Identifier | Action |
| :--- | :--- | :--- |
| `Ctrl+Shift+T` | `TERM_TAB_NEW` | Open a new terminal tab |
| `Ctrl+Shift+W` | `TERM_TAB_CLOSE` | Close the active terminal tab |
| `Ctrl+Tab` | `TERM_TAB_NEXT` | Switch to the next terminal tab |
| `Ctrl+Shift+Tab` | `TERM_TAB_PREV` | Switch to the previous terminal tab |
| `Ctrl+Shift+C` | `TERM_COPY` | Copy selected terminal text |
| `Ctrl+Shift+V` | `TERM_PASTE` | Paste clipboard contents into active terminal |
| `Ctrl+Shift+P` | `KB_PASSMODE` | Toggle on-screen keyboard Password Mode |
| `F11` | `WINDOW_FULLSCREEN`| Toggle fullscreen mode |

For a complete reference on all configuration keys and theme variables, see [`docs/CONFIGURATION_REFERENCE.md`](docs/CONFIGURATION_REFERENCE.md).

---

## Releases & Downloads

Ready-to-use release binaries are available on the [GitHub Releases](https://github.com/nfsprogramming/CIPHERX-UI/releases) page:

- **Windows Installer:** `CIPHERX-Windows-x64.exe`
- **Integrity Checksums:** Available in `checksums.txt` attached to every release.

---

## Limitations & Notes

- **Windows Terminal CWD Tracking:** On native Windows consoles, tracking child process working directories has operating system limitations. When tracking is unavailable, the filesystem navigator operates in detached mode while maintaining full browse and paste functionality.
- **Native Modules:** When developing from source on Windows, native compilation of `node-pty` requires standard C++ build tools. Using the prebuilt releases bypasses any compilation requirements.

---

## Contributing & Security

Contributions, bug reports, and suggestions are welcome!

1. Fork the repository and create a feature branch (`git checkout -b feature/new-capability`).
2. Verify all tests pass (`npm run test-all`).
3. Commit your changes with descriptive messages.
4. Submit a Pull Request.

For security vulnerabilities, please refer to our [Security Policy](SECURITY.md) to report issues privately via GitHub Security Advisories.

---

## License & Attribution

This project is licensed under the **GNU General Public License v3.0** — see the [LICENSE](LICENSE) file for details.

### Acknowledgments & Upstream Works
CIPHERX stands on the shoulders of notable open-source software:
- [eDEX-UI](https://github.com/GitSquared/edex-ui) — The original sci-fi interface concept by Gabriel Saillard (GitSquared).
- [xterm.js](https://github.com/xtermjs/xterm.js) — Fast, standards-compliant terminal component in TypeScript.
- [systeminformation](https://github.com/sebhildebrandt/systeminformation) — System information library for Node.js.
- [ENCOM Globe](https://github.com/arscan/encom-globe) — 3D WebGL globe visualization by Rob "Arscan" Scanlon.
- [SmoothieCharts](https://github.com/joewalnes/smoothie) — Real-time streaming charts by Joe Walnes.
- Audio sound effects by [IceWolf](https://soundcloud.com/iamicewolf).
