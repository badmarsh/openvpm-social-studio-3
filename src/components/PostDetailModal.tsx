import React, { useState } from 'react';
import { Post, UserRole, PostStatus } from '../types';
import { StatusBadge } from './Dashboard';
import {
  X,
  CheckCircle2,
  Clock,
  Send,
  Edit3,
  MessageSquare,
  Trash2,
  History,
  Calendar,
  Copy,
  Check,
  ChevronDown,
} from 'lucide-react';

interface PostDetailModalProps {
  post: Post;
  role: UserRole;
  onClose: () => void;
  onUpdatePostStatus: (postId: string, newStatus: PostStatus, note?: string) => void;
  onSavePostChanges: (updated: Post) => void;
  onDeletePost: (postId: string) => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  role,
  onClose,
  onUpdatePostStatus,
  onSavePostChanges,
  onDeletePost,
}) => {
  const [activePlatform, setActivePlatform] = useState<string>(
    Object.keys(post.variants)[0] || 'IG'
  );
  const [editedCaption, setEditedCaption] = useState<string>(
    post.variants[activePlatform]?.caption || ''
  );
  const [requestChangesNote, setRequestChangesNote] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const currentVariant = post.variants[activePlatform] || Object.values(post.variants)[0];

  const [isPublishing, setIsPublishing] = useState(false);
  const handlePublishToPostiz = async () => {
    setIsPublishing(true);
    try {
      const res = await fetch('/api/publish/postiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          imageUrl: post.assetUrl || currentVariant?.mediaUrl,
          caption: editedCaption,
          platforms: post.platforms || [activePlatform],
        }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdatePostStatus(post.id, 'published');
      }
    } catch (err) {
      console.error(err);
    }
    setIsPublishing(false);
  };

  const handleSaveCaptionEdit = () => {
    const updatedPost: Post = {
      ...post,
      variants: {
        ...post.variants,
        [activePlatform]: { ...currentVariant, caption: editedCaption },
      },
    };
    onSavePostChanges(updatedPost);
    setIsEditing(false);
  };

  const platformLabel = (p: string) =>
    p === 'IG' ? 'Instagram' : p === 'FB' ? 'Facebook' : 'Google Business';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" style={{ backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}>
      <div
        className="bg-white w-full max-w-3xl my-8 overflow-hidden"
        style={{ borderRadius: '12px', border: '1px solid #e5e2dc', boxShadow: '0 24px 64px rgba(0,0,0,0.14)' }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 flex items-center justify-between border-b"
          style={{ backgroundColor: '#fafaf9', borderColor: '#e5e2dc' }}
        >
          <div className="flex items-center gap-3">
            <StatusBadge status={post.status} />
            <div>
              <h3 className="text-sm font-semibold" style={{ color: '#1e2a22' }}>
                Detaily príspevku
              </h3>
              <p className="text-[11px]" style={{ color: '#8e9e94' }}>
                {post.createdBy} &bull; {post.scheduledDate} {post.scheduledTime || ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer transition-colors"
            style={{ color: '#8e9e94' }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f0eeea')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[76vh] overflow-y-auto">
          {/* Platform Tabs */}
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: '#e5e2dc' }}>
            <div className="flex items-center gap-1.5">
              {Object.keys(post.variants).map(p => (
                <button
                  key={p}
                  onClick={() => {
                    setActivePlatform(p);
                    setEditedCaption(post.variants[p]?.caption || '');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                  style={{
                    backgroundColor: activePlatform === p ? '#134027' : '#f0eeea',
                    color: activePlatform === p ? '#fff' : '#586b60',
                  }}
                >
                  {platformLabel(p)}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                const fullText = `${currentVariant.caption}\n\n${currentVariant.hashtags?.join(' ')}`;
                navigator.clipboard.writeText(fullText);
                setCopiedText(true);
                setTimeout(() => setCopiedText(false), 2000);
              }}
              className="flex items-center gap-1 text-xs font-semibold cursor-pointer"
              style={{ color: '#586b60' }}
            >
              {copiedText ? <Check className="w-3.5 h-3.5" style={{ color: '#134027' }} /> : <Copy className="w-3.5 h-3.5" />}
              {copiedText ? 'Skopírované' : 'Kopírovať'}
            </button>
          </div>

          {/* Visual + Text Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Media */}
            <div className="space-y-2">
              <div
                className="overflow-hidden flex items-center justify-center min-h-[240px]"
                style={{ backgroundColor: '#f6f5f2', borderRadius: '8px', border: '1px solid #e5e2dc' }}
              >
                <img
                  src={currentVariant?.mediaUrl || 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80'}
                  alt="Post visual"
                  className="w-full h-auto max-h-[360px] object-contain"
                />
              </div>
              <div className="flex items-center justify-between text-[11px]" style={{ color: '#8e9e94' }}>
                <span>Pomer: {currentVariant?.aspectRatio || '1:1'}</span>
                {post.hasConsent && (
                  <span className="font-semibold" style={{ color: '#134027' }}>Súhlas overený</span>
                )}
              </div>
            </div>

            {/* Caption + Hashtags */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold" style={{ color: '#1e2a22' }}>
                    Text príspevku
                  </label>
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      style={{ color: '#134027' }}
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Upraviť
                    </button>
                  ) : (
                    <button
                      onClick={handleSaveCaptionEdit}
                      className="text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      style={{ color: '#134027' }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Uložiť
                    </button>
                  )}
                </div>
                {isEditing ? (
                  <textarea
                    rows={6}
                    value={editedCaption}
                    onChange={e => setEditedCaption(e.target.value)}
                    className="w-full p-3 text-xs outline-none resize-none"
                    style={{ backgroundColor: '#fafaf9', border: '1px solid #e5e2dc', borderRadius: '8px', color: '#1e2a22' }}
                  />
                ) : (
                  <div
                    className="p-3.5 text-xs leading-relaxed"
                    style={{ backgroundColor: '#fafaf9', border: '1px solid #e5e2dc', borderRadius: '8px', color: '#1e2a22' }}
                  >
                    {currentVariant?.caption}
                  </div>
                )}
              </div>

              {/* Hashtags */}
              {currentVariant?.hashtags?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold" style={{ color: '#1e2a22' }}>Značky</span>
                  <div className="flex flex-wrap gap-1">
                    {currentVariant.hashtags.map((tag, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2 py-0.5 rounded-md"
                        style={{ backgroundColor: '#f0eeea', color: '#586b60', border: '1px solid #e5e2dc' }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Review Notes */}
              {post.reviewNotes?.length > 0 && (
                <div className="p-3 rounded-lg space-y-1" style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <span className="text-xs font-semibold flex items-center gap-1" style={{ color: '#1d4ed8' }}>
                    <MessageSquare className="w-3.5 h-3.5" /> Poznámky k revízii
                  </span>
                  {post.reviewNotes.map((note, i) => (
                    <p key={i} className="text-xs italic" style={{ color: '#1e40af' }}>
                      "{note}"
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* History */}
          {post.history?.length > 0 && (
            <div className="space-y-2 border-t pt-4" style={{ borderColor: '#e5e2dc' }}>
              <h4 className="text-xs font-semibold flex items-center gap-1.5" style={{ color: '#8e9e94' }}>
                <History className="w-3.5 h-3.5" /> História zmien
              </h4>
              <div className="space-y-1">
                {post.history.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-[11px] px-3 py-1.5 rounded-md"
                    style={{ backgroundColor: '#fafaf9', border: '1px solid #f0eeea' }}
                  >
                    <span style={{ color: '#586b60' }}>
                      <strong style={{ color: '#1e2a22' }}>{item.user}</strong> — {item.status}
                      {item.note && <span style={{ color: '#8e9e94' }}> ({item.note})</span>}
                    </span>
                    <span className="font-mono" style={{ color: '#8e9e94' }}>
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Panel */}
          <div
            className="p-4 space-y-3 rounded-xl"
            style={{ backgroundColor: '#fafaf9', border: '1px solid #e5e2dc' }}
          >
            <p className="text-xs font-semibold" style={{ color: '#8e9e94' }}>
              Akcie — {role === 'approver' ? 'Schvaľovateľ' : 'Tvorca'}
            </p>

            {role === 'approver' ? (
              <div className="space-y-3">
                {/* Primary action row */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* PRIMARY: Approve */}
                  <button
                    onClick={() => onUpdatePostStatus(post.id, 'approved', 'Approved by Practice Manager')}
                    className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-opacity hover:opacity-90"
                    style={{ backgroundColor: '#134027', color: '#fff' }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Schváliť
                  </button>

                  {/* SECONDARY: Schedule */}
                  <button
                    onClick={() => onUpdatePostStatus(post.id, 'scheduled', 'Approved & Naplánované for publishing')}
                    className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
                    style={{ backgroundColor: '#f0eeea', color: '#1e2a22', border: '1px solid #e5e2dc' }}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Naplánovať
                  </button>

                  {/* SECONDARY: Mark published */}
                  <button
                    onClick={() => onUpdatePostStatus(post.id, 'published', 'Marked as published')}
                    className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
                    style={{ backgroundColor: '#f0eeea', color: '#1e2a22', border: '1px solid #e5e2dc' }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    Označiť publikované
                  </button>

                  {/* More menu — Postiz + TV */}
                  <div className="relative">
                    <button
                      onClick={() => setMoreOpen(o => !o)}
                      className="flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer transition-colors"
                      style={{ backgroundColor: '#f0eeea', color: '#586b60', border: '1px solid #e5e2dc' }}
                    >
                      Ďalšie <ChevronDown className="w-3 h-3" />
                    </button>
                    {moreOpen && (
                      <div
                        className="absolute right-0 top-full mt-1 z-10 w-52 py-1 shadow-lg"
                        style={{ backgroundColor: '#fff', border: '1px solid #e5e2dc', borderRadius: '8px' }}
                      >
                        <button
                          onClick={() => { handlePublishToPostiz(); setMoreOpen(false); }}
                          disabled={isPublishing}
                          className="w-full text-left px-4 py-2.5 text-xs font-medium cursor-pointer transition-colors disabled:opacity-50"
                          style={{ color: '#1e2a22' }}
                          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#fafaf9')}
                          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          {isPublishing ? 'Publikujem...' : 'Publikovať do Postiz'}
                        </button>
                        {post.templateId && ['tpl_did_you_know', 'tpl_myth_vs_fact', 'tpl_when_to_call', 'tpl_seasonal_hazard'].includes(post.templateId) && (
                          <div
                            className="flex items-center justify-between px-4 py-2.5"
                            style={{ borderTop: '1px solid #f0eeea' }}
                          >
                            <span className="text-xs" style={{ color: '#8e9e94' }}>
                              Export do TV slučka
                            </span>
                            <span
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                              style={{ backgroundColor: '#f0eeea', color: '#8e9e94' }}
                            >
                              Čoskoro
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Request changes */}
                <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: '#e5e2dc' }}>
                  <input
                    type="text"
                    placeholder="Poznámka k zmene (napr. 'Zmierniť druhý odsek')"
                    value={requestChangesNote}
                    onChange={e => setRequestChangesNote(e.target.value)}
                    className="flex-1 p-2 text-xs outline-none"
                    style={{ backgroundColor: '#fff', border: '1px solid #e5e2dc', borderRadius: '8px', color: '#1e2a22' }}
                  />
                  <button
                    onClick={() => {
                      if (requestChangesNote.trim()) {
                        onUpdatePostStatus(post.id, 'draft', requestChangesNote);
                        setRequestChangesNote('');
                      }
                    }}
                    className="text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
                    style={{ backgroundColor: '#fef9ec', color: '#92400e', border: '1px solid #f5edcc' }}
                  >
                    Vyžiadať zmeny
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdatePostStatus(post.id, 'in_review', 'Submitted for Manager approval')}
                  className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: '#134027', color: '#fff' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  Poslať na schválenie
                </button>
                <button
                  onClick={() => onUpdatePostStatus(post.id, 'draft', 'Saved back as draft')}
                  className="text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
                  style={{ backgroundColor: '#f0eeea', color: '#1e2a22', border: '1px solid #e5e2dc' }}
                >
                  Uložiť ako koncept
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className="px-6 py-3 flex items-center justify-between border-t"
          style={{ backgroundColor: '#fafaf9', borderColor: '#e5e2dc' }}
        >
          <button
            onClick={() => onDeletePost(post.id)}
            className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            style={{ color: '#dc2626' }}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Vymazať
          </button>
          <button
            onClick={onClose}
            className="text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-colors"
            style={{ backgroundColor: '#f0eeea', color: '#1e2a22', border: '1px solid #e5e2dc' }}
          >
            Zatvoriť
          </button>
        </div>
      </div>
    </div>
  );
};
