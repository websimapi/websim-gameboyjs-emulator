export class RomDropFileReader {
    constructor(el) {
        this.dropElement = el;
        if (!this.dropElement) {
            throw 'The RomDropFileReader needs a drop zone.';
        }

        var self = this;
        this.dropElement.addEventListener('dragenter', function(e) {
            e.preventDefault();
            e.target.classList.add('drag-active');
        });
        this.dropElement.addEventListener('dragleave', function(e) {
            e.preventDefault();
            e.target.classList.remove('drag-active');
        });
        this.dropElement.addEventListener('dragover', function(e) {
            e.preventDefault();
        });
        this.dropElement.addEventListener('drop', function (e) {
            e.preventDefault();
            e.target.classList.remove('drag-active');
            
            if (e.dataTransfer.files.length == 0) {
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
            
            self.loadFromFile(e.dataTransfer.files[0]);
        });
    }

    // The callback argument will be called when a file is successfully
    // read, with the data as argument (Uint8Array)
    setCallback(onLoadCallback) {
        this.callback = onLoadCallback;
    }

    // The file loading logic is the same as the regular file reader
    loadFromFile(file) {
        if (file === undefined) {
            const statusElement = document.getElementById('status');
            if (statusElement) {
                statusElement.textContent = 'No file dropped';
            }
            return;
        }
        
        var fr = new FileReader();
        var cb = this.callback;

        fr.onload = function() {
            console.log(`File dropped and loaded: ${file.name}, size: ${file.size} bytes`);
            cb && cb(new Uint8Array(fr.result));
        };
        
        fr.onerror = function(e) {
            console.error('Error reading the dropped file', e.target.error.code);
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
        
        fr.readAsArrayBuffer(file);
    }
}

// Add to GameboyJS namespace
var GameboyJS = window.GameboyJS || {};
GameboyJS.RomDropFileReader = RomDropFileReader;
window.GameboyJS = GameboyJS;