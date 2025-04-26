export class Keyboard {
    constructor() {}

    // Initialize the keyboard listeners and set up the callbacks
    // for button press / release
    init(onPress, onRelease) {
        this.onPress = onPress;
        this.onRelease = onRelease;

        var self = this;
        document.addEventListener('keydown', function(e) {
            self.managePress(e.keyCode);
        });
        document.addEventListener('keyup', function(e) {
            self.manageRelease(e.keyCode);
        });
    }

    managePress(keycode) {
        var key = this.translateKey(keycode);
        if (key) {
            this.onPress(key);
        }
    }

    manageRelease(keycode) {
        var key = this.translateKey(keycode);
        if (key) {
            this.onRelease(key);
        }
    }

    // Transform a keyboard keycode into a key of the Input.keys object
    translateKey(keycode) {
        var key = null;
        switch (keycode) {
            case 71: // G
                key = 'A';
                break;
            case 66: // B
                key = 'B';
                break;
            case 72: // H
                key = 'START';
                break;
            case 78: // N
                key = 'SELECT';
                break;
            case 37: // left
                key = 'LEFT';
                break;
            case 38: // up
                key = 'UP';
                break;
            case 39: // right
                key = 'RIGHT';
                break;
            case 40: // down
                key = 'DOWN';
                break;
        }

        return key;
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Keyboard = Keyboard;
window.GameboyJS = GameboyJS;

