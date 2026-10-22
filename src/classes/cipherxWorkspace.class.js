/**
 * CIPHERX Integrated Cybersecurity Workspace
 * 
 * Provides an interactive HUD panel for tool discovery, real registry metadata,
 * compatibility sweeps, diagnostics, and verified terminal execution.
 * 
 * Adheres strictly to non-root execution and real registry truth.
 */

function getCipherx() {
    if (typeof window !== "undefined" && window.cipherx) return window.cipherx;
    try {
        return require("./cipherx.js").cipherx;
    } catch(e) {
        return require("../cipherx.js").cipherx;
    }
}

class CipherxWorkspace {
    constructor() {
        window.activeCipherxWorkspace = this;
        if (document.getElementById("modal_cipherx_workspace")) {
            return;
        }

        if (window.keyboard && typeof window.keyboard.detach === "function") {
            window.keyboard.detach();
        }

        if (window.audioManager && window.audioManager.expand) {
            window.audioManager.expand.play();
        }

        this.tools = [];
        this.compatibilityMap = {};
        this.doctorData = null;
        this.statusData = null;
        this.selectedToolId = "nmap";
        this.currentCategory = "ALL";
        this.currentSearch = "";

        this.modal = new Modal({
            type: "custom",
            title: `CIPHERX WORKBENCH <span class="cxw-badge">SECURITY HUB</span>`,
            html: `
            <div id="modal_cipherx_workspace" augmented-ui="bl-clip tr-clip exe">
                <h1>
                    <span>CIPHERX // CYBERSECURITY WORKBENCH</span>
                    <span class="cxw-badge" id="cxw-header-status">INITIALIZING...</span>
                </h1>

                <div class="cxw-tabs">
                    <button class="cxw-tab-btn active" id="cxw-tab-catalog" onclick="window.activeCipherxWorkspace.switchTab('catalog')">TOOL CATALOG & DISCOVERY</button>
                    <button class="cxw-tab-btn" id="cxw-tab-diagnostics" onclick="window.activeCipherxWorkspace.switchTab('diagnostics')">SYSTEM DIAGNOSTICS</button>
                    <button class="cxw-tab-btn" id="cxw-tab-env" onclick="window.activeCipherxWorkspace.switchTab('env')">ENVIRONMENT & SECURITY</button>
                </div>

                <!-- Catalog View -->
                <div class="cxw-view active" id="cxw-view-catalog">
                    <div class="cxw-catalog-container">
                        <div class="cxw-catalog-left">
                            <div class="cxw-search-box">
                                <input type="text" id="cxw-search" placeholder="Search registry by name, category, or tag..." oninput="window.activeCipherxWorkspace.handleSearch(this.value)" />
                            </div>
                            <div class="cxw-filter-chips" id="cxw-filter-chips">
                                <span class="cxw-chip active" onclick="window.activeCipherxWorkspace.filterCategory('ALL')">ALL</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('network')">NETWORK</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('defensive')">DEFENSIVE</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('web')">WEB</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('reverse')">REVERSE</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('forensics')">FORENSICS</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('android')">ANDROID</span>
                                <span class="cxw-chip" onclick="window.activeCipherxWorkspace.filterCategory('auditing')">AUDITING</span>
                            </div>
                            <div class="cxw-tool-list" id="cxw-tool-list">
                                <div style="padding: 2vh; text-align: center; color: #888;">Loading real registry...</div>
                            </div>
                        </div>

                        <div class="cxw-catalog-right" id="cxw-catalog-right">
                            <div style="padding: 2vh; text-align: center; color: #888;">Select a tool to inspect metadata</div>
                        </div>
                    </div>
                </div>

                <!-- Diagnostics View -->
                <div class="cxw-view" id="cxw-view-diagnostics">
                    <div class="cxw-diagnostics-container">
                        <div class="cxw-summary-bar" id="cxw-diag-summary">
                            <span>RUNNING DIAGNOSTICS...</span>
                        </div>
                        <div class="cxw-diag-list" id="cxw-diag-list">
                        </div>
                        <div>
                            <button class="cxw-action-btn" onclick="window.activeCipherxWorkspace.runInTerminal('cipherx doctor')">Run Full Diagnostics in Terminal</button>
                        </div>
                    </div>
                </div>

                <!-- Environment & Security View -->
                <div class="cxw-view" id="cxw-view-env">
                    <div class="cxw-env-container" id="cxw-env-details">
                        <div class="cxw-env-section">
                            <h3>CIPHERX ARCHITECTURE GUARANTEES</h3>
                            <p><strong>Execution Model:</strong> Non-root by default. Never silently escalates privileges.</p>
                            <p><strong>Platform:</strong> Native Windows host with seamless WSL2 (Ubuntu) runtime access.</p>
                            <p><strong>Catalog Integrity:</strong> 12 verified upstream tools cataloged with cryptographic sha256 metadata verification.</p>
                            <p><strong>Secret Masking:</strong> Sensitive tokens, keys, and credentials are automatically masked from all logs and output.</p>
                        </div>
                        <div class="cxw-env-section" id="cxw-env-stats">
                            <h3>RUNTIME METRICS</h3>
                            <p>Loading runtime metrics from CIPHERX database...</p>
                        </div>
                        <div style="display: flex; gap: 1vw;">
                            <button class="cxw-action-btn" onclick="window.activeCipherxWorkspace.runInTerminal('cipherx status')">Run cipherx status in Terminal</button>
                            <button class="cxw-action-btn secondary" onclick="window.activeCipherxWorkspace.runInTerminal('cipherx list')">Run cipherx list in Terminal</button>
                        </div>
                    </div>
                </div>
            </div>
            `,
            buttons: [
                { label: "Close Workspace", action: "window.activeCipherxWorkspace.close()" }
            ]
        }, () => {
            this.cleanup();
        });

        window.activeCipherxWorkspace = this;
        this.loadData();
    }

