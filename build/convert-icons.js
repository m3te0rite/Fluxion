/**
 * Convert Fluxion icon.png to all required formats
 */

const fs = require('fs');
const path = require('path');

// For now, just copy the PNG to the required locations
// We'll need proper conversion tools for .ico and .icns formats

const iconSource = path.join(__dirname, '../../icon.png');
const resourcesDir = path.join(__dirname, '../resources');

console.log('Converting Fluxion icons...');
console.log('Source:', iconSource);

if (!fs.existsSync(iconSource)) {
	console.error('ERROR: icon.png not found at', iconSource);
	process.exit(1);
}

// Copy to Linux resources
const linuxIcon = path.join(resourcesDir, 'linux/fluxion.png');
fs.copyFileSync(iconSource, linuxIcon);
console.log('✓ Created', linuxIcon);

// Copy to server resources (multiple sizes needed)
const serverIcon192 = path.join(resourcesDir, 'server/code-192.png');
const serverIcon512 = path.join(resourcesDir, 'server/code-512.png');
fs.copyFileSync(iconSource, serverIcon192);
fs.copyFileSync(iconSource, serverIcon512);
console.log('✓ Created server icons');

// Copy to Windows resources (will need .ico conversion)
const win32Icon150 = path.join(resourcesDir, 'win32/code_150x150.png');
const win32Icon70 = path.join(resourcesDir, 'win32/code_70x70.png');
fs.copyFileSync(iconSource, win32Icon150);
fs.copyFileSync(iconSource, win32Icon70);
console.log('✓ Created Windows PNG icons');

console.log('\n⚠️  MANUAL STEPS REQUIRED:');
console.log('1. Convert icon.png to .ico format for Windows:');
console.log('   - Use online tool: https://convertio.co/png-ico/');
console.log('   - Upload icon.png');
console.log('   - Download as code.ico');
console.log('   - Place in vscode/resources/win32/code.ico');
console.log('');
console.log('2. Convert icon.png to .icns format for macOS:');
console.log('   - Use online tool: https://cloudconvert.com/png-to-icns');
console.log('   - Upload icon.png');
console.log('   - Download as code.icns');
console.log('   - Place in vscode/resources/darwin/code.icns');
console.log('');
console.log('3. Create installer images for Windows (optional):');
console.log('   - inno-big-*.bmp (164x314 pixels)');
console.log('   - inno-small-*.bmp (55x55 pixels)');
console.log('   - Place in vscode/resources/win32/');
