/**
 * CIPHERX FIREWALL SHIELD — cinematic mock trace.
 *
 * A passive, auto-playing animation in the spirit of the spinning-earth
 * intro: a dominant wireframe globe at the center with tracked city nodes
 * and network links, satellites orbiting it, hex shield frames, a perimeter
 * wall where hostile traffic is dropped with sparks and shockwaves, a
 * starfield deep space, an oscilloscope threat waveform, and a subtitle
 * log. Nothing here touches a real firewall and nothing needs operating —
 * it runs like a looping title sequence. Purely a mock.
 *
 * Focal hierarchy (bold = the globe core, everything else recedes):
 *   1. globe + satellites + shield frames        (dominant)
 *   2. perimeter wall traffic + impacts          (mid ground)
 *   3. rings, grid, stars, tokens, waveform      (background)
 */

class FirewallSim {
    constructor() {
        if (document.getElementById("modal_firewall_sim")) return;

        if (window.keyboard && typeof window.keyboard.detach === "function") {
            window.keyboard.detach();
        }
        if (window.audioManager && window.audioManager.expand) {
            window.audioManager.expand.play();
        }

        // Theme colors resolved once (canvas cannot read CSS vars)
        const cs = getComputedStyle(document.documentElement);
        const num = (v) => parseInt((v || "0").trim(), 10) || 0;
        const r = num(cs.getPropertyValue("--color_r"));
        const g = num(cs.getPropertyValue("--color_g"));
        const b = num(cs.getPropertyValue("--color_b"));
        this.col = {
            accent: `rgb(${r},${g},${b})`,
            accentAlpha: (a) => `rgba(${r},${g},${b},${a})`,
            blood: (a) => `rgba(255,87,87,${a})`,
            warn: (a) => `rgba(255,209,102,${a})`,
            white: (a) => `rgba(255,255,255,${a})`
        };

        this.bornAt = FirewallSim.now();
        this.counters = { blocked: 0, passed: 0 };
        this.integrity = 100;
        this.threat = 0;
        this.signatures = 12;

        this.modal = new Modal({
            type: "custom",
            title: `CIPHERX // FIREWALL SHIELD <span class="fw-badge">MOCK TRACE · SIMULATION</span>`,
            html: `
            <div id="modal_firewall_sim">
                <div class="fw-stage">
                    <canvas id="fw-canvas"></canvas>
                    <div id="fw-alert"></div>
                    <div class="fw-hud">
                        <div class="fw-hud-top">
                            <div class="fw-hud-corner">
                                <p class="lab">SHIELD STATUS</p>
                                <p class="big fw-armed-active" id="fw-armed">&#9672; ARMED</p>
                                <p class="sub">PERIMETER INTEGRITY <span class="ok" id="fw-integ">100%</span></p>
                            </div>
                            <div class="fw-hud-corner" style="text-align:right;">
                                <p class="lab">DROPPED</p>
                                <p class="big blood" id="fw-blocked">0</p>
                                <p class="lab" style="margin-top:0.5vh;">PASSED</p>
                                <p class="big" id="fw-passed">0</p>
                            </div>
                        </div>
                        <div class="fw-stats">
                            <div class="fw-stat"><span class="k">SIGNATURES</span><span class="v" id="fw-sigs">12</span></div>
                            <div class="fw-stat"><span class="k">SCAN VECTORS</span><span class="v" id="fw-vectors">6</span></div>
                            <div class="fw-stat"><span class="k">INTERCEPT</span><span class="v" id="fw-rate">0%</span></div>
                            <div class="fw-stat"><span class="k">TRACE TIME</span><span class="v fw-clock" id="fw-clock">00:00</span></div>
                        </div>
                        <div class="fw-meters">
                            <p class="fw-meter-lab">RISK LEVEL</p>
                            <div class="fw-meter"><div class="fill" id="fw-risk"></div></div>
                            <p class="fw-meter-lab">THREAT FEED</p>
                            <div class="fw-meter"><div class="fill" id="fw-feed" style="width:40%;"></div></div>
                        </div>
                        <div class="fw-hud-bottom">
                            <p class="fw-tag">SIMULATION · NO REAL FIREWALL TOUCHED</p>
                            <div class="fw-sub" id="fw-log"></div>
                        </div>
                    </div>
                </div>
            </div>`,
            buttons: [
                { label: "Close Shield Console", action: "window.activeFirewallSim.close();" }
            ]
        }, () => { this.cleanup(); });

        window.activeFirewallSim = this;

        const tabEl = document.getElementById("shell_tab_firewall");
        if (tabEl) tabEl.setAttribute("class", "active");

        this.canvas = document.getElementById("fw-canvas");
        this.ctx = this.canvas.getContext("2d");
        this.$ = {
            blocked: document.getElementById("fw-blocked"),
            passed: document.getElementById("fw-passed"),
            integ: document.getElementById("fw-integ"),
            sigs: document.getElementById("fw-sigs"),
            vectors: document.getElementById("fw-vectors"),
            rate: document.getElementById("fw-rate"),
            clock: document.getElementById("fw-clock"),
            risk: document.getElementById("fw-risk"),
            feed: document.getElementById("fw-feed"),
            alert: document.getElementById("fw-alert"),
            log: document.getElementById("fw-log")
        };

        // --- Background stars (normalized coords, 3 parallax depths)
        this.stars = [];
        for (let i = 0; i < 110; i++) {
            this.stars.push({
                x: Math.random(), y: Math.random(),
                depth: 0.4 + Math.random() * 0.6,
                r: 0.5 + Math.random() * 1.1,
                phase: Math.random() * Math.PI * 2,
                tw: 0.0004 + Math.random() * 0.0011
            });
        }

        // --- Drifting hex data tokens (side lanes)
        this.tokens = [];
        for (let i = 0; i < 12; i++) {
            this.tokens.push({
                x: Math.random() < 0.5 ? 0.03 + Math.random() * 0.13 : 0.85 + Math.random() * 0.12,
                y: Math.random(),
                v: 0.00002 + Math.random() * 0.00004,
                txt: "0x" + (Math.random() * 0xFFFF | 0).toString(16).toUpperCase().padStart(4, "0")
            });
        }

        // --- Globe surface nodes (city grid points) + surveillance links
        this.nodes = [
            { lat: 40.7, lon: -74.0, name: "NYC" },
            { lat: 51.5, lon: -0.1, name: "LDN" },
            { lat: 35.7, lon: 139.7, name: "TYO" },
            { lat: -33.9, lon: 151.2, name: "SYD" },
            { lat: 37.8, lon: -122.4, name: "SFO" },
            { lat: 55.8, lon: 37.6, name: "MSK" },
            { lat: 1.4, lon: 103.8, name: "SGP" },
            { lat: -23.5, lon: -46.6, name: "SP" },
            { lat: 30.0, lon: 31.2, name: "CAI" },
            { lat: 19.1, lon: 72.9, name: "BOM" }
        ];
        this.links = [
            [0, 1], [1, 3], [2, 6], [4, 9], [5, 8], [0, 4]
        ];

        // --- Satellites orbiting the globe
        this.satellites = [
            { ang: 0.6, tilt: 0.45, speed: 0.00045, rScale: 1.22, hue: "accent", tag: "SAT-01" },
            { ang: 2.7, tilt: -0.35, speed: -0.00030, rScale: 1.38, hue: "white", tag: "SAT-02" },
            { ang: 4.9, tilt: 0.15, speed: 0.00024, rScale: 1.52, hue: "blood", tag: "SAT-03" },
            { ang: 1.4, tilt: -0.55, speed: 0.00036, rScale: 1.30, hue: "accent", tag: "SAT-04" }
        ];

        this.packets = [];
        this.sparks = [];
        this.flashes = [];
        this.shocks = [];
        this.sweepAng = 0;
        this.shieldRot = 0;
        this.psi = 0;             // globe rotation
        this.lastPacket = 0;
        this.lastScan = 0;
        this.nextLog = 0;
        this.lastSigTick = 0;
        this.raf = null;

        const subs = [
            "» perimeter handshakes verified",
            "» deep packet inspector armed",
            "» threat signature sync complete",
            "» honeynet sensors listening",
            "» geo-fence active · 214 zones",
            "» anomaly heuristics warmed up"
        ];
        this.baseSubs = subs;
        subs.forEach(s => this.pushSub(s, "", true));
        this.pushSub("» trace recording started", "ok", true);

        this.raf = requestAnimationFrame(() => this.loop());
    }

