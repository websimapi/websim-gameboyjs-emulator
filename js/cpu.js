import { Memory } from './memory.js';
import { Timer } from './timer.js';
import { APU } from './apu.js';
import { Util } from './util.js';
import { cpuOps } from './cpuops.js';
import { Screen } from './screen.js';
import { loadboot } from './boot.js';

export class CPU {
    constructor(gameboy) {
        this.gameboy = gameboy;

        this.r = {A:0, F: 0, B:0, C:0, D:0, E:0, H:0, L:0, pc:0, sp:0};
        this.IME = true;
        this.clock = {c: 0, serial: 0};
        this.isHalted = false;
        this.isPaused = false;
        this.usingBootRom = false;

        this.createDevices();
    }

    static get INTERRUPTS() {
        return {
            VBLANK: 0,
            LCDC:   1,
            TIMER:  2,
            SERIAL: 3,
            HILO:   4
        };
    }

    static get interruptRoutines() {
        return {
            0: function(p){cpuOps.RSTn(p, 0x40);},
            1: function(p){cpuOps.RSTn(p, 0x48);},
            2: function(p){cpuOps.RSTn(p, 0x50);},
            3: function(p){cpuOps.RSTn(p, 0x58);},
            4: function(p){cpuOps.RSTn(p, 0x60);}
        };
    }

    createDevices() {
        this.memory = new Memory(this);
        this.timer = new Timer(this, this.memory);
        this.apu = new APU(this.memory);

        this.SERIAL_INTERNAL_INSTR = 512; // instr to wait per bit if internal clock
        this.enableSerial = 0;
        this.serialHandler = ConsoleSerial;
    }

    reset() {
        this.memory.reset();
        this.r.sp = 0xFFFE;
    }

    loadRom(data) {
        this.memory.setRomData(data);
    }

    getRamSize() {
        var size = 0;
        switch (this.memory.rb(0x149)) {
            case 1:
                size = 2048;
                break;
            case 2:
                size = 2048 * 4;
                break;
            case 3:
                size = 2048 * 16;
                break;
        }

        return size;
    }

    getGameName() {
        var name = '';
        for (var i = 0x134; i < 0x143; i++) {
            var char = this.memory.rb(i) || 32;
            name += String.fromCharCode(char);
        }

        return name;
    }

    run() {
        if (this.usingBootRom) {
            this.r.pc = 0x0000;
        } else {
            this.r.pc = 0x0100;
        }
        this.frame();
    }

    stop() {
        clearTimeout(this.nextFrameTimer);
    }

    frame() {
        if (!this.isPaused) {
            this.nextFrameTimer = setTimeout(this.frame.bind(this), 1000 / Screen.physics.FREQUENCY);
        }

        try {
            var vblank = false;
            while (!vblank) {
                var oldInstrCount = this.clock.c;
                if (!this.isHalted) {
                    var opcode = this.fetchOpcode();
                    GameboyJS.opcodeMap[opcode](this);
                    this.r.F &= 0xF0; // tmp fix

                    if (this.enableSerial) {
                        var instr = this.clock.c - oldInstrCount;
                        this.clock.serial += instr;
                        if (this.clock.serial >= 8 * this.SERIAL_INTERNAL_INSTR) {
                            this.endSerialTransfer();
                        }
                    }
                } else {
                    this.clock.c += 4;
                }

                var elapsed = this.clock.c - oldInstrCount;
                vblank = this.gpu.update(elapsed);
                this.timer.update(elapsed);
                this.input.update();
                this.apu.update(elapsed);
                this.checkInterrupt();
            }
            this.clock.c = 0;
        } catch (e) {
            this.gameboy.handleException(e);
        }
    }

    fetchOpcode() {
        var opcode = this.memory.rb(this.r.pc++);
        if (opcode === undefined) {console.log(opcode + ' at ' + (this.r.pc-1).toString(16));this.stop();return;}
        if (!GameboyJS.opcodeMap[opcode]) {
            console.error('Unknown opcode '+opcode.toString(16)+' at address '+(this.r.pc-1).toString(16)+', stopping execution...');
            this.stop();
            return null;
        }

        return opcode;
    }

    rr(register) {
        return this.r[register];
    }

    wr(register, value) {
        this.r[register] = value;
    }

    halt() {
        this.isHalted = true;
    }
    
    unhalt() {
        this.isHalted = false;
    }
    
    pause() {
        this.isPaused = true;
    }
    
    unpause() {
        if (this.isPaused) {
            this.isPaused = false;
            this.frame();
        }
    }

    checkInterrupt() {
        if (!this.IME) {
            return;
        }
        for (var i = 0; i < 5; i++) {
            var IFval = this.memory.rb(0xFF0F);
            if (Util.readBit(IFval, i) && this.isInterruptEnable(i)) {
                IFval &= (0xFF - (1<<i));
                this.memory.wb(0xFF0F, IFval);
                this.disableInterrupts();
                this.clock.c += 4; // 20 clocks to serve interrupt, with 16 for RSTn
                CPU.interruptRoutines[i](this);
                break;
            }
        }
    }

    requestInterrupt(type) {
        var IFval = this.memory.rb(0xFF0F);
        IFval |= (1 << type)
        this.memory.wb(0xFF0F, IFval) ;
        this.unhalt();
    }

    isInterruptEnable(type) {
        return Util.readBit(this.memory.rb(0xFFFF), type) != 0;
    }

    enableInterrupts() {
        this.IME = true;
    }
    
    disableInterrupts() {
        this.IME = false;
    }

    enableSerialTransfer() {
        this.enableSerial = 1;
        this.clock.serial = 0;
    }

    endSerialTransfer() {
        this.enableSerial = 0;
        var data = this.memory.rb(0xFF01);
        this.memory.wb(0xFF02, 0);
        this.serialHandler.out(data);
        this.memory.wb(0xFF01, this.serialHandler.in());
    }

    resetDivTimer() {
        this.timer.resetDiv();
    }
}

// Initialize the ConsoleSerial object here because it's used by CPU
const ConsoleSerial = {
    current: '',
    timeout: null,
    out: function(data) {
        ConsoleSerial.current += String.fromCharCode(data);
        if (data == 10) {
            ConsoleSerial.print();
        } else {
            clearTimeout(ConsoleSerial.timeout);
            ConsoleSerial.timeout = setTimeout(ConsoleSerial.print, 500);
        }
    },
    in: function() {
        return 0xFF;
    },
    print: function() {
        clearTimeout(ConsoleSerial.timeout);
        console.log('serial: '+ConsoleSerial.current);
        ConsoleSerial.current = '';
    }
};

// Initialize GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.CPU = CPU;
window.GameboyJS = GameboyJS;

