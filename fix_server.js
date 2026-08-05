import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf8');

const regex = /const prompt = `Vypočuj si[\s\S]*?}`;/m;
const replacement = `const prompt = \`Vypočuj si nasledujúci hlasový záznam od veterinára.
1. Vytvor klinický SOAP záznam (Subjective, Objective, Assessment, Plan) v slovenskom jazyku.
2. Na základe prípadu vygeneruj 3 varianty príspevku na sociálne siete (edukačný, dramatický, vtipný) v slovenskom jazyku s ohľadom na GDPR.
3. Pridaj povinné upozornenie.

Vráť striktný JSON vo formáte:
{
  "soapNote": "S - Subjective: ...\\nO - Objective: ...\\nA - Assessment: ...\\nP - Plan: ...",
  "socialPostVariants": [
    { "type": "edukačný", "caption": "..." },
    { "type": "dramatický", "caption": "..." },
    { "type": "vtipný", "caption": "..." }
  ],
  "disclaimer": "Toto nie je náhrada za veterinárne vyšetrenie."
}\`;`;

code = code.replace(regex, replacement);
fs.writeFileSync('server.ts', code);