    /* ------------------------------------------------------------------
       Geometry
       ------------------------------------------------------------------ */
    metrics() {
        const w = this.canvas.clientWidth;
        const h = this.canvas.clientHeight;
        const dpr = window.devicePixelRatio || 1;
        const tw = Math.round(w * dpr);
        const th = Math.round(h * dpr);
        if (this.canvas.width !== tw || this.canvas.height !== th) {
            this.canvas.width = tw;
            this.canvas.height = th;
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        const minDim = Math.min(w, h);
        return { w, h, minDim, cx: w / 2, cy: h / 2 };
    }

    /* ------------------------------------------------------------------
       Traffic generation
       ------------------------------------------------------------------ */
    static HOSTILE_PREFIX = ["45.148.10.", "185.220.101.", "91.240.118.", "196.52.43."];
    static CLEAN_PREFIX = ["93.184.216.", "142.251.42.", "52.96.165.", "13.107.21.", "104.244.42."];

    static now() { return performance.now(); }

    spawn(now, opt = {}) {
        const { minDim } = this.metrics();
        const perimeter = minDim * 0.345;
        const hostile = opt.hostile !== undefined ? opt.hostile : Math.random() < 0.42;
        const ang = opt.ang !== undefined ? opt.ang : Math.random() * Math.PI * 2;
        const host = hostile
            ? FirewallSim.HOSTILE_PREFIX[Math.random() * 4 | 0] + (1 + (254 * Math.random() | 0))
            : FirewallSim.CLEAN_PREFIX[Math.random() * 5 | 0] + (1 + (254 * Math.random() | 0));
        const proto = Math.random() < 0.24 ? "UDP" : "TCP";
        const port = hostile
            ? [445, 135, 22, 3389, 139, 8080][Math.random() * 6 | 0]
            : [443, 80, 53, 4070][Math.random() * 4 | 0];
        this.packets.push({
            ang,
            dist: perimeter * (1.18 + Math.random() * 0.22),
            speed: minDim * 0.00024 * (0.8 + Math.random() * 0.5),
            hostile,
            host,
            proto,
            port,
            cross: false,
            born: now
        });
    }

    impact(p, perimeter, cx, cy) {
        const x = cx + Math.cos(p.ang) * perimeter;
        const y = cy + Math.sin(p.ang) * perimeter;
        if (p.hostile) {
            this.counters.blocked++;
            this.integrity = Math.max(91, this.integrity - 0.6);
            this.threat = Math.min(1, this.threat + 0.10);
            this.flashes.push({ ang: p.ang, born: FirewallSim.now() });
            this.shocks.push({ x, y, born: FirewallSim.now() });
            for (let i = 0; i < 8; i++) {
                const a = p.ang + (Math.random() - 0.5) * 1.4;
                const sp = 0.35 + Math.random() * 0.9;
                this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, born: FirewallSim.now() });
            }
            if (this.counters.blocked % 4 === 0) {
                this.pushSub(`» ${p.host}:${p.port} dropped · inbound ${p.proto}`, "blood");
            }
        } else {
            this.counters.passed++;
            p.cross = true;
        }
        this.$.blocked.textContent = this.counters.blocked;
        this.$.passed.textContent = this.counters.passed;
    }

    /* ------------------------------------------------------------------
       Render loop
       ------------------------------------------------------------------ */
    loop() {
        if (!this.canvas || !this.canvas.isConnected) return; // closed
        const now = FirewallSim.now();
        const dt = Math.min(48, now - (this.lastT || now));
        this.lastT = now;
        const reduced = window.settings && window.settings.reducedMotion;
        const mul = reduced ? 0.4 : 1;

        this.shieldRot += 0.0006 * dt * mul;
        this.psi += 0.00035 * dt * mul;      // globe spin
        this.threat = Math.max(0, this.threat - dt * 0.00012);
        this.integrity = Math.min(100, this.integrity + dt * 0.0005);

        const ctx = this.ctx;
        const { w, h, minDim, cx, cy } = this.metrics();
        const perimeter = minDim * 0.345;
        ctx.clearRect(0, 0, w, h);

        this.drawSpace(ctx, w, h, cx, cy, now, mul);
        this.drawGrid(ctx, w, h, cx, cy, minDim, now, mul, reduced);
        this.drawSweep(ctx, cx, cy, perimeter, mul, reduced);
        this.drawPerimeter(ctx, cx, cy, perimeter, now);
        this.drawTraffic(ctx, cx, cy, minDim, perimeter, now, dt, mul, reduced);
        this.drawCore(ctx, cx, cy, minDim, now, dt, mul, reduced);
        this.drawShocks(ctx);

        // Background drifting tokens + threat waveform
        if (!reduced) this.drawTokens(ctx, w, h, now, dt);
        this.drawWave(ctx, w, h, minDim, now);
        this.drawCornerMarks(ctx, w, h);

        this.updateDom(now);
        this.tickSubs(now);
        this.raf = requestAnimationFrame(() => this.loop());
    }

    /* ================================================================
       Layer 1 — deep space (faint)
       ================================================================ */
    drawSpace(ctx, w, h, cx, cy, now, mul) {
        // vignette
        const vg = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.22, cx, cy, Math.max(w, h) * 0.75);
        vg.addColorStop(0, this.col.accentAlpha(0.02));
        vg.addColorStop(1, "rgba(0,0,0,0.35)");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, w, h);

        // twinkling parallax stars
        const drift = now * 0.000012;
        this.stars.forEach(s => {
            const tw = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now * s.tw * 60 + s.phase));
            ctx.fillStyle = this.col.accentAlpha((0.10 + 0.30 * s.depth) * tw);
            const x = ((s.x + drift * s.depth) % 1) * w;
            const y = s.y * h;
            ctx.fillRect(x, y, s.r, s.r);
        });
    }

    /* ================================================================
       Layer 2 — polar grid, rings, degree labels (background)
       ================================================================ */
    drawGrid(ctx, w, h, cx, cy, minDim, now, mul, reduced) {
        // faint cartesian scanlines
        ctx.lineWidth = 1;
        ctx.strokeStyle = this.col.accentAlpha(0.04);
        const step = Math.max(38, minDim / 12);
        ctx.beginPath();
        for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
        for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
        ctx.stroke();

        // outer range rings
        [0.47, 0.40].forEach((f, i) => {
            ctx.strokeStyle = this.col.accentAlpha(i ? 0.09 : 0.07);
            ctx.beginPath(); ctx.arc(cx, cy, minDim * f, 0, Math.PI * 2); ctx.stroke();
        });

        // rotating tick crown
        this.sweepAng += 0.00022 * (mul || 1);
        ctx.strokeStyle = this.col.accentAlpha(0.13);
        ctx.beginPath();
        for (let i = 0; i < 72; i++) {
            const a = this.sweepAng + i * Math.PI * 2 / 72;
            ctx.moveTo(cx + Math.cos(a) * minDim * 0.435, cy + Math.sin(a) * minDim * 0.435);
            ctx.lineTo(cx + Math.cos(a) * minDim * 0.46, cy + Math.sin(a) * minDim * 0.46);
        }
        ctx.stroke();

        // degree labels every 30°
        ctx.fillStyle = this.col.accentAlpha(0.38);
        ctx.font = `${Math.max(8, minDim * 0.016)}px monospace`;
        for (let d = 0; d < 360; d += 30) {
            const a = (d - 90) * Math.PI / 180;
            const lx = cx + Math.cos(a) * minDim * 0.49;
            const ly = cy + Math.sin(a) * minDim * 0.49;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(d).padStart(3, "0"), lx, ly);
        }
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
    }

    /* ================================================================
       Radar sweep over the perimeter
       ================================================================ */
    drawSweep(ctx, cx, cy, perimeter, mul, reduced) {
        if (reduced) return;
        const wedge = 0.7;
        for (let i = 0; i < 10; i++) {
            const a0 = this.sweepAng - wedge + i * 0.02;
            ctx.strokeStyle = this.col.accentAlpha(0.045 * (1 - i / 10));
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, perimeter, a0, a0 + 0.02);
            ctx.stroke();
        }
        const sx = cx + Math.cos(this.sweepAng) * perimeter;
        const sy = cy + Math.sin(this.sweepAng) * perimeter;
        ctx.fillStyle = this.col.accentAlpha(0.85);
        ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    /* ================================================================
       Layer 3 — perimeter wall (mid ground)
       ================================================================ */
    drawPerimeter(ctx, cx, cy, perimeter, now) {
        // pulsing wall
        const pulse = 0.34 + 0.14 * Math.sin(now * 0.0028);
        ctx.strokeStyle = this.col.accentAlpha(pulse);
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, perimeter, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = this.col.accentAlpha(0.45);
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(cx, cy, perimeter + 6, 0, Math.PI * 2); ctx.stroke();

        // blocking-charge diamonds riding the wall
        for (let i = 0; i < 7; i++) {
            const a = now * 0.00028 + i * Math.PI * 2 / 7;
            const x = cx + Math.cos(a) * perimeter;
            const y = cy + Math.sin(a) * perimeter;
            ctx.fillStyle = this.col.accentAlpha(0.75);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(Math.PI / 4);
            ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
            ctx.restore();
        }

        // impact arc flashes
        this.flashes = this.flashes.filter(f => now - f.born < 480);
        this.flashes.forEach(f => {
            const k = 1 - (now - f.born) / 480;
            ctx.strokeStyle = this.col.blood(0.85 * k);
            ctx.lineWidth = 5.5;
            ctx.beginPath();
            ctx.arc(cx, cy, perimeter, f.ang - 0.3, f.ang + 0.3);
            ctx.stroke();
        });
    }

    /* ================================================================
       Layer 3b — inbound traffic
       ================================================================ */
    drawTraffic(ctx, cx, cy, minDim, perimeter, now, dt, mul, reduced) {
        // spawn cadence
        if (now - this.lastPacket > (reduced ? 420 : 170) + (Math.random() * 140 | 0)) {
            this.lastPacket = now;
            this.spawn(now);
        }

        // port-scan burst event
        if (now - this.lastScan > 9000 + Math.random() * 5000) {
            this.lastScan = now;
            this.reportScan();
            const baseAng = Math.random() * Math.PI * 2;
            for (let i = 0; i < 8; i++) {
                setTimeoutIfAlive(() => {
                    if (this.canvas && this.canvas.isConnected) {
                        this.spawn(FirewallSim.now(), { hostile: true, ang: baseAng + (Math.random() - 0.5) * 0.16 });
                    }
                }, i * 90);
            }
        }

        this.packets = this.packets.filter(p => !(now - p.born > 9000));
        ctx.lineWidth = 1.5;
        this.packets.forEach(p => {
            if (!p.cross && p.dist <= perimeter) {
                this.impact(p, perimeter, cx, cy);
                if (p.hostile) p.dead = true; // dropped at the wall
            }
            if (p.dead) return;
            if (p.cross) {
                p.dist -= p.speed * dt * mul * 1.4;
            } else {
                p.dist -= p.speed * dt * mul;
            }
            const x = cx + Math.cos(p.ang) * p.dist;
            const y = cy + Math.sin(p.ang) * p.dist;
            const fade = Math.min(1, (now - p.born) / 260);

            // trail streak
            if (!reduced) {
                const len = Math.min(34, p.speed * 90) + (p.hostile ? 10 : 0);
                ctx.strokeStyle = p.hostile ? this.col.blood(0.24 * fade) : this.col.accentAlpha(0.24 * fade);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(cx + Math.cos(p.ang) * (p.dist + len), cy + Math.sin(p.ang) * (p.dist + len));
                ctx.stroke();
            }

            // dot with halo
            ctx.globalAlpha = fade;
            ctx.fillStyle = p.hostile ? this.col.blood(0.14) : this.col.accentAlpha(0.14);
            ctx.beginPath(); ctx.arc(x, y, p.hostile ? 6.5 : 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = p.hostile ? this.col.blood(0.95) : this.col.accentAlpha(0.95);
            ctx.beginPath(); ctx.arc(x, y, p.hostile ? 2.6 : 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;

            // hostile targeting reticle
            if (p.hostile && !reduced) {
                const ra = now * 0.005;
                ctx.strokeStyle = this.col.blood(0.7);
                ctx.lineWidth = 1;
                const s = 7;
                for (let c = 0; c < 4; c++) {
                    const a0 = ra + c * Math.PI / 2;
                    for (const d of [0.12, 0.3]) {
                        ctx.beginPath();
                        ctx.moveTo(x + Math.cos(a0 + d) * s, y + Math.sin(a0 + d) * s);
                        ctx.lineTo(x + Math.cos(a0) * s, y + Math.sin(a0) * s);
                        ctx.stroke();
                    }
                }
            }

            // occasional deep-space host label
            if (!p.cross && p.dist > perimeter && Math.random() < 0.03) {
                ctx.fillStyle = p.hostile ? this.col.blood(0.65) : this.col.accentAlpha(0.65);
                ctx.font = `${Math.max(8, minDim * 0.014)}px monospace`;
                ctx.fillText(`${p.host.slice(0, 21)}:${p.port}`, x + 10, y + 3);
            }
        });
        this.packets = this.packets.filter(p => !p.dead && !(p.cross && p.dist <= minDim * 0.055));

        this.drawSparks(ctx);
    }

    drawSparks(ctx) {
        const now = FirewallSim.now();
        this.sparks = this.sparks.filter(s => now - s.born < 620);
        this.sparks.forEach(s => {
            const k = 1 - (now - s.born) / 620;
            ctx.strokeStyle = this.col.blood(0.8 * k);
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x + s.vx * 6, s.y + s.vy * 6);
            ctx.stroke();
        });
    }

    /* ================================================================
       Layer 4 — DOMINANT core: globe, nodes, links, shields, satellites
       ================================================================ */
    project(lat, lon) {
        const φ = lat * Math.PI / 180;
        const λ = lon * Math.PI / 180 + this.psi;
        return {
            x: Math.cos(φ) * Math.sin(λ),
            y: Math.sin(φ),
            z: Math.cos(φ) * Math.cos(λ),
            front: Math.cos(λ) > 0
        };
    }

    drawCore(ctx, cx, cy, minDim, now, dt, mul, reduced) {
        const gr = minDim * 0.185; // globe radius (the bold focal element)
        const rot = this.psi;

        // core glow
        const glow = ctx.createRadialGradient(cx, cy, gr * 0.1, cx, cy, gr * 1.9);
        glow.addColorStop(0, this.col.accentAlpha(0.16));
        glow.addColorStop(0.55, this.col.accentAlpha(0.05));
        glow.addColorStop(1, this.col.accentAlpha(0));
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(cx, cy, gr * 1.9, 0, Math.PI * 2); ctx.fill();

        // ---- segmented shield ring with running chevrons
        const sRing = gr * 1.70;
        const seg = 28, gap = 11;
        ctx.lineWidth = 2;
        for (let i = 0; i < seg; i++) {
            const a0 = rot * 0.7 + i * Math.PI * 2 / seg;
            const on = (i + (now * 0.002 | 0)) % 3 !== 0;
            ctx.strokeStyle = this.col.accentAlpha(on ? 0.5 : 0.15);
            ctx.beginPath();
            ctx.arc(cx, cy, sRing, a0, a0 + Math.PI * 2 / seg - Math.PI * 2 / seg * (gap / 360));
            ctx.stroke();
        }

        // ---- counter-rotating hex frames
        const hexp = (radius, aRot, alpha) => {
            ctx.strokeStyle = this.col.accentAlpha(alpha);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let k = 0; k <= 6; k++) {
                const a = aRot + k * Math.PI / 3;
                const px = cx + Math.cos(a) * radius;
                const py = cy + Math.sin(a) * radius * 0.96;
                k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            // corner nodes
            ctx.fillStyle = this.col.accentAlpha(alpha * 1.6);
            for (let k = 0; k < 6; k++) {
                const a = aRot + k * Math.PI / 3;
                ctx.fillRect(cx + Math.cos(a) * radius - 1.5, cy + Math.sin(a) * radius * 0.96 - 1.5, 3, 3);
            }
        };
        hexp(gr * 1.30, -now * 0.0004, 0.30);
        hexp(gr * 1.16, now * 0.00065, 0.42);

        // ---- globe sphere + limb
        ctx.strokeStyle = this.col.accentAlpha(0.9);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(cx, cy, gr, 0, Math.PI * 2); ctx.stroke();
        // atmospheric halo
        ctx.strokeStyle = this.col.accentAlpha(0.22);
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy, gr + 4, 0, Math.PI * 2); ctx.stroke();

        // ---- wireframe: longitudes + latitudes (orthographic)
        const sphereLine = (getPts, alpha) => {
            ctx.beginPath();
            let drawing = false;
            for (const [x, y, z] of getPts) {
                if (z > 0) {
                    const px = cx + x * gr;
                    const py = cy - y * gr;
                    drawing ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
                    drawing = true;
                } else {
                    drawing = false;
                }
            }
            ctx.stroke();
        };

        ctx.lineWidth = 1;
        // longitudes every 30°
        for (let L = 0; L < 180; L += 30) {
            const pts = [];
            for (let t = 0; t <= 24; t++) {
                const φ = -Math.PI / 2 + t / 24 * Math.PI;
                const λ = L * Math.PI / 180 + rot;
                pts.push([
                    Math.cos(φ) * Math.sin(λ) * 0.985,
                    Math.sin(φ) * 0.985,
                    Math.cos(φ) * Math.cos(λ) * 0.985
                ]);
            }
            ctx.strokeStyle = this.col.accentAlpha(0.28);
            sphereLine(pts, 0);
        }
        // latitudes every 30° (±60)
        for (let lat = -60; lat <= 60; lat += 30) {
            const φ = lat * Math.PI / 180;
            const front = [], back = [];
            for (let t = 0; t <= 40; t++) {
                const λ = t / 40 * Math.PI * 2 + rot;
                const pt = [
                    Math.cos(φ) * Math.sin(λ) * 0.985,
                    Math.sin(φ) * 0.985,
                    Math.cos(φ) * Math.cos(λ) * 0.985
                ];
                (pt[2] > 0 ? front : back).push(pt);
            }
            ctx.strokeStyle = this.col.accentAlpha(0.30);
            sphereLine(front, 0);
            ctx.strokeStyle = this.col.accentAlpha(0.08);
            sphereLine(back, 0);
        }

        // ---- tracked city nodes
        ctx.font = `${Math.max(8, minDim * 0.015)}px monospace`;
        this.nodes.forEach(n => {
            const pr = this.project(n.lat, n.lon);
            if (pr.z < 0.08) return;
            const x = cx + pr.x * gr * 0.985;
            const y = cy - pr.y * gr * 0.985;
            const k = pr.z;
            ctx.fillStyle = this.col.accentAlpha(0.4 + 0.55 * k);
            ctx.fillRect(x - 2, y - 2, 4, 4);
            ctx.strokeStyle = this.col.accentAlpha(0.35 * k);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, 7 + 3 * (1 - k), 0, Math.PI * 2);
            ctx.stroke();
            if (k > 0.7) {
                ctx.fillStyle = this.col.accentAlpha(0.55);
                ctx.fillText(n.name, x + 9, y - 6);
            }
        });

        // ---- live network links with traveling pulses
        this.links.forEach(([aIdx, bIdx], li) => {
            const A = this.project(this.nodes[aIdx].lat, this.nodes[aIdx].lon);
            const B = this.project(this.nodes[bIdx].lat, this.nodes[bIdx].lon);
            if (A.z < 0.12 || B.z < 0.12) return;
            const ax = cx + A.x * gr * 0.985, ay = cy - A.y * gr * 0.985;
            const bx = cx + B.x * gr * 0.985, by = cy - B.y * gr * 0.985;
            // outward-bulging control point
            const mx = (ax + bx) / 2 - cx, my = (ay + by) / 2 - cy;
            const mLen = Math.hypot(mx, my) || 1;
            const bulge = gr * (1.28 + 0.08 * Math.sin(now * 0.001 + li * 2));
            const qx = cx + mx / mLen * bulge;
            const qy = cy + my / mLen * bulge;
            ctx.strokeStyle = this.col.accentAlpha(0.34);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.quadraticCurveTo(qx, qy, bx, by);
            ctx.stroke();
            // traveling pulse
            if (!reduced) {
                const t = (now * 0.00028 + li * 0.37) % 1;
                const it = 1 - t;
                const px = it * it * ax + 2 * it * t * qx + t * t * bx;
                const py = it * it * ay + 2 * it * t * qy + t * t * by;
                ctx.fillStyle = this.col.white(0.9);
                ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = this.col.accentAlpha(0.3);
                ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
            }
        });

        // ---- shield blazon badge under the globe
        ctx.fillStyle = this.col.accentAlpha(0.8);
        ctx.font = `bold ${Math.max(9, gr * 0.12)}px monospace`;
        ctx.textAlign = "center";
        ctx.fillText("⬡ FW-SIM ⬡", cx, cy + gr * 2.3);
        ctx.textAlign = "left";

        // ---- orbiting satellites (the "earth + satellite" feel)
        this.satellites.forEach(s => {
            s.ang += s.speed * dt * mul;
            const rr = gr * s.rScale;
            const syr = rr * (0.42 + Math.abs(Math.sin(s.tilt)) * 0.2);
            // faint orbit ellipse
            ctx.strokeStyle = this.col.accentAlpha(0.13);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rr, syr, s.tilt, 0, Math.PI * 2);
            ctx.stroke();
            const x = cx + Math.cos(s.ang) * rr;
            const y = cy + Math.sin(s.ang) * syr;
            const col = s.hue === "blood" ? this.col.blood(0.95)
                : s.hue === "white" ? this.col.white(0.85)
                : this.col.accentAlpha(0.95);
            // satellite body: small diamond with solar panels
            ctx.save();
            ctx.translate(x, y);
            const pa = s.tilt;
            ctx.rotate(pa);
            ctx.fillStyle = col;
            ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
            ctx.globalAlpha = 0.5;
            ctx.fillRect(-7, -0.9, 4, 1.8);
            ctx.fillRect(3, -0.9, 4, 1.8);
            ctx.globalAlpha = 1;
            ctx.restore();
            // halo + tag
            ctx.strokeStyle = col.replace("0.9", "0.35").replace("0.8", "0.35");
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = col;
            ctx.font = `${Math.max(8, minDim * 0.014)}px monospace`;
            ctx.fillText(s.tag, x + 11, y - 5);
        });
    }

    /* ================================================================
       Impacts — expanding shockwave rings
       ================================================================ */
    drawShocks(ctx) {
        const now = FirewallSim.now();
        this.shocks = this.shocks.filter(s => now - s.born < 560);
        this.shocks.forEach(s => {
            const k = (now - s.born) / 560;
            ctx.strokeStyle = this.col.blood(0.5 * (1 - k));
            ctx.lineWidth = 2 - k;
            ctx.beginPath();
            ctx.arc(s.x, s.y, 4 + k * 26, 0, Math.PI * 2);
            ctx.stroke();
        });
    }

    /* ================================================================
       Layer 5 — drifting hex tokens (sides)
       ================================================================ */
    drawTokens(ctx, w, h, now, dt) {
        ctx.font = "10px monospace";
        this.tokens.forEach(t => {
            t.y -= t.v * dt;
            if (t.y < -0.04) { t.y = 1.04; t.txt = "0x" + (Math.random() * 0xFFFF | 0).toString(16).toUpperCase().padStart(4, "0"); }
            const blink = 0.55 + 0.45 * Math.sin(now * 0.003 + t.x * 40);
            ctx.fillStyle = this.col.accentAlpha(0.10 + 0.06 * blink);
            ctx.fillText(t.txt, t.x * w, t.y * h);
        });
    }

    /* ================================================================
       Threat waveform (oscilloscope, bottom-left)
       ================================================================ */
    drawWave(ctx, w, h, minDim, now) {
        const x0 = w * 0.035;
        const wv = w * 0.26;
        const y0 = h - minDim * 0.135;
        const amp = minDim * 0.045 * (0.35 + 0.65 * this.threat);
        // baseline
        ctx.strokeStyle = this.col.accentAlpha(0.18);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + wv, y0); ctx.stroke();
        // channel frame
        ctx.strokeStyle = this.col.accentAlpha(0.16);
        ctx.strokeRect(x0 - 6, y0 - minDim * 0.07, wv + 12, minDim * 0.09);
        // trace
        ctx.lineWidth = 1.6;
        const hot = this.threat > 0.25;
        ctx.strokeStyle = hot ? this.col.blood(0.4 + 0.5 * this.threat) : this.col.accentAlpha(0.75);
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
            const x = x0 + i / 60 * wv;
            const y = y0 - amp * (
                Math.sin(x * 0.045 + now * 0.02) * 0.5 +
                Math.sin(x * 0.013 - now * 0.007) * 0.5 +
                (Math.random() - 0.5) * 0.25 * this.threat
            );
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
        // waveform caption
        ctx.fillStyle = hot ? this.col.blood(0.8) : this.col.accentAlpha(0.6);
        ctx.font = `${Math.max(8, minDim * 0.014)}px monospace`;
        ctx.textAlign = "center";
        ctx.fillText(hot ? "THREAT SPIKE" : "SIGNAL NOMINAL", x0 + wv / 2, y0 - minDim * 0.075);
        ctx.textAlign = "left";
    }

    /* ================================================================
       Corner L-brackets
       ================================================================ */
    drawCornerMarks(ctx, w, h) {
        const s = 22, m = 10;
        ctx.strokeStyle = this.col.accentAlpha(0.35);
        ctx.lineWidth = 1;
        const marks = [
            [m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]
        ];
        marks.forEach(([x, y, dx, dy]) => {
            ctx.beginPath();
            ctx.moveTo(x + dx * s, y);
            ctx.lineTo(x, y);
            ctx.lineTo(x, y + dy * s);
            ctx.stroke();
        });
    }

    /* ================================================================
       DOM sync
       ================================================================ */
    updateDom(now) {
        const el = this.$;
        if (!el.integ) return;
        el.integ.textContent = Math.round(this.integrity) + "%";
        el.integ.className = this.integrity < 97 ? "bad" : "ok";

        // risk meter (threat + integrity damage) + feed traffic meter
        const risk = Math.round(26 + this.threat * 58 + (100 - this.integrity) * 0.9);
        el.risk.style.width = Math.min(96, risk) + "%";
        const feed = 34 + Math.min(40, Math.round(this.packets.length * 2.4));
        el.feed.style.width = feed + "%";

        const total = this.counters.blocked + this.counters.passed;
        el.rate.textContent = total ? Math.round(this.counters.blocked / total * 100) + "%" : "0%";

        // signatures slow walk
        if (now - this.lastSigTick > 2600) {
            this.lastSigTick = now;
            this.signatures = Math.max(4, Math.min(24, this.signatures + (Math.random() < 0.4 ? 1 : -1)));
            el.sigs.textContent = this.signatures;
            el.vectors.textContent = 4 + (Math.random() * 5 | 0);
        }

        // trace clock
        const sec = Math.round((now - this.bornAt) / 1000);
        const mm = String(sec / 60 | 0).padStart(2, "0");
        const ss = String(sec % 60).padStart(2, "0");
        el.clock.textContent = `${mm}:${ss}`;
    }

    reportScan() {
        this.pushSub("» port-scan detected — inbound swarm suppressed", "blood");
        this.integrity = Math.max(90, this.integrity - 1.6);
        this.threat = 1;
        // red edge flash
        const alertEl = this.$.alert;
        if (alertEl) {
            alertEl.classList.add("on");
            setTimeoutIfAlive(() => alertEl.classList.remove("on"), 850);
        }
    }

    tickSubs(now) {
        if (now > this.nextLog) {
            this.nextLog = now + 2600 + Math.random() * 2200;
            const roll = Math.random();
            if (roll < 0.38) {
                this.pushSub(this.baseSubs[Math.random() * this.baseSubs.length | 0], "");
            } else if (roll < 0.68) {
                this.pushSub(`» dropped total ${this.counters.blocked} · passed ${this.counters.passed}`, "ok");
            } else {
                this.pushSub(`» geo nodes online: ${this.nodes.filter(n => this.project(n.lat, n.lon).z > 0.15).length}/10`, "");
            }
        }
    }

    /* ------------------------------------------------------------------
       Subtitles
       ------------------------------------------------------------------ */
    pushSub(text, kind) {
        const log = this.$ && this.$.log ? this.$.log : document.getElementById("fw-log");
        if (!log) return;
        const line = document.createElement("p");
        line.className = `fw-sub-line ${kind || ""}`.trim();
        line.textContent = text;
        log.appendChild(line);
        const kids = [...log.children];
        kids.forEach(k => k.classList.remove("latest", "older"));
        kids.forEach((k, i) => k.classList.add(i >= kids.length - 1 ? "latest" : "older"));
        while (log.children.length > 3) log.firstChild.remove();
    }

    /* ------------------------------------------------------------------
       Lifecycle
       ------------------------------------------------------------------ */
    close() {
        if (this.modal && typeof this.modal.close === "function") {
            this.modal.close();
        }
    }

    cleanup() {
        const tabEl = document.getElementById("shell_tab_firewall");
        if (tabEl) tabEl.removeAttribute("class");
        if (this.raf) cancelAnimationFrame(this.raf);
        this.canvas = null;
        if (window.keyboard && typeof window.keyboard.attach === "function") {
            window.keyboard.attach();
        }
        if (window.term && window.term[window.currentTerm]) {
            window.term[window.currentTerm].term.focus();
        }
        window.activeFirewallSim = null;
        delete window.activeFirewallSim;
    }
}

// Deferred action that survives close mid-flight
function setTimeoutIfAlive(fn, ms) {
    setTimeout(() => {
        try { fn(); } catch (e) { /* closed */ }
    }, ms);
}

window.FirewallSim = FirewallSim;
window.openFirewallSim = () => {
    if (window.activeFirewallSim) return window.activeFirewallSim.close();
    return new FirewallSim();
};
