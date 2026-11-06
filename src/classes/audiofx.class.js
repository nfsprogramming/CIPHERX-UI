class AudioManager {
    constructor() {
        const path = require("path");
        const {Howl, Howler} = require("howler");

        if (window.settings && window.settings.audio !== false) {
            if (!window.settings.disableFeedbackAudio) {
                this.stdout = new Howl({
                    src: [path.join(__dirname, "assets", "audio", "stdout.wav")],
                    volume: 0.45
                });
                this.stdin = new Howl({
                    src: [path.join(__dirname, "assets", "audio", "stdin.wav")],
                    volume: 0.5
                });
                this.folder = new Howl({
                    src: [path.join(__dirname, "assets", "audio", "folder.wav")],
                    volume: 0.6
                });
                this.granted = new Howl({
                    src: [path.join(__dirname, "assets", "audio", "granted.wav")],
                    volume: 0.65
                });
            }
            this.keyboard = new Howl({
                src: [path.join(__dirname, "assets", "audio", "keyboard.wav")]
            });
            this.theme = new Howl({
                src: [path.join(__dirname, "assets", "audio", "theme.wav")]
            });
            this.expand = new Howl({
                src: [path.join(__dirname, "assets", "audio", "expand.wav")]
            });
            this.panels = new Howl({
                src: [path.join(__dirname, "assets", "audio", "panels.wav")]
            });
            this.scan = new Howl({
                src: [path.join(__dirname, "assets", "audio", "scan.wav")]
            });
            this.denied = new Howl({
                src: [path.join(__dirname, "assets", "audio", "denied.wav")]
            });
            this.info = new Howl({
                src: [path.join(__dirname, "assets", "audio", "info.wav")]
            });
            this.alarm = new Howl({
                src: [path.join(__dirname, "assets", "audio", "alarm.wav")]
            });
            this.error = new Howl({
                src: [path.join(__dirname, "assets", "audio", "error.wav")]
            });

            Howler.volume((typeof window.settings.audioVolume === "number") ? window.settings.audioVolume : 1.0);
        } else {
            Howler.volume(0.0);
        }

        // Return a proxy to avoid errors if sounds aren't loaded
        return new Proxy(this, {
            get: (target, sound) => {
                if (sound in target) {
                    return target[sound];
                } else {
                    return {
                        play: () => {return true;}
                    }
                }
            }
        });
    }
}

module.exports = {
    AudioManager
};
