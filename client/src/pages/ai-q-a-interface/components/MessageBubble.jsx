import React, { useState } from 'react';
import { Sparkles, User, Copy, Bookmark, Bot } from 'lucide-react';

const MessageBubble = ({ message, onBookmark }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (message.type === 'user') {
    return (
      <div className="flex justify-end mb-6 animate-slideInRight">
        <div className="max-w-3xl">
          <div className="bg-gradient-to-br from-cyan-600 to-emerald-600 rounded-2xl rounded-tr-sm px-6 py-4 shadow-lg shadow-emerald-500/30">
            <p className="text-white whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
          </div>
          <div className="flex items-center justify-end mt-3 space-x-2">
            <span className="text-xs text-gray-400 font-medium">You</span>
            <span className="text-xs text-gray-500">•</span>
            <span className="text-xs text-gray-400">{message.time}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-6 animate-slideInLeft">
      <div className="max-w-4xl w-full">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-cyan-600 to-emerald-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/40">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <div className="bg-gradient-to-br from-slate-800/70 to-slate-900/50 backdrop-blur-md rounded-2xl rounded-tl-sm px-6 py-4 border border-emerald-500/30 shadow-xl shadow-emerald-500/20">
              <p className="text-gray-100 whitespace-pre-wrap leading-relaxed text-sm">{message.content}</p>
              {message.visualization && (
                <div className="mt-4">
                  {message.visualization.type === 'table' && (
                    <div className="overflow-x-auto bg-slate-900/60 rounded-xl border border-emerald-500/30 backdrop-blur-sm shadow-lg">
                      <table className="w-full text-sm">
                        <thead className="bg-gradient-to-r from-slate-800/80 to-slate-900/80 border-b border-emerald-500/20">
                          <tr>
                            {message.visualization.data.headers.map((header, i) => (
                              <th key={i} className="px-4 py-3 text-left text-emerald-300 font-semibold">{header}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {message.visualization.data.rows.map((row, i) => (
                            <tr key={i} className="border-t border-emerald-500/10 hover:bg-emerald-500/10 transition-colors duration-200">
                              {row.map((cell, j) => (
                                <td key={j} className="px-4 py-3 text-gray-300">{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-gray-400 font-medium">AI Assistant</span>
                <span className="text-xs text-gray-500">•</span>
                <span className="text-xs text-gray-400">{message.time}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button onClick={handleCopy} className="p-2 hover:bg-emerald-500/20 hover:border-emerald-500/50 rounded-lg transition-all duration-200 border border-transparent text-gray-400 hover:text-emerald-400 transform hover:scale-110 active:scale-95">
                  {copied ? <span className="text-xs text-emerald-400 font-medium">✓ Copied</span> : <Copy className="w-4 h-4" />}
                </button>
                <button onClick={() => onBookmark(message.id)} className="p-2 hover:bg-emerald-500/20 hover:border-emerald-500/50 rounded-lg transition-all duration-200 border border-transparent text-gray-400 hover:text-emerald-400 transform hover:scale-110 active:scale-95">
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
