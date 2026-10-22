class RAMwatcher {
    constructor(parentId) {
        if (!parentId) throw "Missing parameters";

        // Create DOM
        this.parent = document.getElementById(parentId);
        let modExtContainer = document.createElement("div");
        let ramwatcherDOM = `<div id="mod_ramwatcher_inner">
                <h1>MEMORY<i id="mod_ramwatcher_info"></i></h1>
                <div id="mod_ramwatcher_pointmap">`;

        for (var i = 0; i < 440; i++) {
            ramwatcherDOM += `<div class="mod_ramwatcher_point free"></div>`;
        }

        ramwatcherDOM += `</div>
                <div id="mod_ramwatcher_swapcontainer">
                    <h1>SWAP</h1>
                    <progress id="mod_ramwatcher_swapbar" max="100" value="0"></progress>
                    <h3 id="mod_ramwatcher_swaptext">0.0 GiB</h3>
                </div>
        </div>`;

        modExtContainer.innerHTML = ramwatcherDOM;
        modExtContainer.setAttribute("id", "mod_ramwatcher");
        this.parent.append(modExtContainer);

        this.points = Array.from(document.querySelectorAll("div.mod_ramwatcher_point"));
        this.shuffleArray(this.points);

        // Init updaters
        this.currentlyUpdating = false;
        this.updateInfo();
        this.infoUpdater = setInterval(() => {
            this.updateInfo();
        }, 1500);
    }
    updateInfo() {
        if (this.currentlyUpdating) return;
        this.currentlyUpdating = true;
        window.si.mem().then(data => {
            try {
                if (!data || !data.total) return;

                let total = data.total || 1;
                let activeBytes = (typeof data.active === "number") ? data.active : (data.used || 0);
                let availableBytes = (typeof data.available === "number") ? data.available : (data.free || 0);

                // Convert the data for the 440-points grid
                let active = Math.min(440, Math.max(0, Math.round((440 * activeBytes) / total)));
                let available = Math.min(440 - active, Math.max(0, Math.round((440 * (availableBytes - (data.free || 0))) / total)));

                // Update grid
                this.points.slice(0, active).forEach(domPoint => {
                    if (domPoint && domPoint.getAttribute("class") !== "mod_ramwatcher_point active") {
                        domPoint.setAttribute("class", "mod_ramwatcher_point active");
                    }
                });
                this.points.slice(active, active+available).forEach(domPoint => {
                    if (domPoint && domPoint.getAttribute("class") !== "mod_ramwatcher_point available") {
                        domPoint.setAttribute("class", "mod_ramwatcher_point available");
                    }
                });
                this.points.slice(active+available, this.points.length).forEach(domPoint => {
                    if (domPoint && domPoint.getAttribute("class") !== "mod_ramwatcher_point free") {
                        domPoint.setAttribute("class", "mod_ramwatcher_point free");
                    }
                });

                // Update info text
                let totalGiB = Math.round((total / 1073742000) * 10) / 10;
                let usedGiB = Math.round((activeBytes / 1073742000) * 10) / 10;
                let infoEl = document.getElementById("mod_ramwatcher_info");
                if (infoEl) infoEl.innerText = `USING ${usedGiB} OUT OF ${totalGiB} GiB`;

                // Update swap indicator
                let swapBar = document.getElementById("mod_ramwatcher_swapbar");
                let swapText = document.getElementById("mod_ramwatcher_swaptext");
                if (swapBar && swapText) {
                    let swapTotal = data.swaptotal || 0;
                    let swapUsed = data.swapused || 0;
                    if (swapTotal > 0) {
                        swapBar.value = Math.round((swapUsed / swapTotal) * 100);
                        swapText.innerText = (Math.round((swapUsed / 1073742000) * 10) / 10) + " GiB";
                    } else {
                        swapBar.value = 0;
                        swapText.innerText = "0.0 GiB";
                    }
                }
            } finally {
                this.currentlyUpdating = false;
            }
        }).catch(() => {
            this.currentlyUpdating = false;
        });
    }
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            let j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
}

module.exports = {
    RAMwatcher
};
