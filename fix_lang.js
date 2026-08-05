import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(/Target Platforms: \$\{\(platforms \|\| \['IG', 'FB'\]\)\.join\(', '\)\}/, 
  "Target Platforms: ${(platforms || ['IG', 'FB']).join(', ')}\\nLanguage Required: ${language || 'sk'}");

fs.writeFileSync('server.ts', code);
