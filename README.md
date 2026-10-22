# NFS CIPHERX — Cybersecurity Workbench & Sci-Fi Terminal

<p align="center">
  <br>
  <img alt="CIPHERX Logo" src="media/logo.png">
  <br><br>
</p>

**CIPHERX** is a sci-fi desktop terminal interface and cybersecurity workbench providing multi-tab terminal emulation, Windows & WSL subsystem integration, real-time hardware monitoring, and integrated security tooling.

> **Developed by:** NFS Programming  
> **License:** GPLv3.0

---

<p align="center">
  <em>Jump to:
  <a href="#features">Features</a> —
  <a href="#screenshots">Screenshots</a> —
  <a href="#qa">Q&A</a> —
  <a href="#getting-started">Getting Started</a> —
  <a href="#credits">Credits</a>
  </em>
</p>

---

## Features

- Fully featured terminal emulator with tabs, colors, mouse events, and support for `curses`-like applications.
- Real-time system monitoring (CPU, RAM, swap, processes) and network monitoring (GeoIP, active connections, transfer rates).
- Full support for touch-enabled displays, including an on-screen keyboard.
- Directory viewer that follows the CWD (current working directory) of the terminal.
- Integrated cybersecurity workspace with tools: nmap, ffuf, sqlmap, nikto, gobuster, and more.
- Windows & WSL subsystem shell support with automatic environment detection.
- Advanced customization using themes, on-screen keyboard layouts, and CSS injections.
- Optional sound effects for maximum sci-fi hacking atmosphere.

## Screenshots

![Default screenshot](media/screenshot_default.png)

_CIPHERX with the default "cipherx" theme & QWERTY keyboard_

![Blade screenshot](media/screenshot_blade.png)

_File browser and terminal in CIPHERX with the "blade" theme_

---

## Q&A

#### How do I get CIPHERX?
Download the latest release from the [Releases](https://github.com/NFS-Programming/nfs-cipherx/releases) tab on GitHub.

#### I have a problem!
Search through the [Issues](https://github.com/NFS-Programming/nfs-cipherx/issues) to see if yours has already been reported. If not, open a new one with as much detail as possible.

#### Can I disable the keyboard or filesystem display?
You can hide them via theme overrides. See the `tron-notype` theme as a reference.

#### Why does the file browser show "Tracking Failed"? (Windows)
On Windows, terminal CWD tracking is technically limited — the file browser falls back to a detached mode. You can still browse files and click to input paths into the terminal.

#### Can CIPHERX run on ARM / Raspberry Pi?
Prebuilt arm64 binaries are available in the releases. For other ARM platforms, you may need to build from source.

---

## Getting Started

#### Prerequisites
- Node.js (v16+)
- npm
- Windows 10/11 or Linux (WSL2 recommended for full tooling support)

#### Starting from source (Windows):
```powershell
# Start PowerShell as Administrator
git clone https://github.com/NFS-Programming/nfs-cipherx.git
cd nfs-cipherx
npm run install-windows
npm run start
```

#### Starting from source (Linux/macOS):
```bash
git clone https://github.com/NFS-Programming/nfs-cipherx.git
cd nfs-cipherx
npm run install-linux
npm run start
```

#### Building a distributable:
```bash
npm install
npm run build-windows   # or build-linux / build-darwin
```

Output will be placed in the `dist/` folder.

---

## Credits

**CIPHERX** is developed and maintained by **NFS Programming**.

This project builds on several outstanding open-source libraries:
- [xterm.js](https://github.com/xtermjs/xterm.js) — Terminal emulation
- [systeminformation](https://github.com/sebhildebrandt/systeminformation) — Hardware & network data
- [SmoothieCharts](https://github.com/joewalnes/smoothie) — Live chart rendering
- [ENCOM Globe](https://github.com/arscan/encom-globe) by Rob "Arscan" Scanlon — Globe visualization

Sound effects by [IceWolf](https://soundcloud.com/iamicewolf).

---

## Licensing

Licensed under the [GNU General Public License v3.0](LICENSE).
