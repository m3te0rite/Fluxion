// Electron entry shim for CRA preset in electron-builder.
// It forwards to the actual Electron main process in src/main/main.js
const path = require('path');
const entry = path.join(__dirname, '..', 'src', 'main', 'main.js');
require(entry);
