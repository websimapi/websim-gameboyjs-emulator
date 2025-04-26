import { CPU } from './cpu.js';
import { Screen } from './screen.js';
import { GPU } from './gpu.js';
import { Input } from './input.js';
import { Keyboard } from './keyboard.js';
import { Rom } from './rom.js';
import { RomFileReader } from './romfilereader.js';
import { UnimplementedException } from './exceptions.js';

const defaultOptions = {
    pad: {class: Keyboard, mapping: null},
    zoom: 1,
    romReaders: [],
    statusContainerId: 'status',
    gameNameContainerId: 'game-name',
    errorContainerId: 'error',
    speedMultiplier: 1
};

export class Gameboy {
    constructor(canvas, options) {
        if (window.DebugLog) window.DebugLog.info("Initializing Gameboy with options", options);
        
        options = options || {};
        this.options = Object.assign({}, defaultOptions, options);
        this.speedMultiplier = this.options.speedMultiplier;

        try {
            var cpu = new CPU(this);
            if (window.DebugLog) window.DebugLog.info("CPU created");
            
            var screen = new Screen(canvas, this.options.zoom);
            if (window.DebugLog) window.DebugLog.info("Screen created");
            
            var gpu = new GPU(screen, cpu);
            if (window.DebugLog) window.DebugLog.info("GPU created");
            
            cpu.gpu = gpu;

            var pad = new this.options.pad.class(this.options.pad.mapping);
            if (window.DebugLog) window.DebugLog.info("Pad created");
            
            var input = new Input(cpu, pad);
            if (window.DebugLog) window.DebugLog.info("Input created");
            
            cpu.input = input;

            this.cpu = cpu;
            this.screen = screen;
            this.input = input;
            this.pad = pad;
            this.isPaused = false;

            this.createRom(this.options.romReaders);

            this.statusContainer = document.getElementById(this.options.statusContainerId) || document.createElement('div');
            this.gameNameContainer = document.getElementById(this.options.gameNameContainerId) || document.createElement('div');
            this.errorContainer = document.getElementById(this.options.errorContainerId) || document.createElement('div');
            
            if (window.DebugLog) window.DebugLog.success("Gameboy instance fully initialized");
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error in Gameboy constructor", error);
            throw error;
        }
    }

    // Create the ROM object and bind one or more readers
    createRom(readers) {
        try {
            if (window.DebugLog) window.DebugLog.info("Creating Rom with readers: " + readers.length);
            
            this.rom = new Rom(this);  
            if (readers.length == 0) {
                // add the default rom reader
                if (window.DebugLog) window.DebugLog.info("No readers provided, creating default RomFileReader");
                var romReader = new RomFileReader();
                this.rom.addReader(romReader);
            } else {
                for (var i in readers) {
                    if (readers.hasOwnProperty(i)) {
                        if (window.DebugLog) window.DebugLog.info("Adding reader at index " + i);
                        this.rom.addReader(readers[i]);
                    }
                }
            }
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error in createRom", error);
            throw error;
        }
    }

    startRom(rom) {
        try {
            if (window.DebugLog) window.DebugLog.info("Starting ROM");
            
            this.errorContainer.classList.add('hide');
            this.cpu.reset();
            
            if (window.DebugLog) window.DebugLog.info("Loading ROM data into CPU, data length: " + rom.data.length);
            this.cpu.loadRom(rom.data);
            
            const gameName = this.cpu.getGameName();
            if (window.DebugLog) window.DebugLog.info("Game name: " + gameName);
            
            this.setStatus('Game Running :');
            this.setGameName(gameName);
            
            if (window.DebugLog) window.DebugLog.info("Starting CPU execution");
            this.cpu.run();
            
            if (window.DebugLog) window.DebugLog.success("ROM started successfully");
        } catch (e) {
            if (window.DebugLog) window.DebugLog.error("Error in startRom", e);
            this.handleException(e);
        }
    }

    pause(value) {
        this.isPaused = value;
        if (value) {
            this.setStatus('Game Paused :');
            this.cpu.pause();
        } else {
            this.setStatus('Game Running :');
            this.cpu.unpause();
        }
    }

    error(message) {
        if (window.DebugLog) window.DebugLog.error("Gameboy error: " + message);
        this.setStatus('Error during execution');
        this.setError('An error occurred during execution: ' + message);
        this.cpu.stop();
    }

    setStatus(status) {
        this.statusContainer.innerHTML = status;
    }
    
    // Display an error message
    setError(message) {
        this.errorContainer.classList.remove('hide');
        this.errorContainer.innerHTML = message;
    }
    
    // Display the name of the game running
    setGameName(name) {
        this.gameNameContainer.innerHTML = name;
    }
    
    setSoundEnabled(value) {
        if (value) {
            this.cpu.apu.connect();
        } else {
            this.cpu.apu.disconnect();
        }
    }
    
    setScreenZoom(value) {
        this.screen.setPixelSize(value);
    }
    
    setSpeedMultiplier(value) {
        if (window.DebugLog) window.DebugLog.info("Setting speed multiplier to: " + value);
        this.speedMultiplier = value;
        this.cpu.setSpeedMultiplier(value);
        
        // Adjust audio playback rate if running
        if (this.cpu.apu) {
            this.cpu.apu.setPlaybackRate(value);
        }
    }
    
    getSpeedMultiplier() {
        return this.speedMultiplier;
    }
    
    handleException(e) {
        if (window.DebugLog) window.DebugLog.error("Exception in Gameboy", e);
        
        if (e instanceof UnimplementedException) {
            if (e.fatal) {
                this.error('This cartridge is not supported ('+ e.message +')');
            } else {
                console.error(e.message);
            }
        } else {
            this.error('Unhandled exception: ' + (e.message || e));
        }
    }
}

// Create namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Gameboy = Gameboy;
window.GameboyJS = GameboyJS;