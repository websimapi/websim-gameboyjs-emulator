export class UnimplementedException {
    constructor(message, fatal) {
        this.message = message;
        this.name = UnimplementedException;
        if (fatal === undefined) {
            fatal = true;
        }
        this.fatal = fatal;
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.UnimplementedException = UnimplementedException;
window.GameboyJS = GameboyJS;

