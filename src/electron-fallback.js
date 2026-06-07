/**
 * ORYX360 — Browser Fallback for Electron APIs
 * Allows the app to run in a standard browser (npm start) without crashing.
 */

if (typeof window !== 'undefined' && !window.electronAPI) {
  console.log("🌐 Running in browser mode - Enabling Electron API fallbacks");

  window.electronAPI = {
    db: {
      load: async () => {
        console.log("💾 Browser: Attempting to load DB from localStorage...");
        const saved = localStorage.getItem('oryx360_db');
        if (saved) {
          // Convert base64 back to Uint8Array
          const binaryString = window.atob(saved);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          return bytes.buffer;
        }
        return null;
      },
      save: async (buffer) => {
        console.log("💾 Browser: Saving DB to localStorage...");
        try {
          // Convert buffer to base64 (localStorage only supports strings)
          const bytes = new Uint8Array(buffer);
          let binaryString = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binaryString += String.fromCharCode(bytes[i]);
          }
          const base64 = window.btoa(binaryString);
          localStorage.setItem('oryx360_db', base64);
        } catch (e) {
          console.warn("💾 Browser: Could not save DB to localStorage (probably too large).", e);
        }
      }
    },
    file: {
      exportCSV: async (filename, content) => {
        console.log(`📥 Browser: Downloading ${filename}...`);
        try {
          const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.setAttribute('href', url);
          link.setAttribute('download', filename);
          link.style.visibility = 'hidden';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          return { success: true };
        } catch (e) {
          console.error("📥 Browser: Download failed", e);
          return { success: false, error: e.message };
        }
      }
    },
    app: {
      info: async () => ({ version: '4.0.0-browser', name: 'ORYX360' }),
      wasmPath: async () => 'sql-wasm.wasm'
    }
  };
}
