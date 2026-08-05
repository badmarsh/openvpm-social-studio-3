import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf8');
code = code.replace(/\\n\}\`;\`;/g, '\\n}\\`;');
fs.writeFileSync('server.ts', code);