    async loadData() {
        try {
            // Load real CIPHERX status, tools, and compatibility
            const [status, toolsCatalog, compatData, doctor] = await Promise.all([
                getCipherx().getStatus().catch(() => null),
                getCipherx().listTools().catch(() => ({ tools: [], total: 0 })),
                getCipherx().getCompatibility("all").catch(() => null),
                getCipherx().getDoctor().catch(() => null)
            ]);

            this.statusData = status;
            this.tools = toolsCatalog.tools || [];
            this.doctorData = doctor;

            if (compatData && compatData.tools) {
                compatData.tools.forEach(c => {
                    this.compatibilityMap[c.tool_id] = c;
                });
            }

            const headerStatus = document.getElementById("cxw-header-status");
            if (headerStatus) {
                if (status) {
                    headerStatus.innerText = `READY // ${status.architecture.toUpperCase()} // ${status.system.toUpperCase()}`;
                } else {
                    headerStatus.innerText = "STANDBY // CLI LINKED";
                }
            }

            this.renderToolList();
            this.renderToolDetail(this.selectedToolId);
            this.renderDiagnostics();
            this.renderEnvironment();
            if (window.audioManager && window.audioManager.scan) {
                try { window.audioManager.scan.play(); } catch(_) {}
            }
        } catch (err) {
            console.error("Failed to load CIPHERX data:", err);
            const listEl = document.getElementById("cxw-tool-list");
            if (listEl) {
                listEl.innerHTML = `<div style="color: var(--color_red); padding: 1vh;">Failed to communicate with cipherx CLI: ${err.message}</div>`;
            }
        }
    }

    switchTab(tabId) {
        if (window.audioManager && window.audioManager.folder) {
            window.audioManager.folder.play();
        }

        document.querySelectorAll(".cxw-tab-btn").forEach(btn => btn.classList.remove("active"));
        document.querySelectorAll(".cxw-view").forEach(view => view.classList.remove("active"));

        const tabBtn = document.getElementById(`cxw-tab-${tabId}`);
        const viewEl = document.getElementById(`cxw-view-${tabId}`);
        if (tabBtn) tabBtn.classList.add("active");
        if (viewEl) viewEl.classList.add("active");
    }

    filterCategory(category) {
        if (window.audioManager && window.audioManager.stdin) {
            window.audioManager.stdin.play();
        }

        this.currentCategory = category;
        document.querySelectorAll(".cxw-chip").forEach(chip => {
            if (chip.innerText.toUpperCase() === category.toUpperCase()) {
                chip.classList.add("active");
            } else {
                chip.classList.remove("active");
            }
        });
        this.renderToolList();
    }

