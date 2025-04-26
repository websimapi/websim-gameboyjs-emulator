// This is the default buttons mapping for the Gamepad
// It's optimized for the XBOX pad
//
// Any other mapping can be provided as a constructor argument of the Gamepad object
// An alternative mapping should be an object with keys being the indexes
// of the gamepad buttons and values the normalized gameboy button names
const xboxMapping = {
    0: 'UP',
    1: 'DOWN',
    2: 'LEFT',
    3: 'RIGHT',
    4: 'START',
    5: 'SELECT',
    11: 'A',
    12: 'B'
};

export class Gamepad {
    constructor(mapping) {
        this.gamepad = null;
        this.state = {A:0,B:0,START:0,SELECT:0,LEFT:0,RIGHT:0,UP:0,DOWN:0};
        this.pullInterval = null;
        this.buttonMapping = mapping || xboxMapping;
    }

    // Initialize the keyboard listeners and set up the callbacks
    // for button press / release
    init(onPress, onRelease) {
        this.onPress = onPress;
        this.onRelease = onRelease;

        var self = this;
        window.addEventListener('gamepadconnected', function(e) {
            self.gamepad = e.gamepad;
            self.activatePull();
        });
        window.addEventListener('gamepaddisconnected', function(e) {
            self.gamepad = null;
            self.deactivatePull();
        });
    }

    activatePull() {
        this.deactivatePull();
        this.pullInterval = setInterval(this.pullState.bind(this), 100);
    }

    deactivatePull() {
        clearInterval(this.pullInterval);
    }

    // Check the state of the current gamepad in order to detect any press/release action
    pullState() {
        for (var index in this.buttonMapping) {
            var button = this.buttonMapping[index];
            var oldState = this.state[button];
            this.state[button] = this.gamepad.buttons[index].pressed;

            if (this.state[button] == 1 && oldState == 0) {
                this.managePress(button);
            } else if (this.state[button] == 0 && oldState == 1) {
                this.manageRelease(button);
            }
        }
    }

    managePress(key) {
        this.onPress(key);
    }

    manageRelease(key) {
        this.onRelease(key);
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Gamepad = Gamepad;
window.GameboyJS = GameboyJS;

