import React, { useState, useRef } from 'react';
import { Mic, Square, Loader2, Stethoscope, Save, FileText } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { marked } from 'marked';

export const AIScribeView: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [soapNote, setSoapNote] = useState<string>('');
  const [socialVariants, setSocialVariants] = useState<any[]>([]);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const { showToast } = useToast();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioURL(url);
        await processAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      showToast('Chyba', 'Nepodarilo sa získať prístup k mikrofónu.');
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAudioURL(url);
      processAudio(file, file.type);
    }
  };

  const processAudio = async (blob: Blob, mimeType: string = 'audio/webm') => {
    setLoading(true);
    setTranscription('');
    
    try {
      // Convert blob to base64
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64data = reader.result?.toString().split(',')[1];
        if (!base64data) return;

        const res = await fetch('/api/transcribe-and-generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64: base64data, mimeType })
        });
        const data = await res.json();
        
        if (data.soapNote || data.transcript) {
          setSoapNote(data.soapNote || data.transcript || '');
          if (data.socialPostVariants) {
            setSocialVariants(data.socialPostVariants);
          }
          showToast('Hotovo', 'Záznam bol úspešne prepísaný.');
        }
        setLoading(false);
      };
    } catch (e) {
      showToast('Chyba', 'Prepis zlyhal.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-[#134027] tracking-tight">AI Scribe (Digitálny Asistent)</h2>
        <p className="text-sm text-stone-500 font-medium mt-1">Automatický prepis vyšetrenia do SOAP záznamu bez písania.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl border border-[#E8E1D5] p-8 shadow-sm text-center flex flex-col items-center justify-center min-h-[400px]">
          <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-8 shadow-xl transition-all ${isRecording ? 'bg-red-50 animate-pulse border-4 border-red-200' : 'bg-emerald-50 border border-emerald-100'}`}>
            {isRecording ? (
              <Mic className="w-12 h-12 text-red-500" />
            ) : (
              <Stethoscope className="w-12 h-12 text-[#134027]" />
            )}
          </div>
          
          <h3 className="text-xl font-bold text-[#2D3748] mb-2">
            {isRecording ? 'Nahrávam vyšetrenie...' : 'Pripravený počúvať'}
          </h3>
          <p className="text-sm text-stone-500 mb-8 max-w-sm">
            Kliknite na tlačidlo a začnite hovoriť počas vyšetrenia. AI vyfiltruje dôležité medicínske fakty a vytvorí štruktúrovaný SOAP záznam.
          </p>

          {isRecording ? (
            <button 
              onClick={stopRecording}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-8 rounded-full shadow-md flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Square className="w-5 h-5 fill-current" /> Zastaviť nahrávanie
            </button>
          ) : (
            <div className="flex flex-col gap-3">
              <button 
                onClick={startRecording}
                disabled={loading}
                className="bg-[#134027] hover:bg-teal-900 text-white font-bold py-3 px-8 rounded-full shadow-md flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
              >
                <Mic className="w-5 h-5" /> Začať nahrávanie
              </button>
              
              <label className="bg-[#FAF8F5] hover:bg-[#E8E1D5] text-[#2D3748] border border-[#E8E1D5] font-bold py-2.5 px-8 rounded-full shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50">
                <FileText className="w-4 h-4" /> Nahrávať Audio (Pre testovanie)
                <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} disabled={loading} />
              </label>
              <p className="text-[10px] text-stone-400">Podpora pre slovenčinu a iné jazyky</p>
            </div>
          )}

          {audioURL && !isRecording && (
            <div className="mt-8 w-full max-w-xs">
              <audio src={audioURL} controls className="w-full" />
            </div>
          )}
        </div>

                <div className="bg-white rounded-3xl border border-[#E8E1D5] p-6 shadow-sm flex flex-col h-full min-h-[400px]">
          <div className="flex items-center justify-between mb-4 border-b border-[#E8E1D5] pb-4">
            <h3 className="font-bold text-[#2D3748] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#134027]" /> Výstup Asistenta
            </h3>
            {soapNote && (
              <button onClick={() => showToast('Uložené', 'SOAP bol uložený do systému (Mock).')} className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Uložiť do karty
              </button>
            )}
          </div>
          <div className="flex-1 bg-[#FAF8F5] rounded-xl border border-[#E8E1D5] p-6 overflow-y-auto max-w-none text-stone-700">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full text-stone-400 space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-[#134027]" />
                <p className="font-medium animate-pulse text-[#134027]">Spracovávam medicínsky záznam a copy...</p>
              </div>
            ) : soapNote ? (
              <div className="space-y-6">
                <div>
                  <h4 className="font-extrabold text-[#134027] mb-2 uppercase text-xs tracking-wider">Klinický SOAP Záznam</h4>
                  <div className="prose prose-sm max-w-none bg-white p-4 rounded-xl border border-[#E8E1D5]" dangerouslySetInnerHTML={{ __html: marked(soapNote) as string }} />
                </div>
                {socialVariants && socialVariants.length > 0 && (
                  <div>
                    <h4 className="font-extrabold text-indigo-700 mb-2 uppercase text-xs tracking-wider">Návrhy na Sociálne Siete</h4>
                    <div className="space-y-3">
                      {socialVariants.map((v: any, idx: number) => (
                        <div key={idx} className="bg-white p-4 rounded-xl border border-indigo-100 shadow-sm">
                          <span className="inline-block px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded uppercase mb-2">{v.type}</span>
                          <p className="text-sm text-stone-700">{v.caption}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-stone-400">
                <p className="italic text-center">Zatiaľ žiadny prepis.<br/>Záznam sa objaví tu vo formáte SOAP.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
