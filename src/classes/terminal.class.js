let _globalTerminalContextMenu = null;

function _getOrCreateTerminalContextMenu(clipboard) {
    if (_globalTerminalContextMenu && document.body && document.body.contains(_globalTerminalContextMenu)) {
        return _globalTerminalContextMenu;
    }
    const existing = document.getElementById("terminal-context-menu");
    if (existing) {
        _globalTerminalContextMenu = existing;
        return existing;
    }

    const menu = document.createElement("div");
    menu.id = "terminal-context-menu";
    menu.className = "term-context-menu";
    menu.innerHTML = `
        <div class="term-context-menu-header">
            <span>TERMINAL</span>
            <span class="term-context-menu-tag">CIPHERX</span>
        </div>
        <div class="term-context-menu-item" data-action="copy">
            <span>Copy</span>
            <span class="shortcut-hint">Ctrl+C / Ctrl+Shift+C</span>
        </div>
        <div class="term-context-menu-item" data-action="paste">
            <span>Paste</span>
            <span class="shortcut-hint">Ctrl+V / Ctrl+Shift+V</span>
        </div>
        <div class="term-context-menu-item" data-action="select-all">
            <span>Select All</span>
            <span class="shortcut-hint">Ctrl+Shift+A</span>
        </div>
        <div class="term-context-menu-separator"></div>
        <div class="term-context-menu-item" data-action="clear">
            <span>Clear Buffer</span>
            <span class="shortcut-hint">Ctrl+L</span>
        </div>
    `;
    document.body.appendChild(menu);
    _globalTerminalContextMenu = menu;

    menu.querySelectorAll(".term-context-menu-item").forEach(item => {
        item.addEventListener("click", e => {
            e.stopPropagation();
            if (item.classList.contains("disabled")) return;
            const action = item.getAttribute("data-action");
            const activeTerm = menu._activeTerminal;
            menu.classList.remove("visible");

            if (!activeTerm) return;

            switch (action) {
                case "copy":
                    activeTerm.clipboard.copy();
                    break;
                case "paste":
                    activeTerm.clipboard.paste();
                    break;
                case "select-all":
                    activeTerm.clipboard.selectAll();
                    break;
                case "clear":
                    activeTerm.clipboard.clear();
                    break;
            }
            if (activeTerm.term && typeof activeTerm.term.focus === "function") {
                activeTerm.term.focus();
            }
        });

        item.addEventListener("mouseenter", () => {
            if (!item.classList.contains("disabled") && window.audioManager && window.audioManager.keyboard) {
                window.audioManager.keyboard.play();
            }
        });
    });

    document.addEventListener("mousedown", e => {
        if (!menu.contains(e.target)) {
            menu.classList.remove("visible");
        }
    });

    document.addEventListener("keydown", e => {
        if (e.key === "Escape") {
            menu.classList.remove("visible");
        }
    });

    window.addEventListener("blur", () => {
        menu.classList.remove("visible");
    });

    return menu;
}

