import React, { useState, useRef } from 'react';
import { breakScriptIntoScenes, generateSceneImage } from '../services/geminiService';
import { Scene, ImageSize } from '../types';
import { Upload, Film, Image as ImageIcon, Wand2, Loader2, Download, RefreshCw, AlertCircle, Edit3 } from 'lucide-react';

export const StoryboardGenerator: React.FC = () => {
  const [script, setScript] = useState('');
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [imageSize, setImageSize] = useState<ImageSize>('1K');
  const [generatingCount, setGeneratingCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setScript(text);
      };
      reader.readAsText(file);
    }
  };

  const handleAnalysis = async () => {
    if (!script.trim()) return;
    setIsAnalyzing(true);
    setError(null);
    setScenes([]);
    
    try {
      const result = await breakScriptIntoScenes(script);
      setScenes(result);
    } catch (e) {
      setError("فشل تحليل النص. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateSceneText = (index: number, field: 'narrativeContext' | 'visualDescription', value: string) => {
    setScenes(prev => prev.map((scene, i) => 
      i === index ? { ...scene, [field]: value } : scene
    ));
  };

  const generateImages = async () => {
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        try {
          await window.aistudio.openSelectKey();
        } catch (e) {
            setError("فشل اختيار مفتاح API أو تم الإلغاء.");
            return;
        }
      }
    }

    setGeneratingCount(scenes.length);
    const newScenes = [...scenes];
    setError(null);
    
    for (let i = 0; i < newScenes.length; i++) {
        const scene = newScenes[i];
        if (scene.imageUrl) {
            setGeneratingCount(prev => prev - 1);
            continue; 
        }

        setScenes(prev => prev.map((s, idx) => idx === i ? { ...s, isGenerating: true } : s));

        try {
            const imageUrl = await generateSceneImage(scene.visualDescription, imageSize);
            setScenes(prev => prev.map((s, idx) => idx === i ? { ...s, imageUrl, isGenerating: false } : s));
            
            // Add a small delay between requests to be polite to the API and reduce rate limit hits
            if (i < newScenes.length - 1) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
        } catch (e) {
             console.error(`Failed to generate scene ${scene.sceneNumber}`, e);
             setScenes(prev => prev.map((s, idx) => idx === i ? { ...s, isGenerating: false } : s));
             setError(`فشل توليد بعض الصور (مشهد ${scene.sceneNumber}).`);
        }
        setGeneratingCount(prev => prev - 1);
    }
  };

  const regenerateImage = async (index: number) => {
      const scene = scenes[index];
      setScenes(prev => prev.map((s, i) => i === index ? { ...s, isGenerating: true } : s));
      try {
          // Uses the current visualDescription from state, which might have been edited by the user
          const imageUrl = await generateSceneImage(scene.visualDescription, imageSize);
          setScenes(prev => prev.map((s, i) => i === index ? { ...s, imageUrl, isGenerating: false } : s));
      } catch (e) {
          setError(`فشل إعادة توليد المشهد ${scene.sceneNumber}`);
          setScenes(prev => prev.map((s, i) => i === index ? { ...s, isGenerating: false } : s));
      }
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 pb-24">
      {/* Header Section */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold text-rafeeq-beige">
          من النص إلى <span className="text-rafeeq-mauve">القصة المصورة</span>
        </h1>
        <p className="text-rafeeq-beige/80 max-w-2xl mx-auto text-lg">
          ارفع السيناريو الخاص بك، اختر الدقة، وشاهد الرفيق يحول قصتك إلى مشاهد بصرية.
        </p>
      </div>

      {/* Input Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-rafeeq-panel rounded-xl p-6 border border-rafeeq-mauve/20 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold flex items-center text-rafeeq-light">
              <Film className="ml-2 text-rafeeq-mauve" /> إدخال النص
            </h2>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="text-sm bg-rafeeq-dark hover:bg-rafeeq-dark/80 text-rafeeq-beige px-3 py-1.5 rounded-lg flex items-center transition-colors border border-rafeeq-mauve/30"
            >
              <Upload size={14} className="ml-2" /> رفع ملف .txt
            </button>
            <input 
              type="file" 
              accept=".txt" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileUpload}
            />
          </div>
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="الصق السيناريو أو وصف الفيديو هنا... (مثال: داخلي - مقهى - نهار)"
            className="w-full h-64 bg-rafeeq-dark/50 text-rafeeq-light p-4 rounded-lg border border-rafeeq-mauve/30 focus:border-rafeeq-beige focus:ring-1 focus:ring-rafeeq-beige transition-all resize-none font-sans text-sm leading-relaxed placeholder-rafeeq-beige/30"
          />
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleAnalysis}
              disabled={isAnalyzing || !script.trim()}
              className="bg-rafeeq-mauve hover:bg-rafeeq-mauve/90 text-white px-6 py-2.5 rounded-lg font-medium flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
            >
              {isAnalyzing ? <Loader2 className="animate-spin ml-2" /> : <Wand2 className="ml-2" />}
              {isAnalyzing ? "جاري تحليل المشاهد..." : "تحليل النص"}
            </button>
          </div>
        </div>

        {/* Configuration Panel */}
        <div className="bg-rafeeq-panel rounded-xl p-6 border border-rafeeq-mauve/20 shadow-xl flex flex-col h-full">
           <h2 className="text-xl font-semibold flex items-center text-rafeeq-light mb-6">
              <ImageIcon className="ml-2 text-rafeeq-beige" /> الإعدادات
            </h2>
            
            <div className="space-y-6 flex-1">
              <div>
                <label className="block text-sm font-medium text-rafeeq-beige mb-2">دقة الصورة</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['1K', '2K', '4K'] as ImageSize[]).map((size) => (
                    <button
                      key={size}
                      onClick={() => setImageSize(size)}
                      className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                        imageSize === size 
                        ? 'bg-rafeeq-mauve border-rafeeq-mauve text-white shadow-lg' 
                        : 'bg-rafeeq-dark border-rafeeq-mauve/30 text-rafeeq-beige hover:border-rafeeq-beige'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-rafeeq-beige/60 mt-2">
                  الدقات العالية تتطلب نموذج Pro وقد تستغرق وقتاً أطول.
                </p>
              </div>

              {scenes.length > 0 && (
                 <div className="pt-6 border-t border-rafeeq-mauve/20">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-rafeeq-beige">المشاهد المستخرجة</span>
                        <span className="bg-rafeeq-dark text-rafeeq-mauve px-2 py-1 rounded text-xs font-bold">{scenes.length}</span>
                    </div>
                     <button
                        onClick={generateImages}
                        disabled={generatingCount > 0}
                        className="w-full bg-rafeeq-beige hover:bg-white text-rafeeq-dark py-3 rounded-lg font-bold shadow-lg flex justify-center items-center disabled:opacity-50 transition-all"
                    >
                        {generatingCount > 0 ? (
                             <><Loader2 className="animate-spin ml-2" /> جاري التوليد...</>
                        ) : (
                             "توليد القصة المصورة"
                        )}
                    </button>
                 </div>
              )}
            </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 text-red-200 p-4 rounded-lg flex items-center">
          <AlertCircle className="ml-2" size={20} />
          {error}
        </div>
      )}

      {/* Results Grid */}
      {scenes.length > 0 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
           <div className="flex items-center justify-between">
             <h3 className="text-2xl font-bold text-rafeeq-light">المشاهد المولدّة</h3>
             <span className="text-rafeeq-beige text-sm">{scenes.filter(s => s.imageUrl).length} / {scenes.length} جاهز</span>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {scenes.map((scene, index) => (
                <div key={index} className="bg-rafeeq-panel rounded-xl overflow-hidden border border-rafeeq-mauve/20 hover:border-rafeeq-beige/50 transition-colors shadow-lg flex flex-col group/card">
                  {/* Image Area */}
                  <div className="aspect-video bg-rafeeq-dark relative group">
                    {scene.imageUrl ? (
                      <>
                        <img 
                          src={scene.imageUrl} 
                          alt={`مشهد ${scene.sceneNumber}`} 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-rafeeq-dark/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm space-x-4 space-x-reverse">
                           <a 
                             href={scene.imageUrl} 
                             download={`scene-${scene.sceneNumber}.png`}
                             className="p-2 bg-rafeeq-beige/20 hover:bg-rafeeq-beige/40 rounded-full text-white transition-colors"
                             title="تحميل"
                           >
                             <Download size={20} />
                           </a>
                           <button 
                             onClick={() => regenerateImage(index)}
                             className="p-2 bg-rafeeq-beige/20 hover:bg-rafeeq-beige/40 rounded-full text-white transition-colors"
                             title="إعادة التوليد"
                           >
                             <RefreshCw size={20} />
                           </button>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-rafeeq-beige/50">
                        {scene.isGenerating ? (
                           <><Loader2 className="animate-spin mb-2 text-rafeeq-mauve" size={32} /> <span className="text-sm">جاري توليد الصورة...</span></>
                        ) : (
                           <><ImageIcon size={32} className="mb-2 opacity-50" /> <span className="text-xs">بانتظار التوليد</span></>
                        )}
                      </div>
                    )}
                    <div className="absolute top-2 right-2 bg-rafeeq-dark/80 backdrop-blur-md px-2 py-1 rounded text-xs font-bold text-rafeeq-beige border border-rafeeq-beige/20 z-10">
                      مشهد {scene.sceneNumber}
                    </div>
                  </div>
                  
                  {/* Content Area */}
                  <div className="p-4 flex-1 flex flex-col gap-4">
                    <div className="group/field relative">
                        <div className="flex justify-between items-center mb-1">
                            <h4 className="text-xs font-bold text-rafeeq-mauve uppercase tracking-wider">السياق السردي</h4>
                            <Edit3 size={10} className="text-rafeeq-beige/30 opacity-0 group-hover/field:opacity-100 transition-opacity" />
                        </div>
                        <textarea
                            value={scene.narrativeContext}
                            onChange={(e) => updateSceneText(index, 'narrativeContext', e.target.value)}
                            className="w-full bg-transparent text-rafeeq-light text-sm leading-relaxed border border-transparent hover:border-rafeeq-mauve/30 focus:border-rafeeq-beige focus:ring-0 rounded p-1 transition-colors resize-none overflow-hidden"
                            rows={3}
                        />
                    </div>
                    <div className="group/field relative">
                         <div className="flex justify-between items-center mb-1">
                            <h4 className="text-xs font-bold text-rafeeq-mauve uppercase tracking-wider">الوصف البصري (إنجليزي)</h4>
                            <Edit3 size={10} className="text-rafeeq-beige/30 opacity-0 group-hover/field:opacity-100 transition-opacity" />
                        </div>
                         <textarea
                            value={scene.visualDescription}
                            onChange={(e) => updateSceneText(index, 'visualDescription', e.target.value)}
                            className="w-full bg-rafeeq-dark/30 text-rafeeq-beige/70 text-xs italic border border-rafeeq-mauve/10 hover:border-rafeeq-mauve/50 focus:border-rafeeq-beige focus:ring-1 focus:ring-rafeeq-beige rounded p-2 transition-colors resize-none"
                            dir="ltr"
                            rows={4}
                         />
                    </div>
                  </div>
                </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );
};