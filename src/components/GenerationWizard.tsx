import React, { useState } from 'react';
import { Template, BrandKit, Post, UserRole } from '../types';
import { Wand2, Sparkles, Image as ImageIcon, Play, ShieldAlert, Loader2 } from 'lucide-react';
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
  onSavePost,
  onCancel,
}) => {
  const { showToast } = useToast();

  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(initialTemplate || null);
  const [topicInput, setTopicInput] = useState<string>(initialTopic);
  const [hasConsent, setHasConsent] = useState<boolean>(false);
  const [contentType, setContentType] = useState<'image' | 'video'>('image');

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState<string>('');
  const [generatedMedia, setGeneratedMedia] = useState<string>('');
  const [hashtags, setHashtags] = useState<string[]>([]);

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
      const copyRes = await fetch('/api/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateName: selectedTemplate?.name || 'Voľné zadanie',
          topicInputs: { main: topicInput },
          brandKit,
          language: 'SK aj HU (dvojjazyčne)',
        }),
      });
      const copyData = await copyRes.json();

      if (copyData.data?.variants?.length > 0) {
        setGeneratedText(copyData.data.variants[0].caption);
        setHashtags(copyData.data.hashtags || []);
      } else {
        setGeneratedText('Nemohli sme vygenerovať text.');
      }

      if (contentType === 'image') {
        const imgRes = await fetch('/api/generate-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Veterinary clinic social media post about: ${topicInput}, high quality, professional photography, bright lighting`,
          }),
        });
        const imgData = await imgRes.json();
        if (imgData.url) setGeneratedMedia(imgData.url);
      } else {
        const vidRes = await fetch('/api/generate-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: `Short professional video for a vet clinic about ${topicInput}` }),
        });
        const vidData = await vidRes.json();
        if (vidData.operationName) {
          showToast('Generovanie videa', 'Video sa generuje na pozadí.');
          setGeneratedMedia('video_placeholder');
        } else {
          showToast('Chyba', 'Nepodarilo sa spustiť generovanie videa.');
        }
      }
    } catch (e) {
      console.error(e);
      showToast('Chyba', 'Generovanie zlyhalo.');
    } finally {
      setIsGenerating(false);
    }
  };

  const buildPost = (): Omit<Post, 'id'> => {
    const plats = selectedTemplate?.platforms || ['IG', 'FB'];
    const variants: Record<string, any> = {};
    plats.forEach(plat => {
      variants[plat] = {
        platform: plat,
        caption: generatedText + '\n\n' + hashtags.join(' '),
        hashtags,
        mediaUrl: generatedMedia,
        aspectRatio: '1:1',
      };
    });
    return {
      templateId: selectedTemplate?.id || 'custom',
      platforms: plats,
      variants,
      scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      scheduledTime: '10:00 AM',
      authorId: 'u1',
      brandKitId: brandKit.practiceId,
    } as any;
  };

  const handleSaveDraft = () => {
    onSavePost({ ...buildPost(), id: 'p_' + Date.now(), status: 'draft' } as Post);
  };

  const handleSaveReady = () => {
    // "Uložiť ako hotové" — saves with in_review status, does NOT publish anywhere
    onSavePost({ ...buildPost(), id: 'p_' + Date.now(), status: 'in_review' } as Post);
  };

  const applyRefinement = async () => {
    if (!refinementPrompt.trim()) return;
    const prompt = refinementPrompt;
    setRefinementPrompt('');
    setIsGenerating(true);
    try {
      const copyRes = await fetch('/api/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateName: 'Refinement',
          topicInputs: {
            main: `Uprav nasledovný text podľa inštrukcií. Pôvodný text: "${generatedText}". Inštrukcie: "${prompt}"`,
          },
          brandKit,
          language: 'SK aj HU (dvojjazyčne)',
        }),
      });
      const copyData = await copyRes.json();
      if (copyData.data?.variants?.length > 0) {
        setGeneratedText(copyData.data.variants[0].caption);
      }
    } catch (e) {
      console.error(e);
      showToast('Chyba', 'Úprava zlyhala.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: '#fafaf9' }}>
      {/* Header */}
      <div
        className="px-6 py-4 flex items-center justify-between shrink-0 border-b"
        style={{ backgroundColor: '#fff', borderColor: '#e5e2dc' }}
      >
        <div>
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: '#1e2a22' }}>
            <Wand2 className="w-4 h-4" style={{ color: '#c9a227' }} />
            AI Tvorba Príspevkov
          </h2>
          <p className="text-xs mt-0.5" style={{ color: '#8e9e94' }}>
            Vygenerujte obsah a grafiku v jednom kroku.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onCancel}
            className="text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
            style={{ color: '#586b60' }}
          >
            Zrušiť
          </button>
          <button
            onClick={handleSaveDraft}
            disabled={!generatedText || isGenerating}
            className="text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors disabled:opacity-40"
            style={{ border: '1px solid #e5e2dc', color: '#1e2a22', backgroundColor: '#f0eeea' }}
          >
            Uložiť koncept
          </button>
          <button
            onClick={handleSaveReady}
            disabled={!generatedText || isGenerating}
            className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ backgroundColor: '#134027', color: '#fff' }}
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: '#c9a227' }} />
            Uložiť ako hotové
          </button>
        </div>
      </div>

      {/* Note about save */}
      {generatedText && (
        <div
          className="mx-6 mt-3 px-4 py-2 text-[11px] rounded-lg"
          style={{ backgroundColor: '#fef9ec', border: '1px solid #f5edcc', color: '#92400e' }}
        >
          "Uložiť ako hotové" odošle príspevok na schválenie manažérovi. Reálna publikácia na sociálnych sieťach prebehne až po schválení v detaile príspevku.
        </div>
      )}

      <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
        {/* LEFT PANE: Config */}
        <div
          className="w-full lg:w-96 border-r overflow-y-auto p-6 space-y-5"
          style={{ backgroundColor: '#fff', borderColor: '#e5e2dc' }}
        >
          {/* Content type toggle */}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: '#1e2a22' }}>
              Typ obsahu
            </label>
            <div
              className="flex p-0.5 rounded-lg"
              style={{ backgroundColor: '#f0eeea', border: '1px solid #e5e2dc' }}
            >
              {(['image', 'video'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setContentType(type)}
                  className="flex-1 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  style={{
                    backgroundColor: contentType === type ? '#fff' : 'transparent',
                    color: contentType === type ? '#134027' : '#8e9e94',
                    boxShadow: contentType === type ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  }}
                >
                  {type === 'image' ? <ImageIcon className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {type === 'image' ? 'Obrázok' : 'Video'}
                </button>
              ))}
            </div>
          </div>

          {/* Template select */}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: '#1e2a22' }}>
              Šablóna
            </label>
            <select
              value={selectedTemplate?.id || 'freeform'}
              onChange={e =>
                setSelectedTemplate(
                  e.target.value === 'freeform'
                    ? null
                    : templates.find(t => t.id === e.target.value) || null
                )
              }
              className="w-full text-sm px-3 py-2.5 outline-none"
              style={{
                backgroundColor: '#fafaf9',
                border: '1px solid #e5e2dc',
                borderRadius: '8px',
                color: '#1e2a22',
              }}
            >
              <option value="freeform">Voľné zadanie</option>
              {templates.filter(t => !t.isStub).map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Topic textarea */}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: '#1e2a22' }}>
              O čom to má byť?
            </label>
            <textarea
              value={topicInput}
              onChange={e => setTopicInput(e.target.value)}
              placeholder="Napríklad: Nový prístroj na klinike, Tipy proti kliešťom, Príbeh pacienta..."
              className="w-full text-sm px-3 py-2.5 outline-none resize-none"
              style={{
                backgroundColor: '#fafaf9',
                border: '1px solid #e5e2dc',
                borderRadius: '8px',
                color: '#1e2a22',
                minHeight: '96px',
              }}
            />
          </div>

          {/* Consent checkbox */}
          {selectedTemplate?.requiresConsent && (
            <label
              className="flex items-start gap-2.5 p-3 rounded-lg cursor-pointer"
              style={{ backgroundColor: '#fef9ec', border: '1px solid #f5edcc' }}
            >
              <input
                type="checkbox"
                checked={hasConsent}
                onChange={e => setHasConsent(e.target.checked)}
                className="mt-0.5 cursor-pointer"
              />
              <div className="text-xs" style={{ color: '#92400e' }}>
                <span className="font-semibold flex items-center gap-1 mb-0.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> Súhlas pacienta
                </span>
                Potvrdzujem, že mám súhlas majiteľa zvieraťa so zverejnením údajov.
              </div>
            </label>
          )}

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={
              isGenerating ||
              !topicInput.trim() ||
              (selectedTemplate?.requiresConsent && !hasConsent)
            }
            className="w-full font-semibold py-3 rounded-lg cursor-pointer transition-opacity hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-40 text-sm"
            style={{ backgroundColor: '#134027', color: '#fff' }}
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" style={{ color: '#c9a227' }} />
            )}
            {isGenerating ? 'Generujem obsah...' : 'Vygenerovať príspevok'}
          </button>
        </div>

        {/* RIGHT PANE: Preview */}
        <div
          className="flex-1 p-6 overflow-y-auto flex justify-center items-start"
          style={{ backgroundColor: '#f6f5f2' }}
        >
          {!generatedText && !isGenerating ? (
            <div className="text-center my-auto pt-16">
              <Wand2 className="w-10 h-10 mx-auto mb-3 opacity-20" style={{ color: '#134027' }} />
              <p className="text-sm font-medium" style={{ color: '#8e9e94' }}>
                Zadajte tému a stlačte Generovať
              </p>
              <p className="text-xs mt-1" style={{ color: '#ccc8bf' }}>Náhľad sa zobrazí tu.</p>
            </div>
          ) : (
            <div className="w-full max-w-sm space-y-4">
              {/* Social card preview */}
              <div
                className="bg-white overflow-hidden shadow-sm"
                style={{ borderRadius: '12px', border: '1px solid #e5e2dc' }}
              >
                {/* Post header */}
                <div className="px-4 py-3 flex items-center gap-2.5 border-b" style={{ borderColor: '#f0eeea' }}>
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: '#134027' }}
                  >
                    {brandKit.clinicName.charAt(0)}
                  </div>
                  <span className="text-xs font-semibold" style={{ color: '#1e2a22' }}>
                    {brandKit.clinicName}
                  </span>
                </div>

                {/* Image area */}
                <div
                  className="aspect-square relative flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: '#f0eeea' }}
                >
                  {isGenerating ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.8)' }}>
                      <Loader2 className="w-7 h-7 animate-spin mb-2" style={{ color: '#134027' }} />
                      <span className="text-xs font-semibold" style={{ color: '#134027' }}>Generujem...</span>
                    </div>
                  ) : generatedMedia === 'video_placeholder' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center" style={{ backgroundColor: '#1e2a22', color: '#fff' }}>
                      <Play className="w-10 h-10 mb-2 opacity-60" />
                      <span className="text-xs font-semibold opacity-60">Video sa generuje...</span>
                    </div>
                  ) : generatedMedia ? (
                    <img src={generatedMedia} alt="Generated" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-10 h-10" style={{ color: '#ccc8bf' }} />
                  )}
                </div>

                {/* Caption */}
                <div className="p-4 space-y-2">
                  {isGenerating ? (
                    <div className="space-y-2">
                      {[75, 100, 85].map((w, i) => (
                        <div key={i} className="h-3 skeleton rounded" style={{ width: `${w}%` }} />
                      ))}
                    </div>
                  ) : (
                    <>
                      <textarea
                        className="w-full text-xs resize-none outline-none leading-relaxed"
                        style={{ color: '#1e2a22', minHeight: '80px' }}
                        value={generatedText}
                        onChange={e => setGeneratedText(e.target.value)}
                      />
                      {hashtags.length > 0 && (
                        <div className="text-xs font-medium" style={{ color: '#586b60' }}>
                          {hashtags.join(' ')}
                        </div>
                      )}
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
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing && !(e as any).keyCode === 229)
                        applyRefinement();
                    }}
                    placeholder="Vylepšiť text (napr. Daj to kratšie)..."
                    className="flex-1 text-xs px-3 py-2.5 outline-none"
                    style={{ backgroundColor: '#fff', border: '1px solid #e5e2dc', borderRadius: '8px', color: '#1e2a22' }}
                  />
                  <button
                    onClick={applyRefinement}
                    disabled={!refinementPrompt.trim()}
                    className="text-xs font-semibold px-4 py-2.5 rounded-lg cursor-pointer transition-colors disabled:opacity-40"
                    style={{ backgroundColor: '#fff', border: '1px solid #e5e2dc', color: '#134027' }}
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
