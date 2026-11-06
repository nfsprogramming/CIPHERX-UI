class Cpuinfo {
    constructor(parentId) {
        if (!parentId) throw "Missing parameters";

        // Create initial DOM
        this.parent = document.getElementById(parentId);
        this.parent.innerHTML += `<div id="mod_cpuinfo">
        </div>`;
        this.container = document.getElementById("mod_cpuinfo");

        // Init Smoothie
        let TimeSeries = require("smoothie").TimeSeries;
        let SmoothieChart = require("smoothie").SmoothieChart;

        this.series = [];
        this.charts = [];
        window.si.cpu().then(data => {
            data = data || {};
            const coreCount = (typeof data.cores === "number" && data.cores > 0) ? data.cores : (require("os").cpus().length || 4);
            let divide = Math.max(1, Math.floor(coreCount/2));
            this.divide = divide;

            let mfg = data.manufacturer || "Intel";
            let brd = data.brand || "Processor";
            let cpuName = (mfg + " " + brd).replace(/\s+/g, ' ').trim();
            cpuName = cpuName.substr(0, 30);
            if (cpuName.lastIndexOf(" ") > 10) {
                cpuName = cpuName.substr(0, cpuName.lastIndexOf(" "));
            }

            let innercontainer = document.createElement("div");
            innercontainer.setAttribute("id", "mod_cpuinfo_innercontainer");
            innercontainer.innerHTML = `<h1>CPU USAGE<i>${cpuName}</i></h1>
                <div>
                    <h1># <em>1</em> - <em>${divide}</em><br>
                    <i id="mod_cpuinfo_usagecounter0">Avg. --%</i></h1>
                    <canvas id="mod_cpuinfo_canvas_0" height="60"></canvas>
                </div>
                <div>
                    <h1># <em>${divide+1}</em> - <em>${coreCount}</em><br>
                    <i id="mod_cpuinfo_usagecounter1">Avg. --%</i></h1>
                    <canvas id="mod_cpuinfo_canvas_1" height="60"></canvas>
                </div>
                <div>
                    <div>
                        <h1>${(process.platform === "win32") ? "CORES" : "TEMP"}<br>
                        <i id="mod_cpuinfo_temp">${(process.platform === "win32") ? coreCount : "--°C"}</i></h1>
                    </div>
                    <div>
                        <h1>SPD<br>
                        <i id="mod_cpuinfo_speed_min">${data.speed || "--"}GHz</i></h1>
                    </div>
                    <div>
                        <h1>MAX<br>
                        <i id="mod_cpuinfo_speed_max">${data.speedMax || data.speed || "--"}GHz</i></h1>
                    </div>
                    <div>
                        <h1>TASKS<br>
                        <i id="mod_cpuinfo_tasks">---</i></h1>
                    </div>
                </div>`;
            this.container.append(innercontainer);

            for (var i = 0; i < 2; i++) {
                this.charts.push(new SmoothieChart({
                    limitFPS: 30,
                    responsive: true,
                    millisPerPixel: 50,
                    grid:{
                        fillStyle:'transparent',
                        strokeStyle:'transparent',
                        verticalSections:0,
                        borderVisible:false
                    },
                    labels:{
                        disabled: true
                    },
                    yRangeFunction: () => {
                        return {min:0,max:100};
                    }
                }));
            }

            for (var i = 0; i < data.cores; i++) {
                // Create TimeSeries
                this.series.push(new TimeSeries());

                let serie = this.series[i];
                let options = {
                    lineWidth: 1.7,
                    strokeStyle: `rgb(${window.theme.r},${window.theme.g},${window.theme.b})`
                };

                if (i < divide) {
                    this.charts[0].addTimeSeries(serie, options);
                } else {
                    this.charts[1].addTimeSeries(serie, options);
                }
            }

            for (var i = 0; i < 2; i++) {
                this.charts[i].streamTo(document.getElementById(`mod_cpuinfo_canvas_${i}`), 500);
            }

            // Init updater
            this.updatingCPUload = false;
            this.updateCPUload();
            if (process.platform !== "win32") {this.updateCPUtemp();}
            this.updatingCPUspeed = false;
            this.updateCPUspeed();
            this.updatingCPUtasks = false;
            this.updateCPUtasks();
            this.loadUpdater = setInterval(() => {
                this.updateCPUload();
            }, 500);
            if (process.platform !== "win32") {
                this.tempUpdater = setInterval(() => {
                    this.updateCPUtemp();
                }, 2000);
            }
            this.speedUpdater = setInterval(() => {
                this.updateCPUspeed();
            }, 1000);
            this.tasksUpdater = setInterval(() => {
                this.updateCPUtasks();
            }, 5000);
        });
    }
    updateCPUload() {
        if (this.updatingCPUload) return;
        this.updatingCPUload = true;
        window.si.currentLoad().then(data => {
            try {
                if (!data || !data.cpus || !data.cpus.length || !this.series.length) {
                    return;
                }

                let average = [[], []];
                data.cpus.forEach((e, i) => {
                    if (this.series[i]) {
                        this.series[i].append(new Date().getTime(), e.load);
                    }

                    if (i < this.divide) {
                        average[0].push(e.load);
                    } else {
                        average[1].push(e.load);
                    }
                });
                average.forEach((stats, i) => {
                    if (stats.length === 0) return;
                    average[i] = Math.round(stats.reduce((a, b) => a + b, 0)/stats.length);

                    try {
                        let counterEl = document.getElementById(`mod_cpuinfo_usagecounter${i}`);
                        if (counterEl) counterEl.innerText = `Avg. ${average[i]}%`;
                    } catch(e) {
                        // Fail silently, DOM element is probably getting refreshed (new theme, etc)
                    }
                });
            } finally {
                this.updatingCPUload = false;
            }
        }).catch(() => {
            this.updatingCPUload = false;
        });
    }
    updateCPUtemp() {
        window.si.cpuTemperature().then(data => {
            try {
                let tempEl = document.getElementById("mod_cpuinfo_temp");
                if (tempEl && data && typeof data.max !== "undefined") {
                    tempEl.innerText = `${data.max}°C`;
                }
            } catch(e) {
                // See above notice
            }
        }).catch(() => {});
    }
    updateCPUspeed() {
        if (this.updatingCPUspeed) return;
        this.updatingCPUspeed = true;
        window.si.cpu().then(data => {
            try {
                if (data) {
                    let minEl = document.getElementById("mod_cpuinfo_speed_min");
                    let maxEl = document.getElementById("mod_cpuinfo_speed_max");
                    if (minEl) minEl.innerText = `${data.speed || "--"}GHz`;
                    if (maxEl) maxEl.innerText = `${data.speedMax || data.speed || "--"}GHz`;
                }
            } catch(e) {
                // See above notice
            } finally {
                this.updatingCPUspeed = false;
            }
        }).catch(() => {
            this.updatingCPUspeed = false;
        });
    }
    updateCPUtasks() {
        if (this.updatingCPUtasks) return;
        this.updatingCPUtasks = true;
        window.si.processes().then(data => {
            try {
                if (data && typeof data.all !== "undefined") {
                    let tasksEl = document.getElementById("mod_cpuinfo_tasks");
                    if (tasksEl) tasksEl.innerText = `${data.all}`;
                }
            } catch(e) {
                // See above notice
            } finally {
                this.updatingCPUtasks = false;
            }
        }).catch(() => {
            this.updatingCPUtasks = false;
        });
    }
}

module.exports = {
    Cpuinfo
};
