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

// Add debugging
function logNamespaceInit(name) {
    window.DebugLog.info(`Initialized ${name} module`);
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

window.DebugLog.info("GameboyJS namespace initialized with all modules");

// Initialize the emulator on page load
document.addEventListener('DOMContentLoaded', function() {
    window.DebugLog.info("DOM content loaded, initializing GameBoy emulator");

    const canvas = document.getElementById('screen');
    const fileInput = document.getElementById('file');
    const statusElement = document.getElementById('status');
    const gameContainer = document.getElementById('game-container');
    const errorElement = document.getElementById('error');
    
    // Set initial status
    if (statusElement) {
        statusElement.textContent = 'Select a ROM file to play';
    }
    
    try {
        window.DebugLog.info("Creating Gameboy instance");
        
        // Initialize Gameboy with both file input and drag-drop capabilities
        const gameboy = new window.GameboyJS.Gameboy(canvas, {
            zoom: 2,
            romReaders: [
                new window.GameboyJS.RomFileReader(fileInput),
                new window.GameboyJS.RomDropFileReader(gameContainer)
            ]
        });
        
        // Expose gameboy for debugging
        window.exposeEmulator(gameboy);
        
        window.DebugLog.success("GameBoy emulator initialized successfully");
        
        // Make sure error is hidden initially
        if (errorElement) {
            errorElement.classList.add('hide');
        }
    } catch (e) {
        window.DebugLog.error("Error initializing GameBoy emulator", e);
        if (statusElement) {
            statusElement.textContent = 'Error initializing emulator';
        }
        if (errorElement) {
            errorElement.classList.remove('hide');
            errorElement.textContent = e.message || 'Failed to initialize the emulator';
        }
    }
});