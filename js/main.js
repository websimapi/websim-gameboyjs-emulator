// Ensure the GameboyJS namespace exists
window.GameboyJS = window.GameboyJS || {};

// Import necessary components
import { Gameboy } from './gameboy.js';
import { RomFileReader } from './romfilereader.js';
import { RomDropFileReader } from './romdropfilereader.js';

// Make sure these classes are available in the GameboyJS namespace
window.GameboyJS.Gameboy = Gameboy;
window.GameboyJS.RomFileReader = RomFileReader;
window.GameboyJS.RomDropFileReader = RomDropFileReader;

document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('screen');
    const fileInput = document.getElementById('file');
    const statusElement = document.getElementById('status');
    const gameContainer = document.getElementById('game-container');
    
    // Set initial status
    if (statusElement) {
        statusElement.textContent = 'Select a ROM file to play';
    }
    
    try {
        // Initialize Gameboy with both file input and drag-drop capabilities
        const gameboy = new GameboyJS.Gameboy(canvas, {
            zoom: 2,
            romReaders: [
                new GameboyJS.RomFileReader(fileInput),
                new GameboyJS.RomDropFileReader(gameContainer)
            ]
        });
        
        console.log("GameBoy emulator initialized successfully");
        
        // Add loading indicator
        fileInput.addEventListener('change', function() {
            if (statusElement && this.files.length > 0) {
                statusElement.textContent = 'Loading ROM...';
            }
        });
    } catch (e) {
        console.error("Error initializing GameBoy emulator:", e);
        if (statusElement) {
            statusElement.textContent = 'Error initializing emulator';
        }
        const errorElement = document.getElementById('error');
        if (errorElement) {
            errorElement.classList.remove('hide');
            errorElement.textContent = e.message || 'Failed to initialize the emulator';
        }
    }
});