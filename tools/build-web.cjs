/* Copies the game files into www/ for the Android app (Capacitor's webDir). Run: npm run build:web */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), www = path.join(root, 'www');
const keep = ['index.html', 'privacy.html', 'manifest.webmanifest', 'css', 'js', 'fonts', 'audio', 'icons'];
fs.rmSync(www, { recursive: true, force: true });
for (const f of keep) fs.cpSync(path.join(root, f), path.join(www, f), { recursive: true, filter: s => !/README\.md$/.test(s) });
console.log('www/ ready:', fs.readdirSync(www).join(', '));
