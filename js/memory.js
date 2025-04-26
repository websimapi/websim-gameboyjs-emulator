import { MBC } from './mbc.js';

export class Memory {
    constructor(cpu) {
        this.MEM_SIZE = 65536; // 64KB

        this.MBCtype = 0;
        this.banksize = 0x4000;
        this.rom = null;
        this.mbc = null;
        this.cpu = cpu;
    }

    static get addresses() {
        return {
            VRAM_START : 0x8000,
            VRAM_END   : 0x9FFF,

            EXTRAM_START : 0xA000,
            EXTRAM_END   : 0xBFFF,

            OAM_START : 0xFE00,
            OAM_END   : 0xFE9F,

            DEVICE_START: 0xFF00,
            DEVICE_END:   0xFF7F
        };
    }

    reset() {
        this.length = this.MEM_SIZE;
        for (var i = Memory.addresses.VRAM_START; i <= Memory.addresses.VRAM_END; i++) {
            this[i] = 0;
        }
        for (var i = Memory.addresses.DEVICE_START; i <= Memory.addresses.DEVICE_END; i++) {
            this[i] = 0;
        }
        this[0xFFFF] = 0;
    }

    setRomData(data) {
        if (window.DebugLog) window.DebugLog.info("Setting ROM data to memory");
        this.rom = data;
        this.loadRomBank(0);
        this.mbc = MBC.getMbcInstance(this, this[0x147]);
        this.loadRomBank(1);
        this.mbc.loadRam(this.cpu.getGameName(), this.cpu.getRamSize());
        if (window.DebugLog) window.DebugLog.success("ROM data loaded to memory");
    }

    loadRomBank(index) {
        if (window.DebugLog) window.DebugLog.info("Loading ROM bank " + index);
        var start = index ? 0x4000 : 0x0;
        var romStart = index * 0x4000;
        for (var i = 0; i < this.banksize; i++) {
            this[i + start] = this.rom[romStart + i];
        }
    }

    // Video ram accessor
    vram(address) {
        if (address < Memory.addresses.VRAM_START || address > Memory.addresses.VRAM_END) {
            throw 'VRAM access in out of bounds address ' + address;
        }

        return this[address];
    }

    // OAM ram accessor
    oamram(address) {
        if (address < Memory.addresses.OAM_START || address > Memory.addresses.OAM_END) {
            throw 'OAMRAM access in out of bounds address ' + address;
        }

        return this[address];
    }

    deviceram(address, value) {
        if (address < Memory.addresses.DEVICE_START || address > Memory.addresses.DEVICE_END) {
            throw 'Device RAM access in out of bounds address ' + address;
        }
        if (typeof value === "undefined") {
            return this[address];
        } else {
            this[address] = value;
        }
    }

    // Memory read proxy function
    // Used to centralize memory read access
    rb(addr) {
        if (addr >= 0xFF10 && addr < 0xFF40) {
            var mask = apuMask[addr - 0xFF10];
            return this[addr] | mask;
        }
        if ((addr >= 0xA000 && addr < 0xC000)) {
            return this.mbc.readRam(addr);
        }
        return this[addr];
    }

    // Memory write proxy function
    // Used to centralize memory writes and delegate specific behaviour
    // to the correct units
    wb(addr, value) {
        if (addr < 0x8000 || (addr >= 0xA000 && addr < 0xC000)) { // MBC
            this.mbc.manageWrite(addr, value);
        } else if (addr >= 0xFF10 && addr <= 0xFF3F) { // sound registers
            this.cpu.apu.manageWrite(addr, value);
        } else if (addr == 0xFF00) { // input register
            this[addr] = ((this[addr] & 0x0F) | (value & 0x30));
        } else {
            this[addr] = value;
            if ((addr & 0xFF00) == 0xFF00) {
                if (addr == 0xFF02) {
                    if (value & 0x80) {
                        this.cpu.enableSerialTransfer();
                    }
                }
                if (addr == 0xFF04) {
                    this.cpu.resetDivTimer();
                }
                if (addr == 0xFF46) { // OAM DMA transfer
                    this.dmaTransfer(value);
                }
            }
        }
    }

    // Start a DMA transfer (OAM data from cartrige to RAM)
    dmaTransfer(startAddressPrefix) {
        var startAddress = (startAddressPrefix << 8);
        for (var i = 0; i < 0xA0; i++) {
            this[Memory.addresses.OAM_START + i] = this[startAddress + i];
        }
    }
}

// Bitmasks for audio addresses reads
const apuMask = [
    0x80,0x3F,0x00,0xFF,0xBF, // NR10-NR15
    0xFF,0x3F,0x00,0xFF,0xBF, // NR20-NR25
    0x7F,0xFF,0x9F,0xFF,0xBF, // NR30-NR35
    0xFF,0xFF,0x00,0x00,0xBF, // NR40-NR45
    0x00,0x00,0x70,           // NR50-NR52
    0xFF,0xFF,0xFF,0xFF,0xFF,0xFF,0xFF,0xFF,0xFF,
    0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00, // Wave RAM
    0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00
];

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.Memory = Memory;
window.GameboyJS = GameboyJS;