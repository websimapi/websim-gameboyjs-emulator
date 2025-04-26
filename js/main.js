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

// Add all imported components to the GameboyJS namespace
window.GameboyJS.CPU = CPU;
window.GameboyJS.Screen = Screen;
window.GameboyJS.GPU = GPU;
window.GameboyJS.Input = Input;
window.GameboyJS.Keyboard = Keyboard;
window.GameboyJS.Rom = Rom;
window.GameboyJS.RomFileReader = RomFileReader;
window.GameboyJS.RomDropFileReader = RomDropFileReader;
window.GameboyJS.Gameboy = Gameboy;
window.GameboyJS.Util = Util;
window.GameboyJS.loadboot = loadboot;

// Initialize the emulator on page load
document.addEventListener('DOMContentLoaded', function() {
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
        // Initialize Gameboy with both file input and drag-drop capabilities
        const gameboy = new window.GameboyJS.Gameboy(canvas, {
            zoom: 2,
            romReaders: [
                new window.GameboyJS.RomFileReader(fileInput),
                new window.GameboyJS.RomDropFileReader(gameContainer)
            ]
        });
        
        console.log("GameBoy emulator initialized successfully");
        
        // Make sure error is hidden initially
        if (errorElement) {
            errorElement.classList.add('hide');
        }
    } catch (e) {
        console.error("Error initializing GameBoy emulator:", e);
        if (statusElement) {
            statusElement.textContent = 'Error initializing emulator';
        }
        if (errorElement) {
            errorElement.classList.remove('hide');
            errorElement.textContent = e.message || 'Failed to initialize the emulator';
        }
    }
});