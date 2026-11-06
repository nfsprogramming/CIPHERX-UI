# CIPHERX Integration Guide

## 1. Overview

**CIPHERX** is a mobile-first, non-root cybersecurity workbench originally designed for Android/Termux, ARM64, and Linux/Windows environments. This integration connects the real CIPHERX Rust toolchain directly to the customized sci-fi terminal interface (**CIPHER UI**), retaining full terminal capabilities while exposing live tool discovery, diagnostics, and verified execution.

---

## 2. Core Architecture

```
+-----------------------------------------------------------------------+
|                              CIPHER UI                                |
|  (Electron 12 / xterm.js / Augmented-UI / Chromium Desktop HUD)       |
+-----------------------------------------------------------------------+
        |                                                 |
   [WebSocket]                                     [Child Process]
        |                                                 |
+----------------------+                       +-----------------------+
|  node-pty (ABI 87)   |                       |     src/cipherx.js    |
|                      |                       |   (Process Adapter)   |
| Spawns:              |                       | Invokes with argv:    |
| - PowerShell (Win32) |                       | - cipherx status      |
| - WSL2 Ubuntu Bash   |                       | - cipherx doctor      |
+----------------------+                       | - cipherx list        |
        |                                      | - cipherx info <tool> |
        |                                      +-----------------------+
        |                                                 |
        +-----------------------+-------------------------+
                                |
             +--------------------------------------+
             |       CIPHERX Core Binary            |
             |  (C:\Users\...\.cargo\bin\cipherx)   |
             +--------------------------------------+
             | - Tool Registry (12 upstream tools)  |
             | - Compatibility Engine               |
             | - Diagnostics (17 Doctor checks)     |
             | - Dry-Run Installation Engine        |
             | - SQLite Database (schema v4)        |
             +--------------------------------------+
```

---

## 3. Integration Components

### A. Process Adapter (`src/cipherx.js`)
- **Strict Argv Isolation:** Executes `cipherx.exe` via `child_process.execFile` with arguments passed as an array, eliminating shell metacharacter injection.
- **JSON Envelope Parser:** Extracts structured data from `{ "status": "ok", "data": { ... } }` and handles diagnostic exit codes (e.g. exit code 1 on `doctor` with warnings).
- **Executable Discovery:** Searches in order:
  1. User-configured `settings.cipherxPath`.
  2. `CIPHERX_BIN` environment variable.
  3. Cargo binary home (`~/.cargo/bin/cipherx.exe`).
  4. Adjacent workspace directory (`E:\CIPHERX\target\release\cipherx.exe`).
  5. System PATH.

### B. Cybersecurity Workspace (`src/classes/cipherxWorkspace.class.js`)
- Opened via:
  - Header Tab: Click `⚡ CIPHERX` on the top terminal tab bar.
  - Keyboard Shortcut: `Ctrl+Shift+X`.
  - Settings Button: `[CIPHERX Workbench]` inside Settings.
- Provides:
  - **Live Search & Category Filtering:** Instant filtering across all 12 verified upstream tools (`Nmap`, `Trivy`, `Nuclei`, `YARA`, `ffuf`, `radare2`, `GDB`, `Binwalk`, `ExifTool`, `APKTool`, `JADX`, `Lynis`).
  - **Real Compatibility Badges:** Queries `cipherx compatibility all` to display truthful status (`READY`, `LIMITED`, `UNSUPPORTED`).
  - **Tool Inspector:** Shows full SPDX license, upstream repository link, maintainer provenance, and root requirement rules.
  - **Dry-Run Installation Plan:** Previews exact installer actions without making any filesystem modifications.
  - **System Diagnostics:** Displays 17 PASS / WARN / FAIL checks from `cipherx doctor`.
  - **Runtime Metrics:** Real schema v4 database state, registered tool counts, and storage readiness.

### C. Execution Confirmation Gate
- Protects against accidental execution of security tools.
- Before running any command, a cyber warning modal displays:
  - The exact CLI command (e.g., `cipherx run nmap --help`).
  - Target environment (`Windows / WSL2`).
  - Non-root execution policy guarantee.
- When authorized, writes the command to the active terminal tab PTY (`window.term[window.currentTerm].writelr(cmd)`), providing real interactive terminal access.

---

## 4. WSL2 Integration (`src/wsl.js`)

- **Subsystem Detection:** Automatically detects available WSL distributions via `wsl.exe -l -q` with UTF-16LE decoding.
- **Bi-Directional Path Translation:**
  - `toWslPath("E:\\CIPHER UI")` -> `/mnt/e/CIPHER UI`
  - `toWinPath("/mnt/e/CIPHER UI")` -> `E:\\CIPHER UI`
- **Filesystem & FuzzyFinder Click Routing:** Clicking directories or files in the GUI while running WSL translates paths automatically, so commands like `cd "/mnt/e/CIPHER UI"` execute cleanly in Ubuntu.