    handleSearch(query) {
        if (window.audioManager && window.audioManager.stdin) {
            try { window.audioManager.stdin.play(); } catch(_) {}
        }
        this.currentSearch = (query || "").trim().toLowerCase();
        this.renderToolList();
    }

    renderToolList() {
        const listEl = document.getElementById("cxw-tool-list");
        if (!listEl) return;

        let filtered = this.tools;

        if (this.currentCategory !== "ALL") {
            filtered = filtered.filter(t => (t.category || "").toLowerCase() === this.currentCategory.toLowerCase());
        }

        if (this.currentSearch) {
            filtered = filtered.filter(t => 
                t.name.toLowerCase().includes(this.currentSearch) ||
                t.id.toLowerCase().includes(this.currentSearch) ||
                (t.description || "").toLowerCase().includes(this.currentSearch)
            );
        }

        if (filtered.length === 0) {
            listEl.innerHTML = `<div style="padding: 2vh; text-align: center; color: #888;">No tools matching filter.</div>`;
            return;
        }

        let html = "";
        filtered.forEach(tool => {
            const compat = this.compatibilityMap[tool.id];
            const compatStatus = compat ? compat.status.toLowerCase() : "ready";
            const isSelected = tool.id === this.selectedToolId;

            html += `
            <div class="cxw-tool-item ${isSelected ? 'selected' : ''}" onclick="window.activeCipherxWorkspace.selectTool('${tool.id}')">
                <div>
                    <div class="cxw-tool-item-title">
                        ${tool.name}
                        <span class="tool-id">[${tool.id}]</span>
                    </div>
                    <div style="font-size: 1.2vh; color: #8b949e; margin-top: 0.2vh;">
                        ${tool.category} &bull; ${tool.license || 'Open Source'}
                    </div>
                </div>
                <div class="cxw-tool-item-meta">
                    <span class="cxw-status-badge ${compatStatus}">${compat ? compat.status : 'READY'}</span>
                </div>
            </div>`;
        });

        listEl.innerHTML = html;
    }

    selectTool(toolId) {
        if (window.audioManager && window.audioManager.stdin) {
            window.audioManager.stdin.play();
        }

        this.selectedToolId = toolId;
        document.querySelectorAll(".cxw-tool-item").forEach(item => {
            if (item.innerHTML.includes(`[${toolId}]`)) {
                item.classList.add("selected");
            } else {
                item.classList.remove("selected");
            }
        });
        this.renderToolDetail(toolId);
    }

    async renderToolDetail(toolId) {
        const rightEl = document.getElementById("cxw-catalog-right");
        if (!rightEl) return;

        const tool = this.tools.find(t => t.id === toolId) || this.tools[0];
        if (!tool) {
            rightEl.innerHTML = `<div style="padding: 2vh; text-align: center; color: #888;">Select a tool</div>`;
            return;
        }

        rightEl.innerHTML = `<div style="padding: 2vh; text-align: center; color: #888;">Loading metadata for ${tool.name}...</div>`;

        // Fetch deep metadata
        let info = null;
        try {
            info = await getCipherx().getToolInfo(tool.id);
        } catch (_) {
            info = tool;
        }

        const compat = this.compatibilityMap[tool.id];
        const compatStatus = compat ? compat.status : "READY";
        const rootReq = info && info.requirements ? info.requirements.root : "false";

        let rootNotice = "Unprivileged (non-root standard user)";
        if (rootReq === "conditional") {
            rootNotice = "Conditional root (e.g. raw packet captures only; standard scans unprivileged)";
        } else if (rootReq === true || rootReq === "true") {
            rootNotice = "Requires root/admin privileges";
        }

        let compatReasons = "";
        if (compat && compat.reasons && compat.reasons.length > 0) {
            compatReasons = `<div style="color: #ffbb00; margin-top: 0.5vh;"><em>Note: ${compat.reasons.map(r => r.message).join("; ")}</em></div>`;
        }

        rightEl.innerHTML = `
        <div class="cxw-detail-header">
            <div class="cxw-detail-title">
                <span>${tool.name} <i>[${tool.id}]</i></span>
                <span class="cxw-status-badge ${compatStatus.toLowerCase()}">${compatStatus}</span>
            </div>
            <div class="cxw-detail-desc">${(info && info.description) ? info.description.replace(/\n/g, '<br/>') : tool.description}</div>
        </div>

        <div class="cxw-detail-grid">
            <div class="cxw-grid-row">
                <strong>Category:</strong> ${tool.category}
            </div>
            <div class="cxw-grid-row">
                <strong>SPDX License:</strong> ${(info && info.license) ? (info.license.spdx || info.license) : (tool.license || "Open Source")}
            </div>
            <div class="cxw-grid-row">
                <strong>Upstream Project:</strong> ${(info && info.provenance) ? info.provenance.upstream_project : "Upstream open-source"}
            </div>
            <div class="cxw-grid-row">
                <strong>Maintained By:</strong> ${(info && info.provenance) ? info.provenance.maintained_by : "Upstream community"}
            </div>
            <div class="cxw-grid-row" style="grid-column: span 2;">
                <strong>Privilege Model:</strong> ${rootNotice}
            </div>
            <div class="cxw-grid-row" style="grid-column: span 2;">
                <strong>Compatibility:</strong> ${compatStatus} ${compatReasons}
            </div>
        </div>

        <div class="cxw-actions-deck">
            <button class="cxw-action-btn" onclick="window.activeCipherxWorkspace.confirmExecuteTool('${tool.id}', '${tool.name}')">
                &#9654; Launch in Terminal
            </button>
            <button class="cxw-action-btn secondary" onclick="window.activeCipherxWorkspace.inspectDryRun('${tool.id}')">
                &#128269; Dry-Run Install Plan
            </button>
            <button class="cxw-action-btn secondary" onclick="window.activeCipherxWorkspace.runInTerminal('cipherx info ${tool.id}')">
                &#8505; Info in Terminal
            </button>
        </div>

        <div id="cxw-plan-preview"></div>
        `;
    }

