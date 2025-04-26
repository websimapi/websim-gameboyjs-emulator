import { GameboyJS } from './gameboy.js';

document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('screen');
    const gameboy = new GameboyJS.Gameboy(canvas, {
        zoom: 2
    });
});

