import React, { useMemo, useState } from 'react';
import { X, MessageCircle, Trash2, Share2 } from 'lucide-react';

const ConversationSidebar = ({ 
  isOpen, 
  onClose, 
  chatHistory, 
  currentChatId, 
  onSelectChat,
  onDeleteChat
}) => {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chatHistory;
    return chatHistory.filter((c) => {
      const t = (c.title || '').toLowerCase();
      const id = (c.id || '').toLowerCase();
      return t.includes(q) || id.includes(q);
    });
  }, [query, chatHistory]);
  if (!isOpen) return null;

  return (
    <>
      {/* Remove blur; keep light dim on small screens only */}
      <div 
        className="fixed left-0 right-0 top-16 bottom-0 bg-black/40 z-40 lg:hidden"
        onClick={onClose}
      />
      
      {/* Make sidebar fixed with higher z-index so it's always clickable above overlay */}
  <div className="fixed left-0 top-16 bottom-0 z-50 w-80 bg-gradient-to-b from-slate-900 to-slate-950 border-r border-emerald-500/20 flex flex-col overflow-hidden shadow-2xl shadow-emerald-500/10">
        <div className="p-4 border-b border-emerald-500/20 bg-gradient-to-r from-slate-900 to-slate-950">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              💬 Chat History
            </h2>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-emerald-500/20 hover:border-emerald-500/50 rounded-lg transition-all duration-200 border border-transparent text-gray-400 hover:text-emerald-400 transform hover:scale-110 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full px-3 py-2 text-sm rounded-md bg-slate-900/70 border border-emerald-500/20 text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {(filtered.length === 0) ? (
            <div className="text-center py-12 px-4">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-600" />
              <p className="text-gray-400 text-sm font-medium">{query ? 'No matches found' : 'No chat history yet'}</p>
              <p className="text-gray-500 text-xs mt-2">{query ? 'Try a different search' : 'Start a conversation to see it here'}</p>
            </div>
          ) : (
            filtered.map(chat => (
              <div
                key={chat.id}
                className={`group w-full p-4 rounded-lg hover:bg-emerald-500/20 transition-all duration-200 flex items-start justify-between border ${
                  currentChatId === chat.id 
                    ? 'bg-gradient-to-r from-emerald-600/20 to-cyan-600/10 border-emerald-500/50 shadow-lg shadow-emerald-500/20' 
                    : 'border-emerald-500/10 hover:border-emerald-500/30'
                }`}
              >
                <button
                  onClick={() => onSelectChat(chat.id)}
                  className="text-left flex-1 min-w-0"
                  title={chat.title}
                >
                  <p className="text-sm font-semibold text-gray-200 truncate group-hover:text-emerald-300 transition-colors">
                    {chat.title || 'Untitled Chat'}
                  </p>
                  <p className="text-xs text-gray-500 mt-2 flex items-center space-x-2">
                    <span>{new Date(chat.timestamp).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{chat.messages || 0} messages</span>
                  </p>
                </button>
                {/* Share chat link */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const url = `${window.location.origin}/ai-q-a-interface?chatId=${encodeURIComponent(chat.id)}`;
                    if (navigator.share) {
                      navigator.share({ title: chat.title || 'InsightMate Chat', url }).catch(() => {/* ignore */});
                    } else if (navigator.clipboard) {
                      navigator.clipboard.writeText(url).then(() => {
                        try { window.dispatchEvent(new CustomEvent('toast', { detail: { message: 'Share link copied' } })); } catch {}
                        alert('Share link copied to clipboard');
                      }).catch(() => { alert(url); });
                    } else {
                      alert(url);
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-cyan-600/30 hover:border-cyan-500/50 transition-all duration-200 border border-transparent text-cyan-400 hover:text-cyan-300 transform hover:scale-110 active:scale-95 ml-2 flex-shrink-0"
                  title="Share chat"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteChat?.(chat.id); }}
                  className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-red-600/30 hover:border-red-500/50 transition-all duration-200 border border-transparent text-red-400 hover:text-red-300 transform hover:scale-110 active:scale-95 ml-2 flex-shrink-0"
                  title="Delete chat"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
};

export default ConversationSidebar;