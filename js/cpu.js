import { Screen } from './screen.js';
import { Memory } from './memory.js';
import { Timer } from './timer.js';
import { APU } from './apu.js';
import { Util } from './util.js';
import { UnimplementedException } from './exceptions.js';

export class CPU {
    constructor(gameboy) {
        this.gameboy = gameboy;

        this.r = {A:0, F: 0, B:0, C:0, D:0, E:0, H:0, L:0, pc:0, sp:0};
        this.IME = true;
        this.clock = {c: 0, serial: 0};
        this.isHalted = false;
        this.isPaused = false;
        this.usingBootRom = false;
        this.speedMultiplier = 1;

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
            0: function(p){p.RSTn(p, 0x40);},
            1: function(p){p.RSTn(p, 0x48);},
            2: function(p){p.RSTn(p, 0x50);},
            3: function(p){p.RSTn(p, 0x58);},
            4: function(p){p.RSTn(p, 0x60);}
        };
    }

    createDevices() {
        if (window.DebugLog) window.DebugLog.info("Creating CPU devices");
        
        try {
            this.memory = new Memory(this);
            if (window.DebugLog) window.DebugLog.info("Memory initialized");
            
            this.timer = new Timer(this, this.memory);
            if (window.DebugLog) window.DebugLog.info("Timer initialized");
            
            this.apu = new APU(this.memory);
            if (window.DebugLog) window.DebugLog.info("APU initialized");

            this.SERIAL_INTERNAL_INSTR = 512; // instr to wait per bit if internal clock
            this.enableSerial = 0;
            this.serialHandler = { 
                out: function() {}, 
                in: function() { return 0xFF; } 
            };
            
            if (window.DebugLog) window.DebugLog.info("All CPU devices created successfully");
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error creating CPU devices", error);
            throw error;
        }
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
    
    setSpeedMultiplier(value) {
        this.speedMultiplier = value;
    }

    run() {
        if (window.DebugLog) window.DebugLog.info("CPU starting execution");
        
        if (this.usingBootRom) {
            this.r.pc = 0x0000;
        } else {
            this.r.pc = 0x0100;
        }
        this.frame();
        
        if (window.DebugLog) window.DebugLog.success("CPU execution started");
    }

    stop() {
        if (window.DebugLog) window.DebugLog.info("CPU stopping execution");
        clearTimeout(this.nextFrameTimer);
    }

    frame() {
        try {
            if (!this.isPaused) {
                // Calculate frame interval based on speed multiplier
                const frameInterval = Math.floor(1000 / (Screen.physics.FREQUENCY * this.speedMultiplier));
                this.nextFrameTimer = setTimeout(this.frame.bind(this), frameInterval);
            }

            var vblank = false;
            // Allow more instruction execution based on speed multiplier
            const maxInstructions = 100000 * this.speedMultiplier;
            let instructionCount = 0;
            
            while (!vblank && instructionCount < maxInstructions) {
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
                
                instructionCount++;
            }
            this.clock.c = 0;
        } catch (e) {
            if (window.DebugLog) window.DebugLog.error("Error in CPU frame", e);
            this.gameboy.handleException(e);
        }
    }

    fetchOpcode() {
        var opcode = this.memory.rb(this.r.pc++);
        if (opcode === undefined) {
            if (window.DebugLog) window.DebugLog.error(`Undefined opcode at ${(this.r.pc-1).toString(16)}`);
            this.stop();
            return;
        }
        if (!window.GameboyJS.opcodeMap[opcode]) {
            if (window.DebugLog) window.DebugLog.error(`Unknown opcode ${opcode.toString(16)} at address ${(this.r.pc-1).toString(16)}`);
            this.stop();
            return null;
        }

        return opcode;
    }

    // read register
    rr(register) {
        return this.r[register];
    }

    // write register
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

    // Look for interrupt flags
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

    // Set an interrupt flag
    requestInterrupt(type) {
        var IFval = this.memory.rb(0xFF0F);
        IFval |= (1 << type)
        this.memory.wb(0xFF0F, IFval);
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
    
    RSTn(p, n) {
        p.wr('sp', p.r.sp-1);
        p.memory.wb(p.r.sp, p.r.pc>>8);
        p.wr('sp', p.r.sp-1);
        p.memory.wb(p.r.sp, p.r.pc&0xFF);
        p.r.pc=n;
        p.clock.c+=16;
    }
}