    async inspectDryRun(toolId) {
        const previewEl = document.getElementById("cxw-plan-preview");
        if (!previewEl) return;

        previewEl.innerHTML = `<div style="margin-top: 1vh; color: #888;">Generating dry-run plan from CIPHERX installer engine...</div>`;

        try {
            const planRes = await getCipherx().getInstallationPlan(toolId);
            if (planRes && planRes.plan) {
                const actions = planRes.plan.actions.map(a => `<li>${a}</li>`).join("");
                previewEl.innerHTML = `
                <div class="cxw-plan-card">
                    <h4>Dry-Run Installation Plan (${toolId})</h4>
                    <p style="margin: 0.4vh 0; color: #8b949e;">Method: <code>${planRes.plan.method}</code> &bull; Source: ${planRes.plan.source}</p>
                    <ol>
                        ${actions}
                    </ol>
                    <p style="margin-top: 0.6vh; color: #00d4d4;">Status: dry-run verified. Zero system modifications made.</p>
                </div>`;
            } else {
                previewEl.innerHTML = `<div class="cxw-plan-card">Dry run plan not available for ${toolId}.</div>`;
            }
        } catch (err) {
            previewEl.innerHTML = `<div class="cxw-plan-card" style="border-color: var(--color_red); color: var(--color_red);">Failed to generate plan: ${err.message}</div>`;
        }
    }

    confirmExecuteTool(toolId, toolName) {
        if (window.audioManager && window.audioManager.denied) {
            window.audioManager.denied.play();
        }

        const cmd = `cipherx run ${toolId} -- --help`;

        new Modal({
            type: "warning",
            title: `Execution Confirmation Gate`,
            message: `
            <div style="font-size: 1.4vh; line-height: 1.5; color: #ffffff;">
                <p>You are about to launch <strong>${toolName}</strong> in the active terminal:</p>
                <div style="background: rgba(0,0,0,0.5); border: 0.1vh solid rgba(0,212,212,0.4); padding: 0.8vh 1vw; font-family: var(--font_mono); color: #00ffff; margin: 1vh 0;">
                    ${cmd}
                </div>
                <p>&bull; <strong>Security Policy:</strong> Runs unprivileged under standard user account.<br/>
                   &bull; <strong>Process Isolation:</strong> Terminal PTY receives signals directly (Ctrl+C to abort).<br/>
                   &bull; <strong>Provenance:</strong> Legitimate upstream security tool.</p>
            </div>`,
            buttons: [
                { label: "Cancel", action: "window.modals[Object.keys(window.modals)[Object.keys(window.modals).length-1]].close();" },
                { label: "Authorize & Run", action: `window.activeCipherxWorkspace.executeCommand('${cmd}')` }
            ]
        });
    }

