import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf8');

const replacement = `  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        prompt,
        { inlineData: { data: audioBase64, mimeType: mimeType || 'audio/webm' } }
      ],
      config: { responseMimeType: 'application/json' }
    });`;

code = code.replace(/  try {\n    }\);/g, replacement);
fs.writeFileSync('server.ts', code);
