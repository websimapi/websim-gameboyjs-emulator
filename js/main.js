import { GameboyJS } from './gameboy.js';
import { RomDropFileReader } from './romdropfilereader.js';

document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('screen');
    const fileInput = document.getElementById('file');
    const statusElement = document.getElementById('status');
    const gameContainer = document.getElementById('game-container');
    
    // Set initial status
    if (statusElement) {
        statusElement.textContent = 'Select a ROM file to play';
    }
    
    // Initialize Gameboy with both file input and drag-drop capabilities
    const gameboy = new GameboyJS.Gameboy(canvas, {
        zoom: 2,
        romReaders: [
            new RomDropFileReader(gameContainer)
        ]
    });
    
    // Add loading indicator
    fileInput.addEventListener('change', function() {
        if (statusElement && this.files.length > 0) {
            statusElement.textContent = 'Loading ROM...';
        }
    });
});