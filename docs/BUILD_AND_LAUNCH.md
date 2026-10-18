# CIPHERX UI — Build and Launch Guide

This document describes how to set up, build, test, and run the personalized **CIPHERX UI** (customized eDEX-UI terminal interface with native CIPHERX cybersecurity workbench integration) on Windows 11 with WSL2.

---

## 1. Environment Prerequisites

- **Host Operating System:** Windows 11 64-bit (Tested on Acer Predator)
- **Node.js:** Node.js v14–v16 (for rebuilding native modules) or Node.js v20+ with pre-compiled Electron binaries.
- **Electron Version:** `12.2.2` (Target ABI 87)
- **Native Modules:** `node-pty@0.10.1` compiled for Electron 12 ABI 87.
- **Rust Toolchain:** Cargo 1.80+ (for building CIPHERX core from `E:\CIPHERX`).
- **WSL Subsystem:** Windows Subsystem for Linux (WSL2) with `Ubuntu` distribution.

---

## 2. Launching in Development Mode

To launch CIPHERX UI directly in development mode:

```powershell
# From the project root (E:\CIPHER UI)
npm start
```

Or run directly via the installed local Electron binary:

```powershell
# Fast start without intro glitch sequence
.\node_modules\.bin\electron src --nointro

# Standard sci-fi boot sequence
.\node_modules\.bin\electron src
```

---

## 3. Running Automated Test Suites

CIPHERX UI includes automated unit and integration test suites covering every phase of the project:

```powershell
# 1. Terminal copy/paste & context menu (Phase 2)
node test/phase2_terminal.test.js

# 2. WSL2 detection and path mapping (Phase 3)
node test/phase3_wsl.test.js

# 3. CIPHERX CLI process adapter (Phase 4)
node test/phase4_cipherx.test.js

# 4. CIPHERX Workspace panel & safety contracts (Phase 5)
node test/phase5_workspace.test.js

# 5. Security boundaries & settings validation (Phases 6 & 7)
node test/phase6_7_security_settings.test.js

# 6. Complete End-to-End Verification (Phase 8)
node test/phase8_e2e_verification.test.js
```

To run all test suites together:

```powershell
npm test
```

---

## 4. Rebuilding Native Dependencies (If Needed)

If Node or Electron is upgraded, native modules like `node-pty` must be rebuilt for Electron:

```powershell
# Windows
npm run install-windows
```

*Note: The project already contains the pre-built `node-pty` native binary compiled for Electron 12.2.2 ABI 87 in `src/node_modules/node-pty/build/Release/pty.node`.*

---

## 5. Production Packaging

To compile minified assets and produce a standalone Windows NSIS executable installer:

```powershell
# 1. Prebuild minification
npm run prebuild-windows

# 2. Package with electron-builder
npm run build-windows
```

Output artifacts will be generated in `dist/`:
- `dist/CIPHERX-Windows-x64.exe` (or `eDEX-UI-Windows-x64.exe`)
