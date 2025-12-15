import React, { useState, useRef, useEffect } from 'react';
import { createChat } from '../services/geminiService';
import { ChatMessage } from '../types';
import { MessageSquare, X, Send, Loader2, Sparkles, ChevronRight } from 'lucide-react';

const SUGGESTIONS = [
  "كيف يمكنني تحسين الحوار في المشهد الأول؟",
  "اقترح زوايا تصوير سينمائية للمشهد الثاني",
  "ما هي الإضاءة المناسبة لجو درامي غامض؟",
  "أعد كتابة المشهد بأسلوب أكثر تشويقاً"
];

export const ChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatSessionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && !chatSessionRef.current) {
      chatSessionRef.current = createChat();
      setMessages([{
        role: 'model',
        text: 'مرحباً! أنا "الرفيق" المساعد الذكي الخاص بك. 🎬\nيمكنني مساعدتك في:\n- تطوير أفكار السيناريو\n- اقتراح تفاصيل بصرية وزوايا تصوير\n- تحسين الحوارات\n\nكيف يمكنني مساعدتك في مشروعك اليوم؟',
        timestamp: new Date()
      }]);
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]); // Added isLoading to dependencies to scroll when thinking starts

  const handleSendMessage = async (text: string = inputValue) => {
    if (!text.trim() || isLoading || !chatSessionRef.current) return;

    // If triggered via button, we might need to clear input value if it was used
    if (text === inputValue) {
        setInputValue('');
    }

    const userMsg: ChatMessage = {
      role: 'user',
      text: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const result = await chatSessionRef.current.sendMessage({ message: userMsg.text });
      const responseText = result.text;
      
      setMessages(prev => [...prev, {
        role: 'model',
        text: responseText,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error("Chat error", error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: "عذراً، حدث خطأ ما. يرجى المحاولة مرة أخرى.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 left-6 bg-rafeeq-mauve hover:bg-opacity-90 text-white p-4 rounded-full shadow-lg transition-all z-50 flex items-center justify-center hover:scale-110 group"
        aria-label="Open Chat"
      >
        <MessageSquare size={24} className="group-hover:hidden" />
        <Sparkles size={24} className="hidden group-hover:block animate-pulse" />
      </button>
    );
  }

  const showSuggestions = messages.length === 1 && !isLoading;

  return (
    <div className="fixed bottom-6 left-6 w-96 h-[600px] max-h-[80vh] bg-rafeeq-panel border border-rafeeq-mauve/30 rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
      {/* Header */}
      <div className="bg-rafeeq-dark p-4 border-b border-rafeeq-mauve/20 flex justify-between items-center">
        <div className="flex items-center space-x-2 space-x-reverse">
          <div className="bg-rafeeq-mauve/20 p-1.5 rounded-lg">
             <Sparkles size={18} className="text-rafeeq-mauve" />
          </div>
          <div>
            <h3 className="font-semibold text-rafeeq-light text-sm">مساعد الرفيق</h3>
            <p className="text-[10px] text-rafeeq-beige/60">مدعوم بواسطة Gemini 3 Pro</p>
          </div>
        </div>
        <button 
          onClick={() => setIsOpen(false)}
          className="text-rafeeq-beige hover:text-white transition-colors hover:bg-white/10 p-1 rounded-full"
        >
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-rafeeq-dark/50 scroll-smooth">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-rafeeq-mauve text-white rounded-br-sm shadow-md'
                  : 'bg-rafeeq-panel border border-rafeeq-mauve/20 text-rafeeq-light rounded-bl-sm shadow-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {/* Suggestions Chips */}
        {showSuggestions && (
          <div className="grid grid-cols-1 gap-2 mt-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <p className="text-xs text-rafeeq-beige/40 px-1 mb-1">اقتراحات للبدء:</p>
            {SUGGESTIONS.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => handleSendMessage(suggestion)}
                className="text-right text-xs bg-rafeeq-panel hover:bg-rafeeq-mauve/20 border border-rafeeq-mauve/20 hover:border-rafeeq-mauve/50 text-rafeeq-beige p-3 rounded-xl transition-all flex items-center justify-between group"
              >
                <span>{suggestion}</span>
                <ChevronRight size={12} className="opacity-0 group-hover:opacity-100 transition-opacity text-rafeeq-mauve transform rotate-180" />
              </button>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="flex justify-start animate-in fade-in duration-300">
            <div className="bg-rafeeq-panel rounded-2xl rounded-bl-sm px-4 py-3 flex items-center space-x-2 space-x-reverse border border-rafeeq-mauve/10">
              <Loader2 className="animate-spin text-rafeeq-mauve" size={16} />
              <span className="text-xs text-rafeeq-beige/70">جاري التفكير...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-rafeeq-dark border-t border-rafeeq-mauve/20">
        <div className="flex items-center space-x-2 space-x-reverse bg-rafeeq-panel rounded-xl border border-rafeeq-mauve/30 focus-within:border-rafeeq-beige focus-within:ring-1 focus-within:ring-rafeeq-beige/20 transition-all p-1.5 shadow-inner">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputValue)}
            placeholder="اكتب رسالتك هنا..."
            className="flex-1 bg-transparent border-none text-rafeeq-light px-3 py-2 focus:ring-0 outline-none text-sm placeholder-rafeeq-beige/30"
          />
          <button
            onClick={() => handleSendMessage(inputValue)}
            disabled={isLoading || !inputValue.trim()}
            className="p-2 bg-rafeeq-mauve text-white rounded-lg hover:bg-rafeeq-mauve/90 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-rafeeq-beige transition-all transform rotate-180 shadow-sm"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