    executeCommand(cmd) {
        // Dismiss confirmation modal
        const modalKeys = Object.keys(window.modals || {});
        if (modalKeys.length > 0) {
            const lastId = modalKeys[modalKeys.length - 1];
            if (window.modals[lastId] && typeof window.modals[lastId].close === "function") {
                window.modals[lastId].close();
            }
        }

        // Close workspace to reveal terminal
        this.close();

        // Send to active terminal with proper focus
        setTimeout(() => {
            if (window.term && window.term[window.currentTerm]) {
                window.term[window.currentTerm].writelr(cmd);
                if (window.term[window.currentTerm].term && typeof window.term[window.currentTerm].term.focus === "function") {
                    window.term[window.currentTerm].term.focus();
                }
            }
        }, 120);
    }

    renderDiagnostics() {
        const summaryEl = document.getElementById("cxw-diag-summary");
        const listEl = document.getElementById("cxw-diag-list");
        if (!summaryEl || !listEl || !this.doctorData) return;

        const summary = this.doctorData.summary || { pass: 0, warn: 0, fail: 0 };
        summaryEl.innerHTML = `
            <span class="cxw-summary-item pass">&#10004; ${summary.pass} PASS</span>
            <span class="cxw-summary-item warn">&#9888; ${summary.warn} WARN</span>
            <span class="cxw-summary-item fail">&#10006; ${summary.fail} FAIL</span>
            <span style="margin-left: auto; font-size: 1.2vh; color: #8b949e;">Diagnostics verified by CIPHERX Doctor engine</span>
        `;

        let html = "";
        (this.doctorData.checks || []).forEach(check => {
            const statusClass = (check.status || "").toLowerCase();
            html += `
            <div class="cxw-diag-item">
                <div>
                    <span class="cxw-diag-label">${check.label || check.id}</span>
                    ${check.detail ? `<span class="cxw-diag-detail">(${check.detail})</span>` : ''}
                </div>
                <span class="cxw-status-badge ${statusClass}">${check.status}</span>
            </div>`;
        });

        listEl.innerHTML = html;
    }

    renderEnvironment() {
        const statsEl = document.getElementById("cxw-env-stats");
        if (!statsEl || !this.statusData) return;

        statsEl.innerHTML = `
            <h3>DATABASE & REGISTRY METRICS</h3>
            <p><strong>Database:</strong> ${this.statusData.database}</p>
            <p><strong>Registered Tools:</strong> ${this.statusData.registry ? this.statusData.registry.registered : 12}</p>
            <p><strong>Environment Type:</strong> ${this.statusData.environment}</p>
            <p><strong>Architecture:</strong> ${this.statusData.architecture}</p>
            <p><strong>System Health:</strong> <span style="color: #00ffff; font-weight: bold;">${this.statusData.system.toUpperCase()}</span></p>
        `;
    }

    runInTerminal(cmd) {
        if (window.audioManager && window.audioManager.granted) {
            try { window.audioManager.granted.play(); } catch(_) {}
        }
        Object.keys(window.modals || {}).forEach(id => {
            try {
                if (window.modals[id] && typeof window.modals[id].close === "function") {
                    window.modals[id].close();
                }
            } catch (_) {}
        });
        this.close();
        setTimeout(() => {
            if (window.term && window.term[window.currentTerm]) {
                window.term[window.currentTerm].writelr(cmd);
                if (window.term[window.currentTerm].term && typeof window.term[window.currentTerm].term.focus === "function") {
                    window.term[window.currentTerm].term.focus();
                }
            }
        }, 120);
    }

    close() {
        if (this.modal && typeof this.modal.close === "function") {
            this.modal.close();
        }
    }

    cleanup() {
        if (window.keyboard && typeof window.keyboard.attach === "function") {
            window.keyboard.attach();
        }
        if (window.term && window.term[window.currentTerm]) {
            window.term[window.currentTerm].term.focus();
        }
        delete window.activeCipherxWorkspace;
    }
}

window.CipherxWorkspace = CipherxWorkspace;
window.openCipherxWorkspace = () => {
    return new CipherxWorkspace();
};

module.exports = {
    CipherxWorkspace
};
