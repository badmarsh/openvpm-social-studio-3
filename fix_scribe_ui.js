import fs from 'fs';
let code = fs.readFileSync('src/components/AIScribeView.tsx', 'utf8');

// Add states
code = code.replace(
  'const [transcription, setTranscription] = useState<string>(\'\');',
  'const [soapNote, setSoapNote] = useState<string>(\'\');\n  const [socialVariants, setSocialVariants] = useState<any[]>([]);'
);

// Update processing logic
const oldProcessing = `        if (data.transcript) {
          // Format transcript and variants to display beautifully
          let combined = \`### Prepis\\n\${data.transcript}\\n\\n\`;
          if (data.socialPostVariants) {
            combined += \`### Návrhy na Sociálne Siete\\n\`;
            data.socialPostVariants.forEach((v: any) => {
              combined += \`**\${v.type.toUpperCase()}**:\\n\${v.caption}\\n\\n\`;
            });
          }
          if (data.disclaimer) {
            combined += \`\\n*\${data.disclaimer}*\`;
          }
          setTranscription(combined);
          showToast('Hotovo', 'Záznam bol úspešne prepísaný.');
        }`;
        
const newProcessing = `        if (data.soapNote || data.transcript) {
          setSoapNote(data.soapNote || data.transcript || '');
          if (data.socialPostVariants) {
            setSocialVariants(data.socialPostVariants);
          }
          showToast('Hotovo', 'Záznam bol úspešne prepísaný.');
        }`;

code = code.replace(oldProcessing, newProcessing);

fs.writeFileSync('src/components/AIScribeView.tsx', code);