class Terminal {
    constructor(opts) {
        if (opts.role === "client") {
            if (!opts.parentId) throw "Missing options";

            this.xTerm = require("xterm").Terminal;
            const {AttachAddon} = require("xterm-addon-attach");
            const {FitAddon} = require("xterm-addon-fit");
            const {LigaturesAddon} = require("xterm-addon-ligatures");
            const {WebglAddon} = require("xterm-addon-webgl");
            this.Ipc = require("electron").ipcRenderer;
            const { clipboard } = require("electron");

            this.port = opts.port || 3000;
            this.cwd = "";
            this.oncwdchange = () => {};
            this.isWsl = Boolean(opts.isWsl || (window.settings && (window.settings.useWsl || (window.settings.shell && window.settings.shell.toLowerCase().includes("wsl")))));

            this._sendSizeToServer = () => {
                let cols = this.term.cols.toString();
                let rows = this.term.rows.toString();
                while (cols.length < 3) {
                    cols = "0"+cols;
                }
                while (rows.length < 3) {
                    rows = "0"+rows;
                }
                this.Ipc.send("terminal_channel-"+this.port, "Resize", cols, rows);
            };

            // Support for custom color filters on the terminal - see #483
            let doCustomFilter = (window.isTermFilterValidated) ? true : false;

            // Parse & validate color filter
            if (window.isTermFilterValidated !== true && typeof window.theme.terminal.colorFilter === "object" && window.theme.terminal.colorFilter.length > 0) {
                doCustomFilter = window.theme.terminal.colorFilter.every((step, i, a) => {
                    let func = step.slice(0, step.indexOf("("));

                    switch(func) {
                        case "negate":
                        case "grayscale":
                            a[i] = {
                                func,
                                arg: []
                            };
                            return true;
                        case "lighten":
                        case "darken":
                        case "saturate":
                        case "desaturate":
                        case "whiten":
                        case "blacken":
                        case "fade":
                        case "opaquer":
                        case "rotate":
                        case "mix":
                            break;
                        default:
                            return false;
                    }

                    let arg = step.slice(step.indexOf("(")+1, step.indexOf(")"));

                    if (typeof Number(arg) === "number") {
                        a[i] = {
                            func,
                            arg: [Number(arg)]
                        };
                        window.isTermFilterValidated = true;
                        return true;
                    }

                    return false;
                });
            }

            let color = require("color");
            let colorify;
            if (doCustomFilter) {
                colorify = (base, target) => {
                    let newColor = color(base);
                    target = color(target);

                    for (let i = 0; i < window.theme.terminal.colorFilter.length; i++) {
                        if (window.theme.terminal.colorFilter[i].func === "mix") {
                            newColor = newColor[window.theme.terminal.colorFilter[i].func](target, ...window.theme.terminal.colorFilter[i].arg);
                        } else {
                            newColor = newColor[window.theme.terminal.colorFilter[i].func](...window.theme.terminal.colorFilter[i].arg);
                        }
                    }

                    return newColor.hex();
                };
            } else {
                colorify = (base, target) => {
                    return color(base).grayscale().mix(color(target), 0.3).hex();
                };
            }

            let themeColor = `rgb(${window.theme.r}, ${window.theme.g}, ${window.theme.b})`;

            this.term = new this.xTerm({
                cols: 80,
                rows: 24,
                cursorBlink: window.theme.terminal.cursorBlink || true,
                cursorStyle: window.theme.terminal.cursorStyle || "block",
                allowTransparency: window.theme.terminal.allowTransparency || false,
                fontFamily: window.theme.terminal.fontFamily || "Fira Mono",
                fontSize: window.theme.terminal.fontSize || window.settings.termFontSize || 15,
                fontWeight: window.theme.terminal.fontWeight || "normal",
                fontWeightBold: window.theme.terminal.fontWeightBold || "bold",
                letterSpacing: window.theme.terminal.letterSpacing || 0,
                lineHeight: window.theme.terminal.lineHeight || 1,
                scrollback: 1500,
                bellStyle: "none",
                theme: {
                    foreground: window.theme.terminal.foreground,
                    background: window.theme.terminal.background,
                    cursor: window.theme.terminal.cursor,
                    cursorAccent: window.theme.terminal.cursorAccent,
                    selection: window.theme.terminal.selection,
                    black: window.theme.colors.black || colorify("#2e3436", themeColor),
                    red: window.theme.colors.red || colorify("#cc0000", themeColor),
                    green: window.theme.colors.green || colorify("#4e9a06", themeColor),
                    yellow: window.theme.colors.yellow || colorify("#c4a000", themeColor),
                    blue: window.theme.colors.blue || colorify("#3465a4", themeColor),
                    magenta: window.theme.colors.magenta || colorify("#75507b", themeColor),
                    cyan: window.theme.colors.cyan || colorify("#06989a", themeColor),
                    white: window.theme.colors.white || colorify("#d3d7cf", themeColor),
                    brightBlack: window.theme.colors.brightBlack || colorify("#555753", themeColor),
                    brightRed: window.theme.colors.brightRed || colorify("#ef2929", themeColor),
                    brightGreen: window.theme.colors.brightGreen || colorify("#8ae234", themeColor),
                    brightYellow: window.theme.colors.brightYellow || colorify("#fce94f", themeColor),
                    brightBlue: window.theme.colors.brightBlue || colorify("#729fcf", themeColor),
                    brightMagenta: window.theme.colors.brightMagenta || colorify("#ad7fa8", themeColor),
                    brightCyan: window.theme.colors.brightCyan || colorify("#34e2e2", themeColor),
                    brightWhite: window.theme.colors.brightWhite || colorify("#eeeeec", themeColor)
                }
            });
            let fitAddon = new FitAddon();
            this.term.loadAddon(fitAddon);
            this.term.open(document.getElementById(opts.parentId));
            try {
                const webglAddon = new WebglAddon();
                webglAddon.onContextLoss(() => {
                    webglAddon.dispose();
                });
                this.term.loadAddon(webglAddon);
            } catch (e) {
                console.warn("WebGL terminal renderer unavailable, falling back to standard canvas:", e.message);
            }
            let ligaturesAddon = new LigaturesAddon();
            this.term.loadAddon(ligaturesAddon);
            this.term.attachCustomKeyEventHandler(e => {
                if (window.keyboard && typeof window.keyboard.keydownHandler === "function") {
                    window.keyboard.keydownHandler(e);
                }

                const ctxMenu = document.getElementById("terminal-context-menu");
                if (ctxMenu && ctxMenu.classList.contains("visible")) {
                    ctxMenu.classList.remove("visible");
                }

                if (e.type !== "keydown") return true;

                const isCtrlOrMeta = e.ctrlKey || e.metaKey;
                const isShift = e.shiftKey;
                const isAlt = e.altKey;
                const key = e.key;

                // 1. Copy: Ctrl+C (with active selection) or Ctrl+Shift+C
                if (isCtrlOrMeta && !isAlt) {
                    const clipMode = (window.settings && window.settings.clipboardShortcutMode) ? window.settings.clipboardShortcutMode : "modern";

                    if (!isShift && (key === "c" || key === "C" || e.code === "KeyC")) {
                        if (clipMode !== "legacy" && this.term.hasSelection()) {
                            this.clipboard.copy();
                            return false; // Prevent sending SIGINT (\x03)
                        }
                        // Legacy mode or no selection: let xterm process Ctrl+C normally (SIGINT)
                        return true;
                    }

                    if (isShift && (key === "C" || key === "c" || e.code === "KeyC")) {
                        if (this.term.hasSelection()) {
                            this.clipboard.copy();
                        }
                        return false;
                    }

                    // 2. Paste: Ctrl+V or Ctrl+Shift+V
                    if (key === "v" || key === "V" || e.code === "KeyV") {
                        if (typeof e.preventDefault === "function") e.preventDefault();
                        if (typeof e.stopPropagation === "function") e.stopPropagation();
                        this.clipboard.paste();
                        return false;
                    }

                    // 3. Select All: Ctrl+Shift+A
                    if (isShift && (key === "A" || key === "a" || e.code === "KeyA")) {
                        this.clipboard.selectAll();
                        return false;
                    }
                }

                // 4. Shift+Insert (classic terminal paste)
                if (isShift && !isCtrlOrMeta && !isAlt && (key === "Insert" || e.code === "Insert")) {
                    if (typeof e.preventDefault === "function") e.preventDefault();
                    if (typeof e.stopPropagation === "function") e.stopPropagation();
                    this.clipboard.paste();
                    return false;
                }

                return true;
            });
            // Prevent soft-keyboard on touch devices #733
            document.querySelectorAll('.xterm-helper-textarea').forEach(textarea => textarea.setAttribute('readonly', 'readonly'))
            this.term.focus();

            this.Ipc.send("terminal_channel-"+this.port, "Renderer startup");
            this.Ipc.on("terminal_channel-"+this.port, (e, ...args) => {
                switch(args[0]) {
                    case "New cwd":
                        this.cwd = args[1];
                        this.oncwdchange(this.cwd);
                        break;
                    case "Fallback cwd":
                        this.cwd = "FALLBACK |-- "+args[1];
                        this.oncwdchange(this.cwd);
                        break;
                    case "New process":
                        if (this.onprocesschange) {
                            this.onprocesschange(args[1]);
                        }
                        break;
                    default:
                        return;
                }
            });
            this.resendCWD = () => {
                this.oncwdchange(this.cwd || null);
            };

            let sockHost = opts.host || "127.0.0.1";
            let sockPort = this.port;

            this.socket = new WebSocket("ws://"+sockHost+":"+sockPort);
            this.socket.onopen = () => {
                let attachAddon = new AttachAddon(this.socket);
                this.term.loadAddon(attachAddon);
                this.term.onKey(e => {
                    if (window.audioManager && (!window.settings || window.settings.audio !== false) && (!window.settings || !window.settings.disableFeedbackAudio) && window.passwordMode !== "true" && window.passwordMode !== true) {
                        if (e.domEvent.key === "Enter") {
                            if (window.audioManager.granted) window.audioManager.granted.play();
                        } else if (e.domEvent.key === "Backspace") {
                            if (window.audioManager.denied) window.audioManager.denied.play();
                        } else if (e.domEvent.key === "Tab") {
                            if (window.audioManager.panels) window.audioManager.panels.play();
                        } else if (e.domEvent.key === "Escape") {
                            if (window.audioManager.alarm) window.audioManager.alarm.play();
                        } else {
                            if (window.audioManager.stdin) window.audioManager.stdin.play();
                        }
                    }
                });
                this.fit();
            };
            this.socket.onerror = e => {throw JSON.stringify(e)};
            this.socket.onclose = e => {
                if (this.onclose) {
                    this.onclose(e);
                }
            };

            this.lastSoundFX = Date.now();
            this.socket.addEventListener("message", e => {
                let d = Date.now();

                if (d - this.lastSoundFX > 30) {
                    if (window.audioManager && window.audioManager.stdout && window.passwordMode !== "true" && window.passwordMode !== true && (!window.settings || !window.settings.disableFeedbackAudio)) {
                        try { window.audioManager.stdout.play(); } catch(_) {}
                    }
                    this.lastSoundFX = d;
                }
                if (d - this.lastRefit > 10000) {
                    this.fit();
                }

                // See #397
                if (!window.settings.experimentalGlobeFeatures) return;
                let ips = e.data.match(/((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)/g);
                if (ips !== null && ips.length >= 1) {
                    ips = ips.filter((val, index, self) => { return self.indexOf(val) === index; });
                    ips.forEach(ip => {
                        window.mods.globe.addTemporaryConnectedMarker(ip);
                    });
                }
            });

            let parent = document.getElementById(opts.parentId);
            parent.addEventListener("wheel", e => {
                this.term.scrollLines(Math.round(e.deltaY/10));
            });
            this._lastTouchY = null;
            parent.addEventListener("touchstart", e => {
                this._lastTouchY = e.targetTouches[0].screenY;
            });
            parent.addEventListener("touchmove", e => {
                if (this._lastTouchY) {
                    let y = e.changedTouches[0].screenY;
                    let deltaY = y - this._lastTouchY;
                    this._lastTouchY = y;
                    this.term.scrollLines(-Math.round(deltaY/10));
                }
            });
            parent.addEventListener("touchend", e => {
                this._lastTouch = null;
            });
            parent.addEventListener("touchcancel", e => {
                this._lastTouch = null;
            });

            // Context menu setup
            const ctxMenu = _getOrCreateTerminalContextMenu(clipboard);
            const handleContextMenu = e => {
                e.preventDefault();
                e.stopPropagation();

                const hasSelection = this.term.hasSelection();
                let clipText = "";
                try {
                    clipText = clipboard.readText();
                } catch (_) {}
                const hasClipboard = Boolean(clipText && clipText.length > 0);

                const copyItem = ctxMenu.querySelector('[data-action="copy"]');
                const pasteItem = ctxMenu.querySelector('[data-action="paste"]');

                if (copyItem) {
                    if (hasSelection) copyItem.classList.remove("disabled");
                    else copyItem.classList.add("disabled");
                }

                if (pasteItem) {
                    if (hasClipboard) pasteItem.classList.remove("disabled");
                    else pasteItem.classList.add("disabled");
                }

                ctxMenu._activeTerminal = this;
                ctxMenu.classList.add("visible");

                const rect = ctxMenu.getBoundingClientRect();
                const pad = 10;
                let posX = e.clientX;
                let posY = e.clientY;

                if (posX + rect.width > window.innerWidth - pad) {
                    posX = window.innerWidth - rect.width - pad;
                }
                if (posY + rect.height > window.innerHeight - pad) {
                    posY = window.innerHeight - rect.height - pad;
                }
                if (posX < pad) posX = pad;
                if (posY < pad) posY = pad;

                ctxMenu.style.left = `${posX}px`;
                ctxMenu.style.top = `${posY}px`;

                if (window.audioManager && window.audioManager.folder) {
                    window.audioManager.folder.play();
                }
            };
            parent.addEventListener("contextmenu", handleContextMenu, true);
            parent.addEventListener("paste", e => {
                e.preventDefault();
                e.stopPropagation();
                this.clipboard.paste();
            }, true);

            const textarea = parent.querySelector(".xterm-helper-textarea");
            if (textarea) {
                textarea.addEventListener("keydown", e => {
                    if (e.key === "F11" && window.settings.allowWindowed) {
                        e.preventDefault();
                        window.toggleFullScreen();
                    }
                });
            }

            this.fit = () => {
                if (ctxMenu) ctxMenu.classList.remove("visible");
                this.lastRefit = Date.now();
                let {cols, rows} = fitAddon.proposeDimensions();

                // Apply custom fixes based on screen ratio, see #302
                let w = screen.width;
                let h = screen.height;
                let x = 1;
                let y = 0;

                function gcd(a, b) {
                    return (b == 0) ? a : gcd(b, a%b);
                }
                let d = gcd(w, h);

                if (d === 100) { y = 1; x = 3;}
                // if (d === 120) y = 1;
                if (d === 256) x = 2;

                if (window.settings.termFontSize < 15) y = y - 1;

                cols = cols+x;
                rows = rows+y;

                if (this.term.cols !== cols || this.term.rows !== rows) {
                    this.resize(cols, rows);
                }
            };

            this.resize = (cols, rows) => {
                this.term.resize(cols, rows);
                this._sendSizeToServer();
            };

            this.write = cmd => {
                this.socket.send(cmd);
            };

            this.writelr = cmd => {
                this.socket.send(cmd+"\r");
            };

            this.clipboard = {
                copy: () => {
                    if (!this.term.hasSelection()) return false;
                    const text = this.term.getSelection();
                    if (!text) return false;
                    clipboard.writeText(text);
                    this.term.clearSelection();
                    this.clipboard.didCopy = true;
                    if (window.audioManager && window.audioManager.granted) {
                        window.audioManager.granted.play();
                    }
                    return true;
                },
                paste: () => {
                    let now = Date.now();
                    let text = clipboard.readText();
                    if (!text) return false;

                    // Deduplicate rapid dual-event pastes (e.g. keydown + globalShortcut / native paste within 300ms)
                    if (this._lastPasteTime && (now - this._lastPasteTime < 300) && text === this._lastPasteText) {
                        return false;
                    }
                    this._lastPasteTime = now;
                    this._lastPasteText = text;

                    // Sanitize multiline text: normalize \r\n and \n to \r for raw PTY
                    text = text.replace(/\r\n/g, "\r").replace(/\n/g, "\r");
                    this.write(text);
                    this.clipboard.didCopy = false;
                    if (window.audioManager && window.audioManager.stdin) {
                        window.audioManager.stdin.play();
                    }
                    return true;
                },
                selectAll: () => {
                    this.term.selectAll();
                    return true;
                },
                clear: () => {
                    this.term.clear();
                    return true;
                },
                didCopy: false
            };

        } else if (opts.role === "server") {

            this.Pty = require("node-pty");
            this.Websocket = require("ws").Server;
            this.Ipc = require("electron").ipcMain;

            this.renderer = null;
            this.port = opts.port || 3000;

            this._closed = false;
            this.onclosed = () => {};
            this.onopened = () => {};
            this.onresize = () => {};
            this.ondisconnected = () => {};

            this._disableCWDtracking = false;
            this._getTtyCWD = tty => {
                return new Promise(resolve => {
                    if (!tty) return resolve(opts.cwd || (process.platform === "win32" ? process.env.USERPROFILE : process.env.HOME) || process.cwd());
                    let pid = tty._pid;
                    switch(require("os").type()) {
                        case "Linux":
                            require("fs").readlink(`/proc/${pid}/cwd`, (e, cwd) => {
                                if (e !== null) {
                                    resolve(tty._cwd || opts.cwd || process.cwd());
                                } else {
                                    resolve(cwd);
                                }
                            });
                            break;
                        case "Darwin":
                            require("child_process").exec(`lsof -a -d cwd -p ${pid} | tail -1 | awk '{ for (i=9; i<=NF; i++) printf "%s ", $i }'`, (e, cwd) => {
                                if (e !== null) {
                                    resolve(tty._cwd || opts.cwd || process.cwd());
                                } else {
                                    resolve(cwd.trim());
                                }
                            });
                            break;
                        case "Windows_NT":
                            if (tty && tty._cwd) {
                                resolve(tty._cwd);
                            } else {
                                resolve(opts.cwd || process.env.USERPROFILE || process.cwd());
                            }
                            break;
                        default:
                            resolve(opts.cwd || (process.platform === "win32" ? process.env.USERPROFILE : process.env.HOME) || process.cwd());
                    }
                });
            };
            this._getTtyProcess = tty => {
                return new Promise(resolve => {
                    if (!tty) return resolve("");
                    let pid = tty._pid;
                    switch(require("os").type()) {
                        case "Linux":
                        case "Darwin":
                            require("child_process").exec(`ps -o comm --no-headers --sort=+pid -g ${pid} | tail -1`, (e, proc) => {
                                if (e !== null) {
                                    resolve("");
                                } else {
                                    resolve(proc.trim());
                                }
                            });
                            break;
                        case "Windows_NT":
                            if (tty && tty.process) {
                                resolve(tty.process);
                            } else if (tty && tty._process) {
                                resolve(tty._process);
                            } else {
                                const shellName = (opts && opts.shell) ? require("path").basename(opts.shell) : "powershell.exe";
                                resolve(shellName);
                            }
                            break;
                        default:
                            resolve("");
                    }
                });
            };
            this._nextTickUpdateTtyCWD = false;
            this._nextTickUpdateProcess = false;
            this._tick = setInterval(() => {
                if (this._nextTickUpdateTtyCWD && this._disableCWDtracking === false) {
                    this._nextTickUpdateTtyCWD = false;
                    this._getTtyCWD(this.tty).then(cwd => {
                        if (this.tty._cwd === cwd) return;
                        this.tty._cwd = cwd;
                        if (this.renderer) {
                            this.renderer.send("terminal_channel-"+this.port, "New cwd", cwd);
                        }
                    }).catch(e => {
                        if (!this._closed) {
                            console.log("Error while tracking TTY working directory: ", e);
                            this._disableCWDtracking = true;
                            try {
                                this.renderer.send("terminal_channel-"+this.port, "Fallback cwd", opts.cwd || process.env.PWD);
                            } catch(e) {
                                // renderer closed
                            }
                        }
                    });
                }

                if (this.renderer && this._nextTickUpdateProcess) {
                    this._nextTickUpdateProcess = false;
                    this._getTtyProcess(this.tty).then(process => {
                        if (this.tty._process === process) return;
                        this.tty._process = process;
                        if (this.renderer) {
                            this.renderer.send("terminal_channel-"+this.port, "New process", process);
                        }
                    }).catch(e => {
                        if (!this._closed) {
                            console.log("Error while retrieving TTY subprocess: ", e);
                            try {
                                this.renderer.send("terminal_channel-"+this.port, "New process", "");
                            } catch(e) {
                                // renderer closed
                            }
                        }
                    });
                }
            }, 1000);

            const isWsl = Boolean(opts.useWsl || (opts.shell && (opts.shell.toLowerCase().endsWith("wsl.exe") || opts.shell.toLowerCase().endsWith("wsl"))));
            let shell = opts.shell || (process.platform === "win32" ? (isWsl ? "wsl.exe" : "powershell.exe") : "bash");
            let params = [];
            if (Array.isArray(opts.params)) {
                params = [...opts.params];
            } else if (typeof opts.params === "string" && opts.params.trim().length > 0) {
                params = opts.params.trim().split(/\s+/);
            } else if (process.platform !== "win32") {
                params = ["--login"];
            }

            if (isWsl && opts.wslDistro && !params.includes("-d")) {
                params = ["-d", opts.wslDistro, ...params];
            }

            this.tty = this.Pty.spawn(shell, params, {
                name: opts.env.TERM || "xterm-256color",
                cols: 80,
                rows: 24,
                cwd: opts.cwd || process.env.PWD,
                env: opts.env || process.env
            });
            this.tty._cwd = opts.cwd || (process.platform === "win32" ? process.env.USERPROFILE : process.env.HOME) || process.cwd();

            this.tty.onExit((code, signal) => {
                this._closed = true;
                this.onclosed(code, signal);
            });

            this.wss = new this.Websocket({
                port: this.port,
                clientTracking: true,
                verifyClient: info => {
                    if (this.wss.clients.length >= 1) {
                        return false;
                    } else {
                        return true;
                    }
                }
            });
            this.Ipc.on("terminal_channel-"+this.port, (e, ...args) => {
                switch(args[0]) {
                    case "Renderer startup":
                        this.renderer = e.sender;
                        if (this.tty._cwd) {
                            this.renderer.send("terminal_channel-"+this.port, "New cwd", this.tty._cwd);
                        } else {
                            this.renderer.send("terminal_channel-"+this.port, "Fallback cwd", opts.cwd || process.env.PWD || process.cwd());
                        }
                        break;
                    case "Resize":
                        let cols = args[1];
                        let rows = args[2];
                        try {
                            this.tty.resize(Number(cols), Number(rows));
                        } catch (error) {
                            //Keep going, it'll work anyways.
                        }
                        this.onresized(cols, rows);
                        break;
                    default:
                        return;
                }
            });
            this.wss.on("connection", ws => {
                this.onopened(this.tty._pid);
                ws.on("close", (code, reason) => {
                    this.ondisconnected(code, reason);
                });
                ws.on("message", msg => {
                    this.tty.write(msg);
                });
                this.tty.onData(data => {
                    this._nextTickUpdateTtyCWD = true;
                    this._nextTickUpdateProcess = true;
                    try {
                        ws.send(data);
                    } catch (e) {
                        // Websocket closed
                    }
                });
            });

            this.close = () => {
                if (isWsl) {
                    try {
                        this.tty.write("\x03\x04exit\r");
                    } catch (_) {}
                }
                setTimeout(() => {
                    try {
                        this.tty.kill();
                    } catch (_) {}
                }, 100);
                this._closed = true;
            };
        } else {
            throw "Unknown purpose";
        }
    }
}

module.exports = {
    Terminal
};
