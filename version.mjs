/* Nach jeder Änderung am Spiel einmal ausführen: node version.mjs
   Trägt alle Dateien und eine neue Versionsnummer in sw.js ein, damit die Geräte das Update laden. */
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const hier = fileURLToPath(new URL('.', import.meta.url)), alle = [], ohne = ['sw.js', 'einrichtung.js', 'datenschutz.html'];
const geh = d => { for (const e of fs.readdirSync(hier + d, { withFileTypes: true })) { const p = d + e.name; if (e.name[0] === '.' || e.name === 'node_modules') continue; if (e.isDirectory()) geh(p + '/'); else if (/\.(js|css|html|png|woff2|webmanifest)$/.test(p) && !ohne.includes(p) && !/1024/.test(p)) alle.push(p); } }; geh(''); alle.sort();
const h = createHash('sha256'); for (const f of alle) h.update(f).update(fs.readFileSync(hier + f));
const s = fs.readFileSync(hier + 'sw.js', 'utf8').replace(/const VERSION = .*;/, () => `const VERSION = 'schrottgenie-${h.digest('hex').slice(0, 12)}', DATEIEN = ${JSON.stringify(['./', ...alle.filter(f => f !== 'index.html')])};`); fs.writeFileSync(hier + 'sw.js', s); console.log(alle.length + ' Dateien eingetragen');
