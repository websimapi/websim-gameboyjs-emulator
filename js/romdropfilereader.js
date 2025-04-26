export class RomDropFileReader {
    constructor(el) {
        this.dropElement = el;
        if (!this.dropElement) {
            throw 'The RomDropFileReader needs a drop zone.';
        }

        var self = this;
        this.dropElement.addEventListener('dragenter', function(e) {
            e.preventDefault();
            if (window.DebugLog) window.DebugLog.info("Drag enter event");
            e.target.classList.add('drag-active');
        });
        this.dropElement.addEventListener('dragleave', function(e) {
            e.preventDefault();
            if (window.DebugLog) window.DebugLog.info("Drag leave event");
            e.target.classList.remove('drag-active');
        });
        this.dropElement.addEventListener('dragover', function(e) {
            e.preventDefault();
        });
        this.dropElement.addEventListener('drop', function (e) {
            e.preventDefault();
            if (window.DebugLog) window.DebugLog.info("Drop event occurred");
            e.target.classList.remove('drag-active');
            
            if (e.dataTransfer.files.length == 0) {
                if (window.DebugLog) window.DebugLog.warning("No files in drop event");
                return;
            }
            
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
            
            if (window.DebugLog) window.DebugLog.info("File dropped: " + e.dataTransfer.files[0].name);
            self.loadFromFile(e.dataTransfer.files[0]);
        });
        
        if (window.DebugLog) window.DebugLog.info("RomDropFileReader initialized with element ID: " + 
            (this.dropElement ? (this.dropElement.id || "unnamed element") : "null"));
    }

    // The callback argument will be called when a file is successfully
    // read, with the data as argument (Uint8Array)
    setCallback(onLoadCallback) {
        this.callback = onLoadCallback;
        if (window.DebugLog) window.DebugLog.info("RomDropFileReader callback set");
    }

    // The file loading logic is the same as the regular file reader
    loadFromFile(file) {
        if (file === undefined) {
            if (window.DebugLog) window.DebugLog.error("No file provided to loadFromFile");
            const statusElement = document.getElementById('status');
            if (statusElement) {
                statusElement.textContent = 'No file dropped';
            }
            return;
        }
        
        if (window.DebugLog) window.DebugLog.info("Loading dropped file: " + file.name + ", size: " + file.size + " bytes");
        
        var fr = new FileReader();
        var cb = this.callback;

        fr.onload = function() {
            if (window.DebugLog) window.DebugLog.success("Dropped file loaded successfully");
            if (window.DebugLog) window.DebugLog.info("Dropped file data size: " + fr.result.byteLength + " bytes");
            
            try {
                if (cb) {
                    if (window.DebugLog) window.DebugLog.info("Calling ROM callback with dropped file data");
                    cb(new Uint8Array(fr.result));
                } else {
                    if (window.DebugLog) window.DebugLog.error("No callback set for dropped ROM loading");
                }
            } catch (error) {
                if (window.DebugLog) window.DebugLog.error("Error processing dropped ROM data", error);
            }
        };
        
        fr.onerror = function(e) {
            if (window.DebugLog) window.DebugLog.error("Error reading the dropped file", e.target.error);
            const statusElement = document.getElementById('status');
            const errorElement = document.getElementById('error');
            
            if (statusElement) {
                statusElement.textContent = 'Error loading ROM';
            }
            
            if (errorElement) {
                errorElement.classList.remove('hide');
                errorElement.textContent = 'Failed to read the dropped file. Please try again.';
            }
        };
        
        try {
            fr.readAsArrayBuffer(file);
            if (window.DebugLog) window.DebugLog.info("FileReader.readAsArrayBuffer called for dropped file");
        } catch (error) {
            if (window.DebugLog) window.DebugLog.error("Error calling readAsArrayBuffer for dropped file", error);
        }
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.RomDropFileReader = RomDropFileReader;
window.GameboyJS = GameboyJS;