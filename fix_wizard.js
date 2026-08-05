const fs = require('fs');
let code = fs.readFileSync('src/components/GenerationWizard.tsx', 'utf8');
code = code.replace("'/api/generate/image'", "'/api/generate-image'");
code = code.replace(/language:\s*'sk'/g, "language: 'sk/hu (bilingual)'");

const saveReplacement = `  const handleSave = (status: 'draft' | 'published') => {
    const plats = selectedTemplate?.platforms || ['IG', 'FB'];
    const variants: Record<string, any> = {};
    plats.forEach(plat => {
      variants[plat] = {
        platform: plat,
        caption: generatedText + '\\n\\n' + hashtags.join(' '),
        hashtags: hashtags,
        mediaUrl: generatedMedia,
        aspectRatio: '1:1',
      };
    });

    const newPost: Post = {
      id: 'p_' + Date.now(),
      templateId: selectedTemplate?.id || 'custom',
      platforms: plats,
      variants,
      status,
      scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      scheduledTime: '10:00 AM',
      authorId: 'u1',
      brandKitId: brandKit.practiceId
    };
    onSavePost(newPost);
  };`;

// replace handleSave
code = code.replace(/const handleSave =.*?onSavePost\(newPost\);\n  };/s, saveReplacement);

fs.writeFileSync('src/components/GenerationWizard.tsx', code);
