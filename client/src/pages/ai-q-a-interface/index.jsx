import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Plus, Menu, FileSpreadsheet, Loader2 } from 'lucide-react';
import ChatInput from './components/ChatInput';
import ConversationSidebar from './components/ConversationSidebar';
import MessageBubble from './components/MessageBubble';
import api from '../../utils/axios';

// Typing Indicator Component
const TypingIndicator = () => (
  <div className="flex justify-start mb-6 animate-slideInLeft">
    <div className="flex items-start space-x-3">
      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-cyan-600 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/40 animate-pulse">
        <Sparkles className="w-5 h-5 text-white" />
      </div>
      <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/40 backdrop-blur-md rounded-2xl rounded-tl-sm px-6 py-4 border border-emerald-500/30 shadow-lg shadow-emerald-500/20">
        <div className="flex space-x-2">
          <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  </div>
);

const AIQAInterface = () => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const messagesEndRef = useRef(null);
  const scrollRef = useRef(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const BASE_URL = '/api';

  // Load chat history on mount
  useEffect(() => {
    fetchChatHistory();
  }, []);

  // Ensure history is fresh whenever the sidebar is opened
  useEffect(() => {
    if (isHistoryOpen) {
      fetchChatHistory();
    }
  }, [isHistoryOpen]);

  // Manage sticky auto-scroll: only keep to bottom if user is near bottom
  const scrollToBottom = (behavior = 'smooth') => {
    try {
      messagesEndRef.current?.scrollIntoView({ behavior });
    } catch {}
  };

  const isNearBottom = () => {
    const el = scrollRef.current;
    if (!el) return true;
    const threshold = 120; // px
    return el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  };

  useEffect(() => {
    if (isNearBottom()) {
      scrollToBottom('auto');
    } else {
      setShowScrollDown(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      setShowScrollDown(!isNearBottom());
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Initialize: try to restore last chat from localStorage; else start new
  useEffect(() => {
    const init = async () => {
      try {
        // 1) If a chatId is provided via URL (shared link), use it first
        const params = new URLSearchParams(window.location.search);
        const sharedId = params.get('chatId');
        if (sharedId) {
          try {
            const response = await api.get(`/api/chat/${sharedId}`);
            setCurrentChatId(sharedId);
            localStorage.setItem('aiqa.chatId', sharedId);
            setMessages(response.data.messages.map(msg => ({
              id: Date.now() + Math.random(),
              type: msg.type,
              content: msg.content,
              visualization: msg.visualization,
              time: msg.time
            })));
            setFileName(response.data.file_name || '');
            return;
          } catch (e) {
            // if invalid/unauthorized, fall through to existing logic
          }
        }

        const lastId = localStorage.getItem('aiqa.chatId');
        if (lastId) {
          try {
            const response = await api.get(`/api/chat/${lastId}`);
            setCurrentChatId(lastId);
            setMessages(response.data.messages.map(msg => ({
              id: Date.now() + Math.random(),
              type: msg.type,
              content: msg.content,
              visualization: msg.visualization,
              time: msg.time
            })));
            setFileName(response.data.file_name || '');
            return;
          } catch (e) {
            // Fall through to start new chat
            localStorage.removeItem('aiqa.chatId');
            // Try to recover by loading the most recent existing chat from the server
            try {
              const listResp = await api.get(`/api/chat/all`);
              const chats = Array.isArray(listResp.data?.chats) ? listResp.data.chats : [];
              if (chats.length > 0) {
                const fallbackId = chats[0].id;
                const chatResp = await api.get(`/api/chat/${fallbackId}`);
                setCurrentChatId(fallbackId);
                localStorage.setItem('aiqa.chatId', fallbackId);
                setMessages(chatResp.data.messages.map(msg => ({
                  id: Date.now() + Math.random(),
                  type: msg.type,
                  content: msg.content,
                  visualization: msg.visualization,
                  time: msg.time
                })));
                setFileName(chatResp.data.file_name || '');
                return;
              }
            } catch (recoverErr) {
              // ignore and fall through to start new chat
            }
          }
        }
        await startNewChat();
      } catch (e) {
        await startNewChat();
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch chat history
  const fetchChatHistory = async () => {
    try {
      const response = await api.get(`/api/chat/all`);
      const list = Array.isArray(response.data?.chats) ? response.data.chats : [];
      setChatHistory(list);
    } catch (error) {
      console.error('Error fetching chat history:', error);
      setChatHistory([]);
    }
  };

  // Start a new chat
  const startNewChat = async () => {
    try {
      const response = await api.post(`/api/chat/new_chat`);
      const newChatId = response.data.chat_id;
      localStorage.setItem('aiqa.chatId', newChatId);
      setCurrentChatId(newChatId);
      setMessages([
        {
          id: Date.now(),
          type: 'ai',
          content: "👋 Hey there! I'm your AI data analyst assistant.\n\nUpload your CSV or Excel file, and I'll help you:\n• Analyze trends and patterns\n• Create beautiful visualizations\n• Answer questions about your data\n• Generate insights automatically\n\nWhat would you like to explore today?",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setFileName('');
      fetchChatHistory();
    } catch (error) {
      console.error('Error starting new chat:', error);
    }
  };

  // Send user message
  const handleSendMessage = async (messageText) => {
    if (!messageText.trim() || !currentChatId) return;

    const userMsg = {
      id: Date.now(),
      type: 'user',
      content: messageText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await api.post(`/api/chat/${currentChatId}`, {
        message: messageText
      });
      if (response.data && response.data.message) {
        const aiMsg = {
          id: Date.now() + 1,
          type: 'ai',
          content: response.data.message.content || response.data.message,
          visualization: response.data.message.visualization || null,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, aiMsg]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: 'Error communicating with the server. Please try again.',
        visualization: null,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsLoading(false);
      fetchChatHistory();
      if (currentChatId) localStorage.setItem('aiqa.chatId', currentChatId);
    }
  };

  // Handle file upload
  const handleFileUpload = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    setIsLoading(true);

    try {
      const response = await api.post(`/api/chat/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const { chat_id, message } = response.data;
      setCurrentChatId(chat_id);
      localStorage.setItem('aiqa.chatId', chat_id);
      setFileName(file.name);
      // Replace messages with the server's AI intro for this new chat
      setMessages([
        {
          id: Date.now(),
          type: 'ai',
          content: message.content,
          visualization: null,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      fetchChatHistory();
    } catch (error) {
      console.error('Error uploading file:', error);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now(),
          type: 'ai',
          content: 'Error uploading file. Please try again.',
          visualization: null,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Select existing chat from history
  const handleSelectChat = async (chatId) => {
    try {
  const response = await api.get(`${BASE_URL}/chat/${chatId}`);
      setCurrentChatId(chatId);
      localStorage.setItem('aiqa.chatId', chatId);
      setMessages(response.data.messages.map(msg => ({
        id: Date.now() + Math.random(),
        type: msg.type,
        content: msg.content,
        visualization: msg.visualization,
        time: msg.time
      })));
      setFileName(response.data.file_name || '');
      setIsHistoryOpen(false);
    } catch (error) {
      console.error('Error selecting chat:', error);
      // If chat not found (404), remove stale id and try to recover to latest available chat
      if (error?.response?.status === 404) {
        if (localStorage.getItem('aiqa.chatId') === chatId) {
          localStorage.removeItem('aiqa.chatId');
        }
        try {
          const listResp = await api.get(`${BASE_URL}/chat/all`);
          const chats = Array.isArray(listResp.data?.chats) ? listResp.data.chats : [];
          if (chats.length > 0) {
            const fallbackId = chats[0].id;
            const chatResp = await api.get(`${BASE_URL}/chat/${fallbackId}`);
            setCurrentChatId(fallbackId);
            localStorage.setItem('aiqa.chatId', fallbackId);
            setMessages(chatResp.data.messages.map(msg => ({
              id: Date.now() + Math.random(),
              type: msg.type,
              content: msg.content,
              visualization: msg.visualization,
              time: msg.time
            })));
            setFileName(chatResp.data.file_name || '');
            setIsHistoryOpen(false);
            return;
          }
        } catch (recoverErr) {
          // ignore and fall through to new chat
        }
        await startNewChat();
      }
    }
  };

  // Delete chat from history
  const handleDeleteChat = async (chatId) => {
    try {
      const confirmDelete = window.confirm('Delete this chat? This cannot be undone.');
      if (!confirmDelete) return;
      await api.delete(`${BASE_URL}/chat/${chatId}`);
      // If deleting the current chat, switch to a new chat and clear context
      if (currentChatId === chatId) {
        setMessages([]);
        setFileName('');
        setCurrentChatId(null);
        await startNewChat();
      }
      await fetchChatHistory();
    } catch (error) {
      console.error('Error deleting chat:', error);
      // Soft feedback in chat window
      setMessages(prev => [
        ...prev,
        {
          id: Date.now(),
          type: 'ai',
          content: 'Failed to delete chat. Please try again.',
          visualization: null,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white overflow-hidden">
      <style>{`
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-slideInLeft { animation: slideInLeft 0.3s ease-out; }
        .animate-slideInRight { animation: slideInRight 0.3s ease-out; }
      `}</style>

      {isHistoryOpen && (
        <ConversationSidebar
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          chatHistory={chatHistory}
          currentChatId={currentChatId}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
        />
      )}

  <div className={`flex-1 flex flex-col min-h-0`}>
      <div className="h-16 border-b border-emerald-500/20 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 backdrop-blur-md flex items-center justify-between px-6 shadow-lg shadow-emerald-500/10">
        <div className="flex items-center space-x-4">
          {/* Back to Data Cleaning Interface (same pattern as Analytics Dashboard) */}
          <button
            onClick={() => (window.location.href = '/data-cleaning-interface')}
            className="p-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:shadow-xl transition-all"
            title="Go back to Data Cleaning Interface"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button onClick={() => setIsHistoryOpen(!isHistoryOpen)} className="p-2 hover:bg-emerald-500/20 hover:border-emerald-500/50 rounded-lg transition-all duration-200 border border-transparent text-gray-400 hover:text-emerald-400">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-cyan-600 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/40">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-cyan-400 via-emerald-400 to-blue-400 bg-clip-text text-transparent">🤖 AI Data Analyst</h1>
              <p className="text-xs text-gray-400">Smart Insights & Analysis</p>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {fileName && (
            <div className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 rounded-lg border border-emerald-500/30 shadow-lg shadow-emerald-500/20">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-gray-300 font-medium">{fileName}</span>
            </div>
          )}
          <button onClick={startNewChat} className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-700 hover:to-cyan-600 rounded-lg transition-all duration-200 flex items-center space-x-2 shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transform hover:scale-105 active:scale-95">
            <Plus className="w-4 h-4" />
            <span className="text-sm font-semibold">New Chat</span>
          </button>
        </div>
      </div>
      {/* Shift only the content area (not the header) when sidebar is open on large screens */}
      <div className={`flex-1 flex flex-col transition-all duration-300 min-h-0 ${isHistoryOpen ? 'lg:ml-80' : ''}`}>
        <div ref={scrollRef} className="relative flex-1 overflow-y-auto px-6 py-8 bg-gradient-to-b from-transparent via-slate-900/50 to-transparent">
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} onBookmark={(id) => console.log('Bookmarked:', id)} />
            ))}
            {isLoading && <TypingIndicator />}
            <div ref={messagesEndRef} />
            {showScrollDown && (
              <button
                onClick={() => { scrollToBottom(); setShowScrollDown(false); }}
                className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-full bg-emerald-600/80 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-900/30 transition-all duration-200 border border-emerald-400/30 absolute right-8 bottom-24"
                title="Scroll to latest"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v12.69l4.72-4.72a.75.75 0 111.06 1.06l-6 6a.75.75 0 01-1.06 0l-6-6a.75.75 0 111.06-1.06l4.72 4.72V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
                </svg>
                <span className="text-xs font-semibold">New messages</span>
              </button>
            )}
          </div>

          <ChatInput
            onSendMessage={handleSendMessage}
            onFileUpload={handleFileUpload}
            isLoading={isLoading}
            fileName={fileName}
          />
      </div>
      </div>
    </div>
  );
};

export default AIQAInterface;
