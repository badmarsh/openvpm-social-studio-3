import React, { useState, useEffect } from 'react';
import { MessageSquare, Phone, MoreVertical, Search, CheckCircle2, User, Send } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const InboxView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientData, setClientData] = useState<any[]>([]);
  const [customReply, setCustomReply] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const clientsRes = await fetch('/api/clients');
      const clientsJson = await clientsRes.json();
      setClientData(clientsJson);

      const res = await fetch('/api/logs');
      const data = await res.json();
      setLogs(data);
      if (data.length > 0 && !selectedClientId) {
        setSelectedClientId(data[0].clientId);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (logId: string, text: string) => {
    try {
      const res = await fetch(`/api/logs/${logId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ replyText: text })
      });
      if (res.ok) {
        showToast('Odoslané', 'Odpoveď bola odoslaná klientovi.');
        fetchLogs();
        setCustomReply('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Group by client
  const groupedLogs = logs.reduce((acc, log) => {
    if (!acc[log.clientId]) acc[log.clientId] = [];
    acc[log.clientId].push(log);
    return acc;
  }, {} as Record<string, any[]>);

  const clients = Object.keys(groupedLogs).map(clientId => {
    const clientLogs = groupedLogs[clientId];
    return {
      clientId,
      latestLog: clientLogs[0], // assume newest is first from API
      unread: clientLogs.some((l: any) => l.status === 'draft')
    };
  }).sort((a, b) => new Date(b.latestLog.timestamp).getTime() - new Date(a.latestLog.timestamp).getTime());

  const activeClientLogs = selectedClientId ? groupedLogs[selectedClientId] || [] : [];
  const displayLogs = [...activeClientLogs].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const getClientName = (id: string) => clientData.find(c => c.id === id)?.name || id;
  const activeClientName = displayLogs.length > 0 ? getClientName(displayLogs[0].clientId) : '';

  return (
    <div className="space-y-6 max-w-6xl mx-auto h-[80vh] flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-[#134027] tracking-tight">Omnichannel Inbox</h2>
          <p className="text-sm text-stone-500 font-medium mt-1">Všetka komunikácia na jednom mieste (E-mail, SMS, Instagram, FB).</p>
        </div>
      </div>
      
      <div className="flex-1 bg-white rounded-3xl border border-[#E8E1D5] shadow-sm flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 border-r border-[#E8E1D5] flex flex-col">
          <div className="p-4 border-b border-[#E8E1D5] space-y-3">
             <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="Vyhľadať správy..." className="w-full bg-[#FAF8F5] border border-[#E8E1D5] rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#134027]/20" />
             </div>
          </div>
          
          <div className="flex-1 overflow-y-auto">
             {loading && <div className="p-4 text-sm text-stone-400">Načítavam...</div>}
             {clients.map((c, i) => (
                <div key={i} onClick={() => setSelectedClientId(c.clientId)} className={`p-4 border-b border-[#E8E1D5] cursor-pointer hover:bg-[#FAF8F5] ${c.unread ? 'bg-emerald-50/30' : ''} ${selectedClientId === c.clientId ? 'bg-[#FAF8F5] border-l-4 border-l-[#134027]' : ''}`}>
                   <div className="flex justify-between items-start mb-1">
                     <span className="font-bold text-sm text-[#2D3748]">{getClientName(c.clientId)}</span>
                     <span className="text-[10px] font-medium text-stone-400">{new Date(c.latestLog.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                   </div>
                   <div className="flex items-center gap-2">
                     <div className="w-4 h-4 rounded bg-[#134027]/10 flex items-center justify-center shrink-0">
                       <MessageSquare className="w-2.5 h-2.5 text-blue-600" />
                     </div>
                     <p className="text-xs text-stone-500 truncate">{c.latestLog.messageContent || c.latestLog.originalMessage}</p>
                   </div>
                </div>
             ))}
          </div>
        </div>
        
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col bg-[#FAF8F5]">
           {selectedClientId ? (
             <>
               <div className="p-4 bg-white border-b border-[#E8E1D5] flex justify-between items-center">
                 <div>
                   <h3 className="font-bold text-[#2D3748]">{selectedClientId}</h3>
                   <p className="text-xs text-stone-500">Zákazník z databázy</p>
                 </div>
                 <button className="p-2 text-stone-400 hover:text-[#134027] rounded-lg hover:bg-stone-100">
                   <MoreVertical className="w-5 h-5" />
                 </button>
               </div>
               
               <div className="flex-1 p-6 overflow-y-auto space-y-4">
                  {displayLogs.map((log, i) => (
                    <div key={log.id} className="space-y-2">
                      {log.originalMessage && (
                        <div className="flex justify-start">
                          <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-[#E8E1D5] shadow-xs max-w-[80%]">
                            <p className="text-sm text-[#2D3748]">{log.originalMessage}</p>
                            <p className="text-[9px] text-stone-400 mt-1 text-right">{new Date(log.timestamp).toLocaleString()}</p>
                          </div>
                        </div>
                      )}
                      
                      {log.status === 'sent' && log.messageContent && !log.messageContent.startsWith('Instagram DM') && (
                        <div className="flex justify-end">
                          <div className="bg-[#134027] text-white p-3 rounded-2xl rounded-tr-none shadow-xs max-w-[80%]">
                            <p className="text-sm">{log.messageContent}</p>
                            <p className="text-[9px] text-teal-200 mt-1 text-right">{new Date(log.timestamp).toLocaleString()}</p>
                          </div>
                        </div>
                      )}

                      {log.status === 'draft' && log.suggestedReplies && log.suggestedReplies.length > 0 && (
                        <div className="mt-4 border border-amber-200 bg-amber-50 rounded-xl p-4">
                          <h4 className="text-xs font-bold text-amber-900 mb-2 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> AI Návrhy odpovedí (Zámer: {log.intent})
                          </h4>
                          <div className="space-y-2">
                            {log.suggestedReplies.map((reply: string, idx: number) => (
                              <button key={idx} onClick={() => handleSend(log.id, reply)} className="block w-full text-left p-3 bg-white rounded-lg border border-amber-100 text-sm text-[#2D3748] hover:border-amber-400 hover:bg-amber-100/50 transition-colors">
                                {reply}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
               </div>
               
               <div className="p-4 bg-white border-t border-[#E8E1D5]">
                  <div className="flex items-center gap-3">
                     <input 
                        type="text" 
                        value={customReply}
                        onChange={(e) => setCustomReply(e.target.value)}
                        placeholder="Napíšte odpoveď..." 
                        className="flex-1 bg-[#FAF8F5] border border-[#E8E1D5] rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#134027]/20" 
                     />
                     <button 
                        onClick={() => {
                          const draftLog = displayLogs.find(l => l.status === 'draft');
                          if (draftLog && customReply.trim()) handleSend(draftLog.id, customReply);
                        }}
                        disabled={!customReply.trim()}
                        className="bg-[#134027] text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-teal-900 transition-colors disabled:opacity-50"
                     >
                       <Send className="w-4 h-4" />
                     </button>
                  </div>
               </div>
             </>
           ) : (
             <div className="flex-1 flex items-center justify-center text-stone-400">
               Vyberte konverzáciu vľavo
             </div>
           )}
        </div>
      </div>
    </div>
  );
};
