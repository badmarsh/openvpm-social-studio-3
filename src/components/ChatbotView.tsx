import React, { useState, useRef, useEffect } from 'react';
import { Bot, MessageSquare, Send, User, Loader2 } from 'lucide-react';
import { BrandKit } from '../types';

interface Message {
  role: 'user' | 'model';
  text: string;
}

export const ChatbotView: React.FC<{ brandKit: BrandKit }> = ({ brandKit }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Dobrý deň! Som virtuálny asistent ' + brandKit.clinicName + '. Ako vám môžem pomôcť? (Napríklad: "Môj pes zvracia", "Chcem objednať mačku na očkovanie")' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch('/api/chatbot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, history: messages })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'model', text: data.reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'model', text: 'Prepáčte, vyskytla sa chyba pri spojení so serverom.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 h-[80vh] flex flex-col max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#134027] tracking-tight">AI Chatbot & Triage</h2>
        <p className="text-sm text-stone-500 font-medium mt-1">Automatizované vybavovanie dopytov a triage pacientov s rešpektom k Fear-Free prístupu.</p>
      </div>
      
      <div className="flex-1 bg-white rounded-3xl border border-[#E8E1D5] shadow-sm flex flex-col overflow-hidden">
        <div className="bg-[#134027] p-4 flex items-center gap-3">
          <div className="bg-white p-2 rounded-full">
            <Bot className="w-6 h-6 text-[#134027]" />
          </div>
          <div>
            <h3 className="font-bold text-white">Virtuálna Recepcia</h3>
            <p className="text-teal-200 text-xs">Poháňané pomocou Gemini</p>
          </div>
        </div>
        
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-[#FAF8F5]">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] p-4 rounded-2xl shadow-sm ${msg.role === 'user' ? 'bg-[#134027] text-white rounded-tr-none' : 'bg-white border border-[#E8E1D5] text-[#2D3748] rounded-tl-none'}`}>
                <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white p-4 rounded-2xl border border-[#E8E1D5] text-[#2D3748] rounded-tl-none shadow-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#134027]" />
                <span className="text-xs font-medium text-stone-500">Píše...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        
        <div className="p-4 bg-white border-t border-[#E8E1D5]">
          <div className="flex items-center gap-3">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Napíšte správu..."
              className="flex-1 bg-[#FAF8F5] border border-[#E8E1D5] rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#134027]/20"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="bg-[#134027] hover:bg-teal-900 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
