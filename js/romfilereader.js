export class RomFileReader {
    constructor(el) {
        this.domElement = el || document.getElementById('file');
        if (!this.domElement) {
            throw 'The RomFileReader needs a valid input element.';
        }

        var self = this;
        this.domElement.addEventListener('change', function(e){
            if (window.DebugLog) window.DebugLog.info("File input changed, file selected: " + (e.target.files.length > 0));
            
            if (e.target.files.length === 0) return;
            
            // Display loading indicator if possible
            const statusElement = document.getElementById('status');
            if (statusElement) {
                statusElement.textContent = 'Loading ROM...';
            }
            
            // Clear any previous error
            const errorElement = document.getElementById('error');
            if (errorElement) {
                errorElement.classList.add('hide');
            }
            
            if (window.DebugLog) window.DebugLog.info("Starting to load file: " + e.target.files[0].name);
            self.loadFromFile(e.target.files[0]);
        });
        
        if (window.DebugLog) window.DebugLog.info("RomFileReader initialized with element: " + (this.domElement ? this.domElement.id : "null"));
    }

    // The callback argument will be called when a file is successfully
    // read, with the data as argument (Uint8Array)
    setCallback(onLoadCallback) {
        this.callback = onLoadCallback;
        if (window.DebugLog) window.DebugLog.info("RomFileReader callback set");
    }

    // Automatically called when the DOM input is provided with a file
    loadFromFile(file) {
        if (file === undefined) {
            if (window.DebugLog) window.DebugLog.error("No file provided to loadFromFile");
            const statusElement = document.getElementById('status');
            if (statusElement) {
                statusElement.textContent = 'No file selected';
            }
            return;
        }
        
        if (window.DebugLog) window.DebugLog.info("Loading file: " + file.name + ", size: " + file.size + " bytes");
        
        var fr = new FileReader();
        var cb = this.callback;

        fr.onload = function() {
            if (window.DebugLog) window.DebugLog.success("File loaded successfully: " + file.name);
            if (window.DebugLog) window.DebugLog.info("File data size: " + fr.result.byteLength + " bytes");
            
            // Check if the result is valid
            if (!fr.result || fr.result.byteLength === 0) {
                if (window.DebugLog) window.DebugLog.error("File result is empty or invalid");
                return;
            }
            
            try {
                const romData = new Uint8Array(fr.result);
                if (window.DebugLog) window.DebugLog.info("Rom data created, first few bytes: " + 
                    Array.from(romData.slice(0, 10)).map(b => b.toString(16).padStart(2, '0')).join(' '));
                
                if (cb) {
                    if (window.DebugLog) window.DebugLog.info("Calling ROM callback with data");
                    cb(romData);
                } else {
                    if (window.DebugLog) window.DebugLog.error("No callback set for ROM loading");
                }
            } catch (error) {
                if (window.DebugLog) window.DebugLog.error("Error processing ROM data", error);
            }
        };
        
        fr.onerror = function(e) {
            if (window.DebugLog) window.DebugLog.error("Error reading the file", e.target.error);
            const statusElement = document.getElementById('status');
            const errorElement = document.getElementById('error');
            
            if (statusElement) {
                statusElement.textContent = 'Error loading ROM';
            }
            
            if (errorElement) {
                errorElement.classList.remove('hide');
                errorElement.textContent = 'Failed to read the file. Please try again.';
            }
        };
        
        try {
            fr.readAsArrayBuffer(file);
            if (window.DebugLog) window.DebugLog.info("FileReader.readAsArrayBuffer called");
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error calling readAsArrayBuffer", error);
        }
    }
}

// Add to GameboyJS namespace
window.GameboyJS = window.GameboyJS || {};
window.GameboyJS.RomFileReader = RomFileReader;