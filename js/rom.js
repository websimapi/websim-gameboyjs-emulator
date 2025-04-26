export class Rom {
    constructor(gameboy, romReader) {
        this.gameboy = gameboy;
        if (window.DebugLog) window.DebugLog.info("Rom object created");
        if (romReader) {
            this.addReader(romReader);
        }
    }

    addReader(romReader) {
        if (window.DebugLog) window.DebugLog.info("Adding ROM reader to Rom object");
        var self = this;
        romReader.setCallback(function(data) {
            if (window.DebugLog) window.DebugLog.info("ROM data received from reader, validating...");
            
            if (!data) {
                if (window.DebugLog) window.DebugLog.error("ROM data is null or undefined");
                self.gameboy.error('No ROM data received.');
                return;
            }
            
            if (!validate(data)) {
                if (window.DebugLog) window.DebugLog.error("ROM validation failed");
                self.gameboy.error('The file is not a valid GameBoy ROM.');
                return;
            }
            
            if (window.DebugLog) window.DebugLog.success("ROM validated successfully");
            self.data = data;
            
            try {
                if (window.DebugLog) window.DebugLog.info("Starting ROM in gameboy");
                self.gameboy.startRom(self);
            } catch (error) {
                if (window.DebugLog) window.DebugLog.error("Error starting ROM", error);
                self.gameboy.error('Error starting ROM: ' + (error.message || 'Unknown error'));
            }
        });
    }
}

// Validate the checksum of the cartridge header
function validate(data) {
    if (!data || data.length < 0x150) {
        if (window.DebugLog) window.DebugLog.error("ROM data is invalid or incomplete");
        return false;
    }
    
    var hash = 0;
    for (var i = 0x134; i <= 0x14C; i++) {
        hash = hash - data[i] - 1;
    }
    
    const result = (hash & 0xFF) == data[0x14D];
    if (!result) {
        if (window.DebugLog) window.DebugLog.error("ROM checksum validation failed");
    }
    return result;
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Rom = Rom;
window.GameboyJS = GameboyJS;