import React, { useEffect, useState } from 'react';
import { StoryboardGenerator } from './components/StoryboardGenerator';
import { ChatWidget } from './components/ChatWidget';
import { ShieldCheck } from 'lucide-react';

const App: React.FC = () => {
  const [apiKeyReady, setApiKeyReady] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (process.env.API_KEY) {
        setApiKeyReady(true);
        return;
      }
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (hasKey) {
            setApiKeyReady(true);
        }
      }
    };
    checkKey();
  }, []);

  const requestKey = async () => {
    if (window.aistudio) {
        try {
            await window.aistudio.openSelectKey();
            setApiKeyReady(true);
        } catch (e) {
            console.error("Key selection failed");
        }
    }
  };

  return (
    <div className="min-h-screen bg-rafeeq-dark text-rafeeq-light font-sans">
      {/* Navigation / Header */}
      <nav className="border-b border-rafeeq-mauve/20 bg-rafeeq-dark/95 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-lg">
                  <rect x="5" y="5" width="90" height="90" rx="25" fill="#A77693"/>
                  <path d="M5 30C5 16.1929 16.1929 5 30 5H70C83.8071 5 95 16.1929 95 30V70C95 83.8071 83.8071 95 70 95H30C16.1929 95 5 83.8071 5 70V30Z" fill="url(#paint0_linear)"/>
                  <circle cx="50" cy="45" r="28" fill="#F2F3F4"/>
                  {/* Eyes */}
                  <ellipse cx="40" cy="42" rx="4" ry="6" fill="#0F2D4D"/>
                  <ellipse cx="60" cy="42" rx="4" ry="6" fill="#0F2D4D"/>
                  {/* Smile */}
                  <path d="M38 58C38 58 44 64 50 64C56 64 62 58 62 58" stroke="#0F2D4D" strokeWidth="4" strokeLinecap="round"/>
                  {/* Hair/Suit hint */}
                  <path d="M22 95C22 95 35 75 50 75C65 75 78 95 78 95" fill="#174871"/>
                  <defs>
                    <linearGradient id="paint0_linear" x1="5" y1="5" x2="95" y2="95" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#A77693"/>
                      <stop offset="1" stopColor="#805b70"/>
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <span className="mr-3 text-2xl font-bold tracking-tight text-rafeeq-light">الرفيق</span>
            </div>
            <div className="hidden md:block">
              <div className="mr-10 flex items-baseline space-x-4 space-x-reverse">
                <span className="text-rafeeq-beige hover:text-white px-3 py-2 rounded-md text-sm font-medium cursor-pointer transition-colors">المشاريع</span>
                <span className="text-rafeeq-beige hover:text-white px-3 py-2 rounded-md text-sm font-medium cursor-pointer transition-colors">تصدير</span>
                <span className="text-rafeeq-beige hover:text-white px-3 py-2 rounded-md text-sm font-medium cursor-pointer transition-colors">مساعدة</span>
              </div>
            </div>
            <div>
                 {!process.env.API_KEY && (
                     <button 
                        onClick={requestKey}
                        className="text-xs flex items-center bg-rafeeq-panel hover:bg-rafeeq-mauve px-3 py-1.5 rounded-full border border-rafeeq-mauve/50 transition-colors"
                     >
                        <ShieldCheck size={12} className="ml-1 text-rafeeq-beige"/> مفتاح API
                     </button>
                 )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <StoryboardGenerator />
      </main>

      {/* Chat Widget */}
      <ChatWidget />
    </div>
  );
};

export default App;