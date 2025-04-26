import { CPU } from './cpu.js';

export class Input {
    constructor(cpu, pad) {
        this.cpu = cpu;
        this.memory = cpu.memory;
        this.P1 = 0xFF00;
        this.state = 0;

        pad.init(this.pressKey.bind(this), this.releaseKey.bind(this));
    }

    static get keys() {
        return {
            START:  0x80,
            SELECT: 0x40,
            B:      0x20,
            A:      0x10,
            DOWN:   0x08,
            UP:     0x04,
            LEFT:   0x02,
            RIGHT:  0x01
        };
    }

    pressKey(key) {
        this.state |= Input.keys[key];
        this.cpu.requestInterrupt(CPU.INTERRUPTS.HILO);
    }

    releaseKey(key) {
        var mask = 0xFF - Input.keys[key];
        this.state &= mask;
    }

    update() {
        var value = this.memory.rb(this.P1);
        value = ((~value) & 0x30); // invert the value so 1 means 'active'
        if (value & 0x10) { // direction keys listened
            value |= (this.state & 0x0F);
        } else if (value & 0x20) { // action keys listened
            value |= ((this.state & 0xF0) >> 4);
        } else if ((value & 0x30) == 0) { // no keys listened
            value &= 0xF0;
        }

        value = ((~value) & 0x3F); // invert back
        this.memory[this.P1] = value;
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Input = Input;
window.GameboyJS = GameboyJS;

