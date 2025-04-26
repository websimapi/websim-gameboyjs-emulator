import { Memory } from './memory.js';
import { Timer } from './timer.js';
import { APU } from './apu.js';
import { Util } from './util.js';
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
            0: function(p){window.GameboyJS.cpuOps.RSTn(p, 0x40);},
            1: function(p){window.GameboyJS.cpuOps.RSTn(p, 0x48);},
            2: function(p){window.GameboyJS.cpuOps.RSTn(p, 0x50);},
            3: function(p){window.GameboyJS.cpuOps.RSTn(p, 0x58);},
            4: function(p){window.GameboyJS.cpuOps.RSTn(p, 0x60);}
        };
    }

    createDevices() {
        try {
            if (window.DebugLog) window.DebugLog.info("Creating CPU devices");
            
            this.memory = new Memory(this);
            if (window.DebugLog) window.DebugLog.info("Memory initialized");
            
            this.timer = new Timer(this, this.memory);
            if (window.DebugLog) window.DebugLog.info("Timer initialized");
            
            this.apu = new APU(this.memory);
            if (window.DebugLog) window.DebugLog.info("APU initialized");

            this.SERIAL_INTERNAL_INSTR = 512; // instr to wait per bit if internal clock
            this.enableSerial = 0;
            this.serialHandler = { // Simple dummy handler in case ConsoleSerial is not defined
                out: function(data) { 
                    if (window.DebugLog) window.DebugLog.info("Serial output: " + data);
                },
                in: function() { return 0xFF; }
            };
            
            if (window && window.GameboyJS && window.GameboyJS.ConsoleSerial) {
                this.serialHandler = window.GameboyJS.ConsoleSerial;
                if (window.DebugLog) window.DebugLog.info("ConsoleSerial handler set");
            }
            
            if (window.DebugLog) window.DebugLog.success("All CPU devices created successfully");
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error creating CPU devices", error);
            throw error;
        }
    }

    reset() {
        if (window.DebugLog) window.DebugLog.info("CPU reset");
        this.memory.reset();
        this.r.sp = 0xFFFE;
    }

    loadRom(data) {
        if (window.DebugLog) window.DebugLog.info("Loading ROM data into CPU memory, length: " + data.length);
        try {
            this.memory.setRomData(data);
            if (window.DebugLog) window.DebugLog.success("ROM data loaded successfully");
            
            // Log ROM details for debugging
            const romType = this.memory.rb(0x147);
            const romSize = this.memory.rb(0x148);
            const ramSize = this.memory.rb(0x149);
            
            if (window.DebugLog) {
                window.DebugLog.info(`ROM type: 0x${romType.toString(16)}`);
                window.DebugLog.info(`ROM size: 0x${romSize.toString(16)}`);
                window.DebugLog.info(`RAM size: 0x${ramSize.toString(16)}`);
            }
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error loading ROM data", error);
            throw error;
        }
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
        try {
            for (var i = 0x134; i < 0x143; i++) {
                var char = this.memory.rb(i) || 32;
                name += String.fromCharCode(char);
            }
            
            if (window.DebugLog) window.DebugLog.info("Game name retrieved: " + name);
            return name;
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error getting game name", error);
            return "Unknown Game";
        }
    }

    run() {
        try {
            if (window.DebugLog) window.DebugLog.info("CPU run called, usingBootRom: " + this.usingBootRom);
            
            if (this.usingBootRom) {
                this.r.pc = 0x0000;
            } else {
                this.r.pc = 0x0100;
            }
            
            if (window.DebugLog) window.DebugLog.info("Starting CPU frame loop at PC=0x" + this.r.pc.toString(16));
            this.frame();
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error in CPU run", error);
            throw error;
        }
    }

    stop() {
        if (window.DebugLog) window.DebugLog.info("CPU stop called");
        clearTimeout(this.nextFrameTimer);
    }

    frame() {
        try {
            if (!this.isPaused) {
                this.nextFrameTimer = setTimeout(this.frame.bind(this), 1000 / Screen.physics.FREQUENCY);
            }

            var vblank = false;
            while (!vblank) {
                var oldInstrCount = this.clock.c;
                if (!this.isHalted) {
                    var opcode = this.fetchOpcode();
                    if (!opcode && opcode !== 0) {
                        if (window.DebugLog) window.DebugLog.error("Invalid opcode, breaking frame loop");
                        break;
                    }
                    
                    window.GameboyJS.opcodeMap[opcode](this);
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
            if (window.DebugLog) window.DebugLog.error("Error in CPU frame", e);
            this.gameboy.handleException(e);
        }
    }

    fetchOpcode() {
        try {
            if (!this.r) {
                if (window.DebugLog) window.DebugLog.error("CPU registers not initialized");
                return null;
            }
            
            if (typeof this.r.pc !== 'number') {
                if (window.DebugLog) window.DebugLog.error("CPU PC is not a number: " + this.r.pc);
                return null;
            }
            
            var opcode = this.memory.rb(this.r.pc++);
            
            if (opcode === undefined) {
                if (window.DebugLog) window.DebugLog.error("Undefined opcode at " + (this.r.pc-1).toString(16));
                this.stop();
                return null;
            }
            
            if (!window.GameboyJS.opcodeMap[opcode]) {
                if (window.DebugLog) window.DebugLog.error("Unknown opcode " + opcode.toString(16) + " at address " + (this.r.pc-1).toString(16));
                this.stop();
                return null;
            }

            return opcode;
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error in fetchOpcode", error);
            return null;
        }
    }

    rr(register) {
        return this.r[register];
    }

    wr(register, value) {
        this.r[register] = value;
    }

    halt() {
        if (window.DebugLog) window.DebugLog.info("CPU halted");
        this.isHalted = true;
    }
    
    unhalt() {
        if (window.DebugLog) window.DebugLog.info("CPU unhalted");
        this.isHalted = false;
    }
    
    pause() {
        if (window.DebugLog) window.DebugLog.info("CPU paused");
        this.isPaused = true;
    }
    
    unpause() {
        if (this.isPaused) {
            if (window.DebugLog) window.DebugLog.info("CPU unpaused");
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

// Initialize GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.CPU = CPU;
window.GameboyJS = GameboyJS;