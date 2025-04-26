export class RomFileReader {
    constructor(el) {
        this.domElement = el || document.getElementById('file');
        if (!this.domElement) {
            throw 'The RomFileReader needs a valid input element.';
        }

        var self = this;
        this.domElement.addEventListener('change', function(e){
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
            
            self.loadFromFile(e.target.files[0]);
        });
    }

    // The callback argument will be called when a file is successfully
    // read, with the data as argument (Uint8Array)
    setCallback(onLoadCallback) {
        this.callback = onLoadCallback;
    }

    // Automatically called when the DOM input is provided with a file
    loadFromFile(file) {
        if (file === undefined) {
            const statusElement = document.getElementById('status');
            if (statusElement) {
                statusElement.textContent = 'No file selected';
            }
            return;
        }
        
        var fr = new FileReader();
        var cb = this.callback;

        fr.onload = function() {
            console.log(`File loaded: ${file.name}, size: ${file.size} bytes`);
            cb && cb(new Uint8Array(fr.result));
        };
        
        fr.onerror = function(e) {
            console.error('Error reading the file', e.target.error.code);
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
        
        fr.readAsArrayBuffer(file);
    }
}

// Add to GameboyJS namespace
window.GameboyJS = window.GameboyJS || {};
window.GameboyJS.RomFileReader = RomFileReader;