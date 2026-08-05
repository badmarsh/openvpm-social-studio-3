import React, { useState, useEffect } from 'react';
import { MessageSquare, MoreVertical, CheckCircle2, Send } from 'lucide-react';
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
        body: JSON.stringify({ replyText: text }),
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

  const getClientName = (id: string) => {
    const found = clientData.find(c => c.id === id);
    return found?.name || null; // return null if not found so we can show a fallback
  };

  const getDisplayName = (id: string) => {
    const name = getClientName(id);
    if (name) return name;
    // Format raw id slightly better as a last resort
    return id.charAt(0).toUpperCase() + id.slice(1);
  };

  // Group by client
  const groupedLogs = logs.reduce((acc, log) => {
    if (!acc[log.clientId]) acc[log.clientId] = [];
    acc[log.clientId].push(log);
    return acc;
  }, {} as Record<string, any[]>);

  const clients = Object.keys(groupedLogs)
    .map(clientId => ({
      clientId,
      latestLog: groupedLogs[clientId][0],
      unread: groupedLogs[clientId].some((l: any) => l.status === 'draft'),
    }))
    .sort(
      (a, b) =>
        new Date(b.latestLog.timestamp).getTime() - new Date(a.latestLog.timestamp).getTime()
    );

  const activeClientLogs = selectedClientId ? groupedLogs[selectedClientId] || [] : [];
  const displayLogs = [...activeClientLogs].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto h-[82vh] flex flex-col">
      {/* Page title */}
      <div>
        <h2 className="text-xl font-bold" style={{ color: '#1e2a22' }}>
          Omnichannel Inbox
        </h2>
        <p className="text-xs mt-0.5" style={{ color: '#8e9e94' }}>
          E-mail, SMS, Instagram, Facebook — všetka komunikácia na jednom mieste.
        </p>
      </div>

      <div
        className="flex-1 flex overflow-hidden"
        style={{ borderRadius: '12px', border: '1px solid #e5e2dc', backgroundColor: '#fff' }}
      >
        {/* Conversation list */}
        <div className="w-72 shrink-0 flex flex-col border-r" style={{ borderColor: '#e5e2dc' }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: '#e5e2dc', backgroundColor: '#fafaf9' }}>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8e9e94' }}>
              Konverzácie
            </p>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {loading && (
              <div className="p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full skeleton shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 skeleton rounded w-3/4" />
                      <div className="h-2.5 skeleton rounded w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {clients.map((c, i) => {
              const active = selectedClientId === c.clientId;
              const displayName = getDisplayName(c.clientId);
              const initials = displayName
                .split(' ')
                .map((n: string) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              return (
                <div
                  key={i}
                  onClick={() => setSelectedClientId(c.clientId)}
                  className="px-4 py-3 cursor-pointer transition-colors border-b flex items-start gap-3"
                  style={{
                    borderColor: '#f0eeea',
                    backgroundColor: active ? '#f0f7f3' : 'transparent',
                    borderLeft: active ? '3px solid #134027' : '3px solid transparent',
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = '#fafaf9'; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  {/* Avatar */}
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ backgroundColor: active ? '#134027' : '#e8f2ec', color: active ? '#fff' : '#134027' }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-semibold truncate" style={{ color: '#1e2a22' }}>
                        {displayName}
                      </span>
                      <span className="text-[10px] shrink-0 ml-1" style={{ color: '#8e9e94' }}>
                        {new Date(c.latestLog.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] truncate" style={{ color: '#8e9e94' }}>
                      {c.latestLog.messageContent || c.latestLog.originalMessage}
                    </p>
                  </div>
                  {c.unread && (
                    <div
                      className="w-2 h-2 rounded-full shrink-0 mt-1"
                      style={{ backgroundColor: '#c9a227' }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col" style={{ backgroundColor: '#fafaf9' }}>
          {selectedClientId ? (
            <>
              {/* Chat header */}
              <div
                className="px-5 py-3.5 flex items-center justify-between border-b"
                style={{ backgroundColor: '#fff', borderColor: '#e5e2dc' }}
              >
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: '#1e2a22' }}>
                    {getDisplayName(selectedClientId)}
                  </h3>
                  <p className="text-[11px]" style={{ color: '#8e9e94' }}>Zákazník z databázy</p>
                </div>
                <button
                  className="p-2 rounded-lg cursor-pointer transition-colors"
                  style={{ color: '#8e9e94' }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f0eeea')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 px-5 py-4 overflow-y-auto custom-scrollbar space-y-4">
                {displayLogs.map(log => (
                  <div key={log.id} className="space-y-2">
                    {log.originalMessage && (
                      <div className="flex justify-start">
                        <div
                          className="max-w-[72%] px-4 py-2.5 shadow-xs"
                          style={{ backgroundColor: '#fff', border: '1px solid #e5e2dc', borderRadius: '12px 12px 12px 4px' }}
                        >
                          <p className="text-xs leading-relaxed" style={{ color: '#1e2a22' }}>
                            {log.originalMessage}
                          </p>
                          <p className="text-[9px] mt-1 text-right" style={{ color: '#8e9e94' }}>
                            {new Date(log.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    )}

                    {log.status === 'sent' &&
                      log.messageContent &&
                      !log.messageContent.startsWith('Instagram DM') && (
                        <div className="flex justify-end">
                          <div
                            className="max-w-[72%] px-4 py-2.5 shadow-xs"
                            style={{ backgroundColor: '#134027', borderRadius: '12px 12px 4px 12px' }}
                          >
                            <p className="text-xs leading-relaxed text-white">{log.messageContent}</p>
                            <p className="text-[9px] mt-1 text-right" style={{ color: 'rgba(255,255,255,0.5)' }}>
                              {new Date(log.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}

                    {log.status === 'draft' &&
                      log.suggestedReplies?.length > 0 && (
                        <div
                          className="mt-3 p-3 rounded-xl"
                          style={{ border: '1px solid #f5edcc', backgroundColor: '#fef9ec' }}
                        >
                          <h4
                            className="text-xs font-semibold mb-2 flex items-center gap-1"
                            style={{ color: '#92400e' }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            AI Návrhy odpovedí — zámer: {log.intent}
                          </h4>
                          <div className="space-y-1.5">
                            {log.suggestedReplies.map((reply: string, idx: number) => (
                              <button
                                key={idx}
                                onClick={() => handleSend(log.id, reply)}
                                className="block w-full text-left px-3 py-2 text-xs cursor-pointer transition-colors rounded-lg"
                                style={{ backgroundColor: '#fff', border: '1px solid #f5edcc', color: '#1e2a22' }}
                                onMouseEnter={e => (e.currentTarget.style.borderColor = '#c9a227')}
                                onMouseLeave={e => (e.currentTarget.style.borderColor = '#f5edcc')}
                              >
                                {reply}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                ))}
              </div>

              {/* Reply input */}
              <div
                className="px-5 py-3.5 border-t"
                style={{ backgroundColor: '#fff', borderColor: '#e5e2dc' }}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customReply}
                    onChange={e => setCustomReply(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        const draftLog = displayLogs.find(l => l.status === 'draft');
                        if (draftLog && customReply.trim()) handleSend(draftLog.id, customReply);
                      }
                    }}
                    placeholder="Napíšte odpoveď..."
                    className="flex-1 text-sm px-4 py-2.5 outline-none"
                    style={{ backgroundColor: '#fafaf9', border: '1px solid #e5e2dc', borderRadius: '8px', color: '#1e2a22' }}
                  />
                  <button
                    onClick={() => {
                      const draftLog = displayLogs.find(l => l.status === 'draft');
                      if (draftLog && customReply.trim()) handleSend(draftLog.id, customReply);
                    }}
                    disabled={!customReply.trim()}
                    className="p-2.5 rounded-lg cursor-pointer transition-opacity disabled:opacity-40 hover:opacity-90"
                    style={{ backgroundColor: '#134027', color: '#fff' }}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="w-8 h-8 mx-auto mb-3 opacity-20" style={{ color: '#134027' }} />
                <p className="text-sm" style={{ color: '#8e9e94' }}>Vyberte konverzáciu vľavo</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
