const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const oldPrompt = `const prompt = \`Vypočuj si nasledujúci hlasový záznam od veterinára.
1. Vytvor krátky prepis (transcript).
2. Na základe prípadu vygeneruj 3 varianty príspevku na sociálne siete (edukačný, dramatický, vtipný) v slovenskom jazyku.
3. Pridaj povinné upozornenie: "Toto nie je náhrada za veterinárne vyšetrenie."

Vráť striktný JSON vo formáte:
{
  "transcript": "Prepis...",
  "socialPostVariants": [
    { "type": "edukačný", "caption": "..." },
    { "type": "dramatický", "caption": "..." },
    { "type": "vtipný", "caption": "..." }
  ],
  "disclaimer": "Toto nie je náhrada za veterinárne vyšetrenie."
}\`;`;

const newPrompt = `const prompt = \`Vypočuj si nasledujúci hlasový záznam od veterinára.
1. Vytvor klinický SOAP záznam (Subjective, Objective, Assessment, Plan).
2. Na základe prípadu vygeneruj 3 varianty príspevku na sociálne siete (edukačný, dramatický, vtipný) v slovenskom jazyku s ohľadom na GDPR (žiadne mená bez súhlasu).
3. Pridaj povinné upozornenie.

Vráť striktný JSON vo formáte:
{
  "soapNote": "Klinický SOAP záznam (markdown)...",
  "socialPostVariants": [
    { "type": "edukačný", "caption": "..." },
    { "type": "dramatický", "caption": "..." },
    { "type": "vtipný", "caption": "..." }
  ],
  "disclaimer": "Toto nie je náhrada za veterinárne vyšetrenie."
}\`;`;

code = code.replace(oldPrompt, newPrompt);
fs.writeFileSync('server.ts', code);
