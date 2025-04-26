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
            console.log('ROM loaded successfully:', data.length, 'bytes');
            self.gameboy.startRom(self);
        });
    }
}

// Validate the checksum of the cartridge header
function validate(data) {
    if (!data || data.length < 0x150) {
        console.error('ROM data is invalid or incomplete');
        return false;
    }
    
    var hash = 0;
    for (var i = 0x134; i <= 0x14C; i++) {
        hash = hash - data[i] - 1;
    }
    
    const result = (hash & 0xFF) == data[0x14D];
    if (!result) {
        console.error('ROM checksum validation failed');
    }
    return result;
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Rom = Rom;
window.GameboyJS = GameboyJS;