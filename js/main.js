// Initialize the global GameboyJS namespace
window.GameboyJS = window.GameboyJS || {};

// Import all necessary components
import { CPU } from './cpu.js';
import { Screen } from './screen.js';
import { GPU } from './gpu.js';
import { Input } from './input.js';
import { Keyboard } from './keyboard.js';
import { Rom } from './rom.js';
import { RomFileReader } from './romfilereader.js';
import { RomDropFileReader } from './romdropfilereader.js';
import { Gameboy } from './gameboy.js';
import { Util } from './util.js';
import { loadboot } from './boot.js';
import { cpuOps } from './cpuops.js';
import { Memory } from './memory.js';
import { Timer } from './timer.js';
import { APU } from './apu.js';
import { Channel1 } from './channel1.js';
import { Channel3 } from './channel3.js';
import { Channel4 } from './channel4.js';
import { UnimplementedException } from './exceptions.js';
import { MBC } from './mbc.js';
import { ExtRam } from './extram.js';

// Import opcode maps
import { map as opcodeMap, cbmap as opcodeCbmap } from './opcodemaps.js';

// Add opcodes to GameboyJS namespace
window.GameboyJS.opcodeMap = opcodeMap;
window.GameboyJS.opcodeCbmap = opcodeCbmap;
window.GameboyJS.cpuOps = cpuOps;

// Add debugging
function logNamespaceInit(name) {
    window.DebugLog && window.DebugLog.info(`Initialized ${name} module`);
}

// Add all imported components to the GameboyJS namespace
window.GameboyJS.CPU = CPU;
logNamespaceInit('CPU');
window.GameboyJS.Screen = Screen;
logNamespaceInit('Screen');
window.GameboyJS.GPU = GPU;
logNamespaceInit('GPU');
window.GameboyJS.Input = Input;
logNamespaceInit('Input');
window.GameboyJS.Keyboard = Keyboard;
logNamespaceInit('Keyboard');
window.GameboyJS.Rom = Rom;
logNamespaceInit('Rom');
window.GameboyJS.RomFileReader = RomFileReader;
logNamespaceInit('RomFileReader');
window.GameboyJS.RomDropFileReader = RomDropFileReader;
logNamespaceInit('RomDropFileReader');
window.GameboyJS.Gameboy = Gameboy;
logNamespaceInit('Gameboy');
window.GameboyJS.Util = Util;
logNamespaceInit('Util');
window.GameboyJS.loadboot = loadboot;
logNamespaceInit('Boot');
window.GameboyJS.Memory = Memory;
logNamespaceInit('Memory');
window.GameboyJS.Timer = Timer;
logNamespaceInit('Timer');
window.GameboyJS.APU = APU;
logNamespaceInit('APU');
window.GameboyJS.Channel1 = Channel1;
logNamespaceInit('Channel1');
window.GameboyJS.Channel3 = Channel3;
logNamespaceInit('Channel3');
window.GameboyJS.Channel4 = Channel4;
logNamespaceInit('Channel4');
window.GameboyJS.UnimplementedException = UnimplementedException;
logNamespaceInit('UnimplementedException');
window.GameboyJS.MBC = MBC;
logNamespaceInit('MBC');
window.GameboyJS.ExtRam = ExtRam;
logNamespaceInit('ExtRam');

window.DebugLog && window.DebugLog.info("GameboyJS namespace initialized with all modules");

// Initialize the emulator on page load
document.addEventListener('DOMContentLoaded', function() {
    window.DebugLog && window.DebugLog.info("DOM content loaded, initializing GameBoy emulator");

    const canvas = document.getElementById('screen');
    const fileInput = document.getElementById('file');
    const statusElement = document.getElementById('status');
    const gameContainer = document.getElementById('game-container');
    const errorElement = document.getElementById('error');
    const speedControl = document.getElementById('speed-control');
    const speedValue = document.getElementById('speed-value');
    const resetSpeedButton = document.getElementById('reset-speed');
    const pauseButton = document.getElementById('pause-button');
    
    let gameboy = null;
    
    // Set initial status
    if (statusElement) {
        statusElement.textContent = 'Select a ROM file to play';
    }
    
    try {
        window.DebugLog && window.DebugLog.info("Creating Gameboy instance");
        
        // Initialize Gameboy with both file input and drag-drop capabilities
        gameboy = new window.GameboyJS.Gameboy(canvas, {
            zoom: 2,
            romReaders: [
                new window.GameboyJS.RomFileReader(fileInput),
                new window.GameboyJS.RomDropFileReader(gameContainer)
            ]
        });
        
        // Expose gameboy for debugging
        window.exposeEmulator(gameboy);
        
        // Setup speed control
        speedControl.addEventListener('input', function() {
            const speed = parseFloat(this.value);
            speedValue.textContent = speed.toFixed(1) + '×';
            gameboy.setSpeedMultiplier(speed);
        });
        
        // Reset speed button
        resetSpeedButton.addEventListener('click', function() {
            speedControl.value = 1;
            speedValue.textContent = '1×';
            gameboy.setSpeedMultiplier(1);
        });
        
        // Pause/resume button
        pauseButton.addEventListener('click', function() {
            const isPaused = gameboy.isPaused;
            gameboy.pause(!isPaused);
            this.textContent = isPaused ? 'Pause' : 'Resume';
        });
        
        window.DebugLog && window.DebugLog.success("GameBoy emulator initialized successfully");
        
        // Make sure error is hidden initially
        if (errorElement) {
            errorElement.classList.add('hide');
        }
    } catch (e) {
        window.DebugLog && window.DebugLog.error("Error initializing GameBoy emulator", e);
        if (statusElement) {
            statusElement.textContent = 'Error initializing emulator';
        }
        if (errorElement) {
            errorElement.classList.remove('hide');
            errorElement.textContent = e.message || 'Failed to initialize the emulator';
        }
    }
});