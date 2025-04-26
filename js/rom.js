export class Rom {
    constructor(gameboy, romReader) {
        this.gameboy = gameboy;
        if (romReader) {
            this.addReader(romReader);
        }
    }

    addReader(romReader) {
        var self = this;
        romReader.setCallback(function(data) {
            if (!validate(data)) {
                self.gameboy.error('The file is not a valid GameBoy ROM.');
                return;
            }
            self.data = data;
            self.gameboy.startRom(self);
        });
    }
}

// Validate the checksum of the cartridge header
function validate(data) {
    var hash = 0;
    for (var i = 0x134; i <= 0x14C; i++) {
        hash = hash - data[i] - 1;
    }
    return (hash & 0xFF) == data[0x14D];
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Rom = Rom;
window.GameboyJS = GameboyJS;

