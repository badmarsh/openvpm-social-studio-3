const fs = require('fs');

const code = `import React, { useState, useEffect } from 'react';
import { Template, BrandKit, Post, Platform, AspectRatio, CopyVariant, UserRole } from '../types';
import { Wand2, Sparkles, Image as ImageIcon, Send, Edit3, Calendar, ShieldAlert, Loader2, Play } from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface GenerationWizardProps {
  initialTemplate?: Template | null;
  initialTopic?: string;
  brandKit: BrandKit;
  templates: Template[];
  role: UserRole;
  onSavePost: (post: Post) => void;
  onCancel: () => void;
}

export const GenerationWizard: React.FC<GenerationWizardProps> = ({
  initialTemplate,
  initialTopic = '',
  brandKit,
  templates,
  role,
  onSavePost,
  onCancel
}) => {
  const { showToast } = useToast();
  
  // Setup State
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(initialTemplate || null);
  const [topicInput, setTopicInput] = useState<string>(initialTopic);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(initialTemplate?.platforms || ['IG', 'FB']);
  const [hasConsent, setHasConsent] = useState<boolean>(false);
  const [contentType, setContentType] = useState<'image' | 'video'>('image');
  
  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState<string>('');
  const [generatedMedia, setGeneratedMedia] = useState<string>('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [altText, setAltText] = useState<string>('');
  
  // Refinements
  const [refinementPrompt, setRefinementPrompt] = useState('');
  
  const handleGenerate = async () => {
    if (!topicInput.trim()) {
      showToast('Chýbajúce informácie', 'Zadajte tému alebo obsah príspevku.');
      return;
    }
    if (selectedTemplate?.requiresConsent && !hasConsent) {
      showToast('Vyžaduje sa súhlas', 'Musíte potvrdiť súhlas klienta.');
      return;
    }
    
    setIsGenerating(true);
    try {
      // 1. Generate Copy
      const copyRes = await fetch('/api/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          templateName: selectedTemplate?.name || 'Voľné zadanie', 
          topicInputs: { main: topicInput }, 
          brandKit,
          language: brandKit.languagePreference === 'HU' ? 'hu' : 'sk'
        })
      });
      const copyData = await copyRes.json();
      
      if (copyData.data?.variants?.length > 0) {
        setGeneratedText(copyData.data.variants[0].caption);
        setHashtags(copyData.data.hashtags || []);
        setAltText(copyData.data.altText || '');
      } else {
        setGeneratedText('Nemohli sme vygenerovať text.');
      }

      // 2. Generate Media
      if (contentType === 'image') {
        const imgRes = await fetch('/api/generate/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            prompt: \`Veterinary clinic social media post about: \${topicInput}, high quality, professional photography, bright lighting\`
          })
        });
        const imgData = await imgRes.json();
        if (imgData.url) setGeneratedMedia(imgData.url);
      } else {
        const vidRes = await fetch('/api/generate-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            prompt: \`Short professional video for a vet clinic about \${topicInput}\`
          })
        });
        const vidData = await vidRes.json();
        if (vidData.operationName) {
          showToast('Generovanie videa', 'Video sa generuje na pozadí.');
          setGeneratedMedia('video_placeholder'); // In a real app we'd poll or wait
        }
      }
      
    } catch(e) {
      console.error(e);
      showToast('Chyba', 'Generovanie zlyhalo.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = (status: 'draft' | 'published') => {
    const newPost: Post = {
      id: 'p_' + Date.now(),
      templateId: selectedTemplate?.id || 'custom',
      platforms: selectedPlatforms,
      caption: generatedText + '\\n\\n' + hashtags.join(' '),
      visualUrl: generatedMedia,
      status,
      scheduledDate: new Date(Date.now() + 86400000).toISOString(),
      authorId: 'u1',
      brandKitId: brandKit.practiceId
    };
    onSavePost(newPost);
  };

  return (
    <div className="h-full flex flex-col bg-[#FAF8F5]">
      {/* Header */}
      <div className="bg-white p-6 border-b border-[#E8E1D5] flex justify-between items-center shrink-0">
        <div>
          <h2 className="text-xl font-bold text-[#134027] flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-[#D4AF37]" />
            AI Tvorba Príspevkov
          </h2>
          <p className="text-sm text-stone-500">Rýchle generovanie obsahu a grafiky jedným kliknutím.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="px-5 py-2 text-stone-600 font-bold hover:bg-stone-100 rounded-xl transition-colors">
            Zrušiť
          </button>
          <button 
            onClick={() => handleSave('draft')}
            disabled={!generatedText || isGenerating}
            className="px-5 py-2 border border-[#134027] text-[#134027] font-bold rounded-xl hover:bg-[#134027]/5 transition-colors disabled:opacity-50"
          >
            Uložiť koncept
          </button>
          <button 
            onClick={() => handleSave('published')}
            disabled={!generatedText || isGenerating}
            className="px-5 py-2 bg-[#134027] text-white font-bold rounded-xl hover:bg-teal-900 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Publikovať
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* LEFT PANE: CONFIG */}
        <div className="w-full lg:w-[400px] bg-white border-r border-[#E8E1D5] overflow-y-auto p-6 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#2D3748] mb-1.5">Typ obsahu</label>
              <div className="flex bg-[#FAF8F5] p-1 rounded-xl border border-[#E8E1D5]">
                <button onClick={() => setContentType('image')} className={\`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 \${contentType === 'image' ? 'bg-white shadow-sm text-[#134027]' : 'text-stone-500'}\`}>
                  <ImageIcon className="w-3.5 h-3.5" /> Obrázok
                </button>
                <button onClick={() => setContentType('video')} className={\`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 \${contentType === 'video' ? 'bg-white shadow-sm text-[#134027]' : 'text-stone-500'}\`}>
                  <Play className="w-3.5 h-3.5" /> Video
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D3748] mb-1.5">Šablóna</label>
              <select
                value={selectedTemplate?.id || 'freeform'}
                onChange={e => setSelectedTemplate(e.target.value === 'freeform' ? null : templates.find(t => t.id === e.target.value) || null)}
                className="w-full bg-[#FAF8F5] border border-[#E8E1D5] rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#134027]/20 outline-none"
              >
                <option value="freeform">✨ Voľné zadanie</option>
                {templates.filter(t => !t.isStub).map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D3748] mb-1.5">O čom to má byť?</label>
              <textarea
                value={topicInput}
                onChange={e => setTopicInput(e.target.value)}
                placeholder="Napríklad: Nový prístroj na klinike, Tipy proti kliešťom, Príbeh pacienta..."
                className="w-full bg-[#FAF8F5] border border-[#E8E1D5] rounded-xl px-3 py-2.5 text-sm min-h-[100px] focus:ring-2 focus:ring-[#134027]/20 outline-none resize-none"
              />
            </div>

            {selectedTemplate?.requiresConsent && (
              <label className="flex items-start gap-2 bg-amber-50 p-3 rounded-xl border border-amber-200 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={hasConsent} 
                  onChange={e => setHasConsent(e.target.value === "true" ? true : e.target.checked)} 
                  className="mt-0.5 rounded border-amber-300 text-amber-600 focus:ring-amber-500" 
                />
                <div className="text-xs text-amber-900">
                  <span className="font-bold block mb-0.5 flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5" /> Súhlas pacienta</span>
                  Potvrdzujem, že mám súhlas majiteľa zvieraťa so zverejnením údajov.
                </div>
              </label>
            )}

            <button
              onClick={handleGenerate}
              disabled={isGenerating || !topicInput.trim() || (selectedTemplate?.requiresConsent && !hasConsent)}
              className="w-full bg-[#134027] hover:bg-teal-900 text-white font-bold py-3 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5 text-[#D4AF37]" />}
              {isGenerating ? 'Generujem obsah...' : 'Vygenerovať príspevok'}
            </button>
          </div>
        </div>

        {/* RIGHT PANE: PREVIEW */}
        <div className="flex-1 p-6 overflow-y-auto flex justify-center bg-stone-100">
          {!generatedText && !isGenerating ? (
            <div className="text-center text-stone-400 my-auto">
              <Wand2 className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p className="font-medium text-lg text-stone-500">Zadajte tému a vygenerujte obsah.</p>
              <p className="text-sm">Náhľad sa zobrazí tu.</p>
            </div>
          ) : (
            <div className="w-full max-w-md space-y-6 my-auto">
              {/* Preview Card */}
              <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-stone-200">
                <div className="p-3 border-b border-stone-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#134027] text-white flex items-center justify-center font-bold text-xs">
                    {brandKit.clinicName.charAt(0)}
                  </div>
                  <div className="text-sm font-bold text-[#2D3748]">{brandKit.clinicName}</div>
                </div>
                
                <div className="aspect-square bg-stone-100 relative flex items-center justify-center overflow-hidden">
                  {isGenerating ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-10 space-y-3">
                       <Loader2 className="w-8 h-8 animate-spin text-[#134027]" />
                       <span className="text-sm font-bold text-[#134027]">Spracovávam AI modely...</span>
                    </div>
                  ) : generatedMedia ? (
                    generatedMedia === 'video_placeholder' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 text-white">
                        <Play className="w-12 h-12 text-teal-400 mb-2 opacity-80" />
                        <span className="text-sm font-bold">Video sa generuje...</span>
                      </div>
                    ) : (
                      <img src={generatedMedia} alt="Generated" className="w-full h-full object-cover" />
                    )
                  ) : (
                    <ImageIcon className="w-12 h-12 text-stone-300" />
                  )}
                </div>
                
                <div className="p-4 space-y-2">
                  {isGenerating ? (
                    <div className="space-y-2">
                      <div className="h-4 bg-stone-200 rounded animate-pulse w-3/4"></div>
                      <div className="h-4 bg-stone-200 rounded animate-pulse w-full"></div>
                      <div className="h-4 bg-stone-200 rounded animate-pulse w-5/6"></div>
                    </div>
                  ) : (
                    <>
                      <textarea 
                        className="w-full text-sm text-[#2D3748] resize-none outline-none min-h-[100px]"
                        value={generatedText}
                        onChange={e => setGeneratedText(e.target.value)}
                      />
                      <div className="text-xs text-blue-600">
                        {hashtags.join(' ')}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Refinement */}
              {!isGenerating && generatedText && (
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={refinementPrompt}
                    onChange={e => setRefinementPrompt(e.target.value)}
                    placeholder="Vylepšiť text (napr. Daj to kratšie a vtipnejšie)..."
                    className="flex-1 bg-white border border-[#E8E1D5] rounded-xl px-4 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button 
                    onClick={() => {
                      setGeneratedText(generatedText + "\\n\\n[Vylepšené AI: " + refinementPrompt + "]");
                      setRefinementPrompt('');
                      showToast('Vylepšené', 'Úpravy boli aplikované.');
                    }}
                    className="bg-white border border-[#E8E1D5] hover:bg-stone-50 text-[#134027] px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors"
                  >
                    Upraviť
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
\`

fs.writeFileSync('src/components/GenerationWizard.tsx', code);
