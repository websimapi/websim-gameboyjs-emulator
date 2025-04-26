export class Screen {
    constructor(canvas, pixelSize) {
        this.context = canvas.getContext('2d');
        this.canvas = canvas;
        this.pixelSize = pixelSize || 1;
        this.initImageData();
    }

    static get colors() {
        return [
            0xFF,
            0xAA,
            0x55,
            0x00
        ];
    }

    static get physics() {
        return {
            WIDTH    : 160,
            HEIGHT   : 144,
            FREQUENCY: 60
        };
    }

    setPixelSize(pixelSize) {
        this.pixelSize = pixelSize;
        this.initImageData();
    }

    initImageData() {
        this.canvas.width = Screen.physics.WIDTH * this.pixelSize;
        this.canvas.height = Screen.physics.HEIGHT * this.pixelSize;
        this.imageData = this.context.createImageData(this.canvas.width, this.canvas.height);
    }

    clearScreen() {
        this.context.fillStyle = '#FFF';
        this.context.fillRect(0, 0, Screen.physics.WIDTH * this.pixelSize, Screen.physics.HEIGHT * this.pixelSize);
    }

    fillImageData(buffer) {
        for (var y = 0; y < Screen.physics.HEIGHT; y++) {
            for (var py = 0; py < this.pixelSize; py++) {
                var _y = y * this.pixelSize + py;
                for (var x = 0; x < Screen.physics.WIDTH; x++) {
                    for (var px = 0; px < this.pixelSize; px++) {
                        var offset = _y * this.canvas.width + (x * this.pixelSize + px);
                        var v = Screen.colors[buffer[y * Screen.physics.WIDTH + x]];
                        this.imageData.data[offset * 4] = v;
                        this.imageData.data[offset * 4 + 1] = v;
                        this.imageData.data[offset * 4 + 2] = v;
                        this.imageData.data[offset * 4 + 3] = 255;
                    }
                }
            }
        }
    }

    render(buffer) {
        this.fillImageData(buffer);
        this.context.putImageData(this.imageData, 0, 0);
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Screen = Screen;
window.GameboyJS = GameboyJS;

