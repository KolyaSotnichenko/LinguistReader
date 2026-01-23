import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ArrowLeft, X, Sparkles, Languages, BookmarkPlus, Loader2, Volume2, BrainCircuit, MessageSquare, Image as ImageIcon, Headphones, StopCircle, ScrollText, Search, GraduationCap, Wand2, Type, Sun, Moon, Coffee, Minus, Plus as PlusIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Book, GrammarAnalysis, ReaderTheme } from '../types';
import { translateWord, analyzeWordForDictionary, generateWordImage, generateSceneIllustration, generateSpeech, generateRecap, analyzeGrammar, simplifyText } from '../services/geminiService';
import { useStore } from '../store';
import ChapterQuiz from './ChapterQuiz';
import CharacterChat from './CharacterChat';

interface Props {
  book: Book;
  onBack: () => void;
}

// Helper to decode raw PCM data from Gemini (16-bit integer, 24kHz, Mono)
const pcmToAudioBuffer = (buffer: ArrayBuffer, ctx: AudioContext): AudioBuffer => {
  const dataInt16 = new Int16Array(buffer);
  const numChannels = 1;
  const sampleRate = 24000; // Gemini TTS standard sample rate
  const frameCount = dataInt16.length;
  
  const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  
  const channelData = audioBuffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    // Normalize 16-bit integer to float [-1.0, 1.0]
    channelData[i] = dataInt16[i] / 32768.0;
  }
  
  return audioBuffer;
};

const Reader: React.FC<Props> = ({ book, onBack }) => {
  const updateBookProgress = useStore(state => state.updateBookProgress);
  const addWord = useStore(state => state.addWord);
  const savedWords = useStore(state => state.savedWords);
  const settings = useStore(state => state.readerSettings);
  const aiResponseLanguage = useStore(state => state.aiResponseLanguage);
  const updateSettings = useStore(state => state.updateReaderSettings);
  const { t } = useTranslation(['reader']);
  
  const [currentParagraphIndex, setCurrentParagraphIndex] = useState(book.currentParagraphIndex || 0);
  const [direction, setDirection] = useState(0); // -1 for prev, 1 for next
  
  const [selectedWord, setSelectedWord] = useState<{ text: string; x: number; y: number; context: string } | null>(null);
  const [selectionRange, setSelectionRange] = useState<{ text: string; x: number; y: number; context: string } | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showChat, setShowChat] = useState(false); 
  const [showSettings, setShowSettings] = useState(false);
  
  const [showIllustration, setShowIllustration] = useState(false);
  const [illustrationUrl, setIllustrationUrl] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // Recap State
  const [showRecap, setShowRecap] = useState(false);
  const [recapText, setRecapText] = useState<string | null>(null);
  const [isGeneratingRecap, setIsGeneratingRecap] = useState(false);

  // Grammar Analysis State
  const [grammarAnalysis, setGrammarAnalysis] = useState<GrammarAnalysis | null>(null);
  const [showGrammarModal, setShowGrammarModal] = useState(false);

  // Audio State
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [readingParagraphIndex, setReadingParagraphIndex] = useState<number | null>(null);
  
  // Refs for audio control
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const isPlayingRef = useRef(false); 
  // Store pre-loaded buffers for the current page
  const audioBuffersRef = useRef<(AudioBuffer | null)[]>([]);

  // Independent Loading States
  const [loadingAction, setLoadingAction] = useState<'translation' | 'grammar' | 'simplify' | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [aiResult, setAiResult] = useState<{ type: 'translation' | 'simplify'; content: string } | null>(null);

  const PARAGRAPHS_PER_PAGE = 8;
  const totalPages = Math.ceil(book.content.length / PARAGRAPHS_PER_PAGE);
  const currentPage = Math.floor(currentParagraphIndex / PARAGRAPHS_PER_PAGE);
  
  const currentContent = book.content.slice(
    currentPage * PARAGRAPHS_PER_PAGE, 
    (currentPage + 1) * PARAGRAPHS_PER_PAGE
  );

  const progressPercentage = Math.round(((currentPage + 1) / totalPages) * 100);

  const savedWordsSet = useMemo(() => {
    return new Set(savedWords.map(w => w.original.toLowerCase()));
  }, [savedWords]);

  useEffect(() => {
    updateBookProgress(book.id, currentPage * PARAGRAPHS_PER_PAGE);
    stopAudio(); // Stop audio if page changes
  }, [currentPage, book.id, updateBookProgress]);

  const changePage = (newDirection: number) => {
    const newIndex = newDirection > 0 
      ? currentParagraphIndex + PARAGRAPHS_PER_PAGE
      : currentParagraphIndex - PARAGRAPHS_PER_PAGE;
      
    if (newIndex >= 0 && newIndex < book.content.length) {
      setDirection(newDirection);
      setCurrentParagraphIndex(newIndex);
      window.scrollTo({ top: 0, behavior: 'instant' });
      setSelectedWord(null);
      setSelectionRange(null);
      setIllustrationUrl(null); // Clear previous illustration
    }
  };

  // --- Theme Logic ---
  const getThemeStyles = () => {
    switch(settings.theme) {
      case 'dark':
        return {
          appBg: 'bg-[#1a1a1a]',
          paperBg: 'bg-[#262626]',
          text: 'text-[#e5e5e5]',
          uiBg: 'bg-[#333333]',
          uiBorder: 'border-[#444444]',
          uiText: 'text-[#a3a3a3]',
          uiTextHover: 'hover:text-white',
          textureOpacity: 0.02
        };
      case 'sepia':
        return {
          appBg: 'bg-[#f4ecd8]',
          paperBg: 'bg-[#fdf6e3]',
          text: 'text-[#5b4636]',
          uiBg: 'bg-[#eaddcf]',
          uiBorder: 'border-[#d3c4b1]',
          uiText: 'text-[#8b735b]',
          uiTextHover: 'hover:text-[#433422]',
          textureOpacity: 0.05
        };
      default: // paper
        return {
          appBg: 'bg-[#EAE8E3]',
          paperBg: 'bg-[#F9F7F1]',
          text: 'text-[#2D2A26]',
          uiBg: 'bg-white',
          uiBorder: 'border-stone-200',
          uiText: 'text-stone-600',
          uiTextHover: 'hover:text-ink',
          textureOpacity: 0.03
        };
    }
  };

  const theme = getThemeStyles();

  // --- Audio Logic (Hidden from UI but functional) ---
  const stopAudio = () => {
    isPlayingRef.current = false;
    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch(e) {}
      audioSourceRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.suspend();
    }
    
    setIsAudioPlaying(false);
    setIsAudioLoading(false);
    setReadingParagraphIndex(null);
    audioBuffersRef.current = [];
  };

  const loadAndPlayPage = async () => {
    if (isPlayingRef.current) {
      stopAudio();
      return;
    }

    setIsAudioPlaying(true);
    isPlayingRef.current = true;
    setIsAudioLoading(true);

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    try {
      // 1. Pre-load ALL paragraphs for this page
      const buffers: (AudioBuffer | null)[] = [];
      
      for (const text of currentContent) {
        if (!isPlayingRef.current) break; // User cancelled
        if (!text.trim()) {
           buffers.push(null);
           continue;
        }

        try {
          const rawPcm = await generateSpeech(text);
          if (rawPcm && audioContextRef.current) {
             const buf = pcmToAudioBuffer(rawPcm, audioContextRef.current);
             buffers.push(buf);
          } else {
             buffers.push(null);
          }
        } catch (e) {
          console.error("Audio generation failed for paragraph", e);
          buffers.push(null);
        }
      }

      if (!isPlayingRef.current) return;

      audioBuffersRef.current = buffers;
      setIsAudioLoading(false); // All loaded, ready to play

      // 2. Start Playback Sequence
      await playBufferSequence(0);

    } catch (e) {
      console.error("Page audio error", e);
      setIsAudioLoading(false);
      setIsAudioPlaying(false);
    }
  };

  const playBufferSequence = async (index: number) => {
    if (!isPlayingRef.current || index >= audioBuffersRef.current.length) {
       stopAudio();
       return;
    }

    const buffer = audioBuffersRef.current[index];
    setReadingParagraphIndex(index);

    if (!buffer) {
       playBufferSequence(index + 1);
       return;
    }

    if (audioContextRef.current?.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    const source = audioContextRef.current!.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current!.destination);
    
    source.onended = () => {
      if (isPlayingRef.current) {
         playBufferSequence(index + 1);
      }
    };
    
    audioSourceRef.current = source;
    source.start(0);
  };

  // --- Image Logic ---
  const handleVisualizeScene = async () => {
    setShowIllustration(true);
    if (illustrationUrl) return; 
    
    setIsGeneratingImage(true);
    const textContext = currentContent.join(" ");
    const imageUrl = await generateSceneIllustration(textContext);
    setIllustrationUrl(imageUrl);
    setIsGeneratingImage(false);
  };

  const closeIllustration = () => {
     setShowIllustration(false);
  };

  // --- Recap Logic ---
  const handleRecap = async () => {
    setShowRecap(true);
    if (recapText) return;

    setIsGeneratingRecap(true);
    const startIndex = Math.max(0, currentParagraphIndex - (PARAGRAPHS_PER_PAGE * 3));
    const contextContent = book.content.slice(startIndex, currentParagraphIndex);
    
    const recap = await generateRecap(contextContent, aiResponseLanguage);
    setRecapText(recap);
    setIsGeneratingRecap(false);
  };

  // --- Grammar Analysis ---
  const handleGrammarAnalysis = async () => {
     if (!selectionRange) return;
     setLoadingAction('grammar');
     const analysis = await analyzeGrammar(selectionRange.text, aiResponseLanguage);
     setGrammarAnalysis(analysis);
     setShowGrammarModal(true);
     setLoadingAction(null);
     setSelectionRange(null); // Close popover
  };
  
  // --- Simplify Logic ---
  const handleSimplify = async () => {
     if (!selectionRange) return;
     setLoadingAction('simplify');
     const simplified = await simplifyText(selectionRange.text, aiResponseLanguage);
     setAiResult({ type: 'simplify', content: simplified });
     setLoadingAction(null);
  };

  // --- Standard Logic ---
  const handleParagraphClick = (e: React.MouseEvent<HTMLParagraphElement>, paragraphText: string) => {
    if (window.getSelection()?.toString().length) return;

    const range = document.caretRangeFromPoint(e.clientX, e.clientY);
    if (!range || !range.startContainer.textContent) return;

    const textNode = range.startContainer;
    const offset = range.startOffset;
    const text = textNode.textContent;

    let start = offset;
    while (start > 0 && /\w/.test(text[start - 1])) start--;
    let end = offset;
    while (end < text.length && /\w/.test(text[end])) end++;

    const word = text.slice(start, end);
    if (!word.trim() || word.length < 2 || !/^[a-zA-Z]+$/.test(word)) return;

    setSelectedWord({
      text: word,
      x: e.clientX,
      y: e.clientY,
      context: paragraphText
    });
    setSelectionRange(null);
    setAiResult(null);
  };

  const handleTextSelect = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      setSelectionRange(null);
      return;
    }

    const text = selection.toString().trim();
    if (text.length < 5) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    let node: Node | null = range.commonAncestorContainer;
    while (node && node.nodeName !== 'P') {
      node = node.parentNode;
    }
    const context = node?.textContent || text;

    setSelectionRange({
      text,
      x: rect.left + rect.width / 2,
      y: rect.top,
      context
    });
    setSelectedWord(null);
    setAiResult(null);
  };

  const processTranslation = async () => {
    if (!selectedWord) return;
    setLoadingAction('translation');
    const translation = await translateWord(selectedWord.text, selectedWord.context, aiResponseLanguage);
    setAiResult({ type: 'translation', content: translation });
    setLoadingAction(null);
  };

  const saveToDictionary = async () => {
    if (!selectedWord) return;
    setIsSaving(true);
    
    const [analysis, imageUrl] = await Promise.all([
      analyzeWordForDictionary(selectedWord.text, selectedWord.context, aiResponseLanguage),
      generateWordImage(selectedWord.text)
    ]);
    
    addWord({
      id: Date.now().toString(),
      original: selectedWord.text,
      translation: analysis.translation,
      definition: analysis.definition,
      usage: analysis.usage,
      imageUrl: imageUrl || undefined,
      context: selectedWord.context,
      learnedLevel: 0,
      lastReviewed: Date.now()
    });
    
    setIsSaving(false);
    setSelectedWord(null);
  };

  const renderHighlightedText = (text: string, isReading: boolean) => {
    const content = !savedWordsSet.size ? text : text.split(/(\b\w+\b)/g).map((part, index) => {
      const isSaved = savedWordsSet.has(part.toLowerCase());
      if (isSaved) {
        return (
          <span 
            key={index} 
            className="bg-highlight/40 border-b-2 border-accent/30 rounded-sm cursor-pointer hover:bg-highlight/70 transition-colors"
            title={t('highlights.savedWordTitle', { ns: 'reader' })}
          >
            {part}
          </span>
        );
      }
      return part;
    });

    if (isReading) {
      return <span className="bg-accent/10 rounded-lg px-1 box-decoration-clone transition-colors duration-300 shadow-sm border border-accent/10">{content}</span>;
    }
    return content;
  };

  useEffect(() => {
    const handleScroll = () => {
      if ((selectedWord || selectionRange) && !loadingAction) {
        setSelectedWord(null);
        setSelectionRange(null);
      }
    };
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, [selectedWord, selectionRange, loadingAction]);

  const pageVariants: Variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 50 : -50,
      opacity: 0,
      filter: "blur(5px)",
      scale: 0.98
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      filter: "blur(0px)",
      scale: 1,
      transition: {
        x: { type: "spring", stiffness: 300, damping: 30 },
        opacity: { duration: 0.5 },
        scale: { duration: 0.5, ease: "easeOut" }
      }
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction > 0 ? -50 : 50,
      opacity: 0,
      filter: "blur(5px)",
      scale: 0.98,
      transition: {
        duration: 0.3
      }
    })
  };

  return (
    <div className={`min-h-screen ${theme.appBg} flex flex-col relative overflow-hidden transition-colors duration-500`}>
      
      {/* Background Texture Effect - Persistent, adapts to theme */}
      <div className="fixed inset-0 pointer-events-none" 
           style={{ 
             opacity: theme.textureOpacity,
             backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'100\' height=\'100\' viewBox=\'0 0 100 100\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 1.79 4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 2.24 5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 2.24 5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z\' fill=\'%239C92AC\' fill-opacity=\'1\' fill-rule=\'evenodd\'/%3E%3C/svg%3E")' }} 
      />

      {/* Top Navigation - Floating */}
      <div className="fixed top-0 left-0 right-0 p-6 flex justify-between items-start pointer-events-none z-30">
        <button 
          onClick={() => { stopAudio(); onBack(); }}
          className={`pointer-events-auto backdrop-blur-md p-3 rounded-full shadow-sm border transition-all duration-300 group ${theme.uiBg} ${theme.uiBorder} ${theme.uiText} ${theme.uiTextHover}`}
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        </button>
        
        <div className="pointer-events-auto flex items-center gap-2 relative">

           {/* Settings Button */}
           <div className="relative">
             <button 
                onClick={() => setShowSettings(!showSettings)}
                className={`backdrop-blur-md p-2.5 rounded-full shadow-sm border transition-all ${theme.uiBg} ${theme.uiBorder} ${theme.uiText} ${theme.uiTextHover} ${showSettings ? 'border-accent text-accent' : ''}`}
                title={t('settings.title', { ns: 'reader' })}
              >
                <Type size={18} />
             </button>

             {/* Settings Popover */}
             <AnimatePresence>
               {showSettings && (
                 <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className={`absolute top-full right-0 mt-3 w-64 p-4 rounded-xl shadow-xl border ${theme.uiBg} ${theme.uiBorder} z-50`}
                 >
                    <div className="space-y-4">
                      {/* Theme Selection */}
                      <div className="grid grid-cols-3 gap-2">
                        <button 
                          onClick={() => updateSettings({ theme: 'paper' })}
                          className={`p-3 rounded-lg flex flex-col items-center gap-1 border-2 transition-all ${settings.theme === 'paper' ? 'border-accent bg-[#F9F7F1]' : 'border-stone-100 bg-[#F9F7F1] opacity-60 hover:opacity-100'}`}
                        >
                          <Sun size={16} className="text-[#2D2A26]" />
                          <span className="text-[10px] uppercase font-bold text-[#2D2A26]">{t('settings.theme.paper', { ns: 'reader' })}</span>
                        </button>
                        <button 
                          onClick={() => updateSettings({ theme: 'sepia' })}
                          className={`p-3 rounded-lg flex flex-col items-center gap-1 border-2 transition-all ${settings.theme === 'sepia' ? 'border-accent bg-[#f4ecd8]' : 'border-stone-100 bg-[#f4ecd8] opacity-60 hover:opacity-100'}`}
                        >
                          <Coffee size={16} className="text-[#5b4636]" />
                          <span className="text-[10px] uppercase font-bold text-[#5b4636]">{t('settings.theme.sepia', { ns: 'reader' })}</span>
                        </button>
                        <button 
                          onClick={() => updateSettings({ theme: 'dark' })}
                          className={`p-3 rounded-lg flex flex-col items-center gap-1 border-2 transition-all ${settings.theme === 'dark' ? 'border-accent bg-[#1a1a1a]' : 'border-stone-600 bg-[#1a1a1a] opacity-60 hover:opacity-100'}`}
                        >
                          <Moon size={16} className="text-[#e5e5e5]" />
                          <span className="text-[10px] uppercase font-bold text-[#e5e5e5]">{t('settings.theme.night', { ns: 'reader' })}</span>
                        </button>
                      </div>

                      <div className={`h-px ${settings.theme === 'dark' ? 'bg-stone-700' : 'bg-stone-100'}`} />

                      {/* Font Family */}
                      <div className="flex gap-2 bg-stone-100/50 p-1 rounded-lg">
                        <button 
                           onClick={() => updateSettings({ fontFamily: 'serif' })}
                           className={`flex-1 py-1.5 text-sm font-serif rounded-md transition-all ${settings.fontFamily === 'serif' ? 'bg-white shadow text-ink font-bold' : 'text-stone-500'}`}
                        >
                          {t('settings.font.serif', { ns: 'reader' })}
                        </button>
                        <button 
                           onClick={() => updateSettings({ fontFamily: 'sans' })}
                           className={`flex-1 py-1.5 text-sm font-sans rounded-md transition-all ${settings.fontFamily === 'sans' ? 'bg-white shadow text-ink font-bold' : 'text-stone-500'}`}
                        >
                          {t('settings.font.sans', { ns: 'reader' })}
                        </button>
                      </div>

                      {/* Font Size */}
                      <div className="flex items-center gap-3">
                         <button 
                           onClick={() => updateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })}
                           className={`p-2 rounded-full hover:bg-stone-100 transition ${theme.uiText}`}
                         >
                           <Minus size={16} />
                         </button>
                         <span className={`flex-1 text-center font-bold font-sans ${theme.text}`}>{settings.fontSize}px</span>
                         <button 
                           onClick={() => updateSettings({ fontSize: Math.min(32, settings.fontSize + 1) })}
                           className={`p-2 rounded-full hover:bg-stone-100 transition ${theme.uiText}`}
                         >
                           <PlusIcon size={16} />
                         </button>
                      </div>
                    </div>
                 </motion.div>
               )}
             </AnimatePresence>
           </div>

           <div className="w-px h-6 bg-stone-300/50 mx-1"></div>

           <button 
              onClick={handleRecap}
              className={`backdrop-blur-md p-2.5 rounded-full shadow-sm border transition-all ${theme.uiBg} ${theme.uiBorder} ${theme.uiText} hover:text-accent hover:border-accent`}
              title={t('actions.recapTitle', { ns: 'reader' })}
            >
              <ScrollText size={18} />
           </button>

           <button 
              onClick={handleVisualizeScene}
              className={`backdrop-blur-md p-2.5 rounded-full shadow-sm border transition-all ${theme.uiBg} ${theme.uiBorder} ${theme.uiText} hover:text-accent hover:border-accent`}
              title={t('actions.visualizeTitle', { ns: 'reader' })}
            >
              <ImageIcon size={18} />
           </button>

           <button 
              onClick={() => setShowChat(true)}
              className={`backdrop-blur-md px-3 py-2 rounded-full shadow-sm border transition-all ${theme.uiBg} ${theme.uiBorder} ${theme.uiText} hover:text-accent hover:border-accent flex items-center gap-2`}
              title={t('actions.chatTitle', { ns: 'reader' })}
            >
              <MessageSquare size={18} />
              <span className="font-sans font-bold text-xs uppercase tracking-wider hidden sm:inline">{t('actions.chatLabel', { ns: 'reader' })}</span>
            </button>

           <button 
              onClick={() => setShowQuiz(true)}
              className={`backdrop-blur-md px-3 py-2 rounded-full shadow-sm border transition-all ${theme.uiBg} ${theme.uiBorder} ${theme.uiText} hover:text-accent hover:border-accent flex items-center gap-2`}
              title={t('actions.quizTitle', { ns: 'reader' })}
            >
              <BrainCircuit size={18} />
              <span className="font-sans font-bold text-xs uppercase tracking-wider hidden sm:inline">{t('actions.quizLabel', { ns: 'reader' })}</span>
            </button>
        </div>
      </div>

      {/* Main Reading Surface - Physical Paper Effect */}
      <main 
        className="flex-1 overflow-y-auto reader-scroll z-10 py-12 px-4 flex justify-center transition-colors duration-500"
        onMouseUp={handleTextSelect}
        onTouchEnd={handleTextSelect}
      >
        <motion.div 
          className={`${theme.paperBg} max-w-2xl w-full shadow-[0_10px_60px_rgba(0,0,0,0.1)] rounded-sm min-h-[85vh] relative px-8 sm:px-12 py-16 sm:py-20 transition-colors duration-500`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Header on Paper */}
          <div className={`absolute top-8 left-0 right-0 text-center ${theme.uiBorder} border-b pb-4 mx-12 mb-12`}>
            <h2 className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone-400">{book.author}</h2>
            <h1 className={`font-display font-bold ${theme.text} text-sm mt-1`}>{book.title}</h1>
          </div>

          <AnimatePresence mode='wait' custom={direction}>
            <motion.div
              key={currentPage}
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className={`leading-[1.8] space-y-6 text-justify ${settings.fontFamily === 'serif' ? 'font-serif' : 'font-sans'} ${theme.text}`}
              style={{ fontSize: `${settings.fontSize}px` }}
            >
              {currentContent.map((paragraph, idx) => (
                <p 
                  key={currentPage * PARAGRAPHS_PER_PAGE + idx} 
                  className={`cursor-text selection:bg-accent/20 transition-opacity duration-300 ${isAudioPlaying && readingParagraphIndex !== null && readingParagraphIndex !== idx ? 'opacity-40' : 'opacity-100'}`}
                  onClick={(e) => handleParagraphClick(e, paragraph)}
                >
                  {renderHighlightedText(paragraph, readingParagraphIndex === idx)}
                </p>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Footer on Paper */}
          <div className={`absolute bottom-6 left-0 right-0 flex justify-between items-center px-12 text-[10px] text-stone-400 font-sans uppercase tracking-widest ${theme.uiBorder} border-t pt-4 mx-12 mt-12`}>
             <span>{t('footer.page', { ns: 'reader', page: currentPage + 1 })}</span>
             <span>{progressPercentage}%</span>
          </div>
        </motion.div>
      </main>

      {/* Bottom Navigation - Minimalist */}
      <div className="fixed bottom-8 left-0 right-0 flex justify-center gap-6 z-20 pointer-events-none">
        <div className={`backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.12)] rounded-full px-6 py-3 flex gap-8 pointer-events-auto border ${theme.uiBg} ${theme.uiBorder}`}>
          <button 
            disabled={currentPage === 0}
            onClick={() => changePage(-1)}
            className={`${theme.uiText} ${theme.uiTextHover} disabled:opacity-30 transition-colors font-sans font-bold text-xs uppercase tracking-widest`}
          >
            {t('nav.prev', { ns: 'reader' })}
          </button>
          <div className="w-px bg-stone-200"></div>
          <button 
             disabled={currentPage >= totalPages - 1}
             onClick={() => changePage(1)}
             className={`${theme.text} hover:text-accent disabled:opacity-30 transition-colors font-sans font-bold text-xs uppercase tracking-widest`}
          >
            {t('nav.next', { ns: 'reader' })}
          </button>
        </div>
      </div>

      {/* Word Popover */}
      <AnimatePresence>
        {selectedWord && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            style={{ 
              position: 'fixed', 
              left: Math.min(Math.max(20, selectedWord.x - 100), window.innerWidth - 220), 
              top: selectedWord.y + 25 
            }}
            className="z-50 bg-white rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.15)] border border-stone-100 p-5 w-72 flex flex-col gap-4 font-sans"
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3 border-b-2 border-accent/10 pb-2 w-full">
                 <span className="font-display font-bold text-2xl text-accent italic">{selectedWord.text}</span>
              </div>
              <button onClick={() => setSelectedWord(null)} className="absolute top-2 right-2"><X size={14} className="text-stone-300 hover:text-ink" /></button>
            </div>

            {loadingAction === 'translation' ? (
              <div className="flex items-center justify-center gap-2 text-sm text-stone-400 py-4">
                 <Loader2 size={16} className="animate-spin text-accent" />
                 <span className="font-serif italic">{t('popover.thinking', { ns: 'reader' })}</span>
              </div>
            ) : aiResult?.type === 'translation' ? (
              <div className="bg-[#FDFCF8] p-4 rounded-lg border border-stone-100">
                <p className="font-medium text-ink text-xl font-serif leading-none mb-4">{aiResult.content}</p>
                {!savedWordsSet.has(selectedWord.text.toLowerCase()) ? (
                  <button 
                    onClick={saveToDictionary}
                    disabled={isSaving}
                    className="w-full flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest font-bold bg-ink text-white py-3 rounded hover:bg-accent transition disabled:opacity-70"
                  >
                    {isSaving ? <Loader2 size={12} className="animate-spin" /> : <BookmarkPlus size={14} />}
                    {isSaving ? t('popover.saving', { ns: 'reader' }) : t('popover.saveToDictionary', { ns: 'reader' })}
                  </button>
                ) : (
                  <div className="text-[10px] uppercase tracking-widest text-center text-accent font-bold flex items-center justify-center gap-2 py-2">
                     <BookmarkPlus size={14} />
                     {t('popover.saved', { ns: 'reader' })}
                  </div>
                )}
              </div>
            ) : (
              <button 
                onClick={processTranslation}
                className="group flex items-center gap-4 w-full p-3 hover:bg-stone-50 rounded-lg transition-colors text-left border border-transparent hover:border-stone-100"
              >
                <div className="bg-stone-100 group-hover:bg-accent group-hover:text-white p-2.5 rounded-full text-stone-400 transition-colors"><Languages size={20} /></div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-ink">{t('popover.translateTitle', { ns: 'reader' })}</span>
                  <span className="text-xs text-stone-400 font-serif">{t('popover.translateSubtitle', { ns: 'reader' })}</span>
                </div>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Context Actions */}
      <AnimatePresence>
        {selectionRange && (
          <motion.div
             initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
             style={{ position: 'fixed', left: '50%', top: Math.max(20, selectionRange.y - 80), transform: 'translateX(-50%)' }}
             className="z-50 flex gap-2"
          >
             <button 
                onClick={handleGrammarAnalysis}
                disabled={!!loadingAction}
                className="bg-ink text-white px-5 py-3 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.2)] flex items-center gap-2 hover:bg-accent transition transform hover:-translate-y-1 disabled:opacity-80 disabled:hover:translate-y-0 disabled:cursor-wait"
             >
               {loadingAction === 'grammar' ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
               <span className="font-bold text-xs uppercase tracking-widest">{t('actions.grammar', { ns: 'reader' })}</span>
             </button>

             <button 
                onClick={handleSimplify}
                disabled={!!loadingAction}
                className="bg-white text-ink border border-stone-200 px-5 py-3 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.1)] flex items-center gap-2 hover:border-accent hover:text-accent transition transform hover:-translate-y-1 disabled:opacity-80"
             >
               {loadingAction === 'simplify' ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
               <span className="font-bold text-xs uppercase tracking-widest">{t('actions.simplify', { ns: 'reader' })}</span>
             </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Modals */}
      <AnimatePresence>
        {/* Visual Imagination Modal */}
        {showIllustration && (
           <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
             className="fixed inset-0 z-50 bg-stone-900/80 backdrop-blur-sm flex items-center justify-center p-6"
             onClick={closeIllustration}
           >
             <motion.div 
               initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
               className="bg-white p-4 rounded-sm shadow-2xl max-w-3xl w-full flex flex-col items-center rotate-1"
               onClick={e => e.stopPropagation()}
             >
                <div className="w-full aspect-[4/3] bg-stone-100 mb-4 flex items-center justify-center overflow-hidden relative">
                   {isGeneratingImage ? (
                      <div className="flex flex-col items-center">
                        <Sparkles className="w-10 h-10 text-accent animate-pulse mb-4" />
                        <p className="font-display italic text-stone-500 text-lg">{t('illustration.generating', { ns: 'reader' })}</p>
                      </div>
                   ) : illustrationUrl ? (
                      <img src={illustrationUrl} alt="AI Generated Scene" className="w-full h-full object-cover" />
                   ) : (
                      <div className="text-stone-400">{t('illustration.failed', { ns: 'reader' })}</div>
                   )}
                </div>
                <div className="w-full flex justify-between items-end px-2">
                   <div className="font-handwriting text-ink text-lg font-serif italic opacity-80">
                     "{t('illustration.caption', { ns: 'reader', page: currentPage + 1 })}"
                   </div>
                   <button onClick={closeIllustration} className="text-xs uppercase font-bold tracking-widest text-stone-400 hover:text-ink">{t('illustration.close', { ns: 'reader' })}</button>
                </div>
             </motion.div>
           </motion.div>
        )}

        {/* Story Recap Modal */}
        {showRecap && (
           <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
             className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-6"
             onClick={() => setShowRecap(false)}
           >
             <motion.div 
               initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
               className="bg-[#FDFCF8] w-full max-w-lg rounded-xl shadow-2xl border border-stone-100 p-8 relative"
               onClick={e => e.stopPropagation()}
             >
               <button onClick={() => setShowRecap(false)} className="absolute top-4 right-4 text-stone-400 hover:text-ink"><X size={20} /></button>
               
               <div className="flex items-center gap-3 mb-6">
                 <div className="bg-orange-100 p-3 rounded-full text-orange-600"><ScrollText size={24} /></div>
                 <div>
                   <h3 className="font-display font-bold text-2xl text-ink">{t('recap.title', { ns: 'reader' })}</h3>
                   <p className="text-xs text-stone-500 font-sans uppercase tracking-widest">{t('recap.subtitle', { ns: 'reader' })}</p>
                 </div>
               </div>

               {isGeneratingRecap ? (
                 <div className="flex flex-col items-center justify-center py-10">
                    <Loader2 className="w-8 h-8 text-accent animate-spin mb-3" />
                    <p className="font-serif italic text-stone-500">{t('recap.loading', { ns: 'reader' })}</p>
                 </div>
               ) : (
                 <div className="prose prose-stone font-serif leading-relaxed text-stone-700">
                    <div dangerouslySetInnerHTML={{ __html: (recapText || "").replace(/\n/g, '<br/>').replace(/- /g, '• ') }} />
                 </div>
               )}
             </motion.div>
           </motion.div>
        )}

        {/* Grammar Analysis Modal */}
        {showGrammarModal && grammarAnalysis && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6"
            onClick={() => setShowGrammarModal(false)}
          >
            <motion.div 
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              className="bg-paper w-full max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-6 border-b border-stone-100 flex justify-between items-center bg-white">
                 <div className="flex items-center gap-3">
                    <div className="bg-blue-50 p-2 rounded-lg"><GraduationCap size={20} className="text-blue-600" /></div>
                    <span className="font-display font-bold text-xl text-ink">{t('grammar.title', { ns: 'reader' })}</span>
                 </div>
                 <button onClick={() => setShowGrammarModal(false)} className="p-2 hover:bg-stone-100 rounded-full text-stone-400 hover:text-ink"><X size={20} /></button>
              </div>
              <div className="p-8 overflow-y-auto leading-loose text-stone-600 font-sans space-y-6">
                 <div className="bg-white p-4 rounded-lg border border-stone-100 shadow-sm">
                   <div className="text-xs text-stone-400 uppercase tracking-widest mb-1 font-bold">{t('grammar.tenseLabel', { ns: 'reader' })}</div>
                   <div className="text-lg font-bold text-ink">{grammarAnalysis.tense}</div>
                 </div>

                 <div>
                   <div className="text-xs text-stone-400 uppercase tracking-widest mb-2 font-bold">{t('grammar.structureLabel', { ns: 'reader' })}</div>
                   <div className="font-serif italic text-lg border-l-2 border-accent pl-4">{grammarAnalysis.structure}</div>
                 </div>

                 <div>
                   <div className="text-xs text-stone-400 uppercase tracking-widest mb-2 font-bold">{t('grammar.explanationLabel', { ns: 'reader' })}</div>
                   <p className="font-serif">{grammarAnalysis.explanation}</p>
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Explanation / Simplification Modal */}
        {aiResult?.type === 'simplify' && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6"
          >
            <motion.div 
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              className="bg-paper w-full max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
            >
              <div className="p-6 border-b border-stone-100 flex justify-between items-center bg-white">
                 <div className="flex items-center gap-3">
                    <div className="bg-accent/10 p-2 rounded-lg">
                      <Wand2 size={20} className="text-accent" />
                    </div>
                    <span className="font-display font-bold text-xl text-ink">
                      {t('simplify.title', { ns: 'reader' })}
                    </span>
                 </div>
                 <button onClick={() => { setAiResult(null); setSelectionRange(null); }} className="p-2 hover:bg-stone-100 rounded-full text-stone-400 hover:text-ink"><X size={20} /></button>
              </div>
              <div className="p-8 overflow-y-auto leading-loose text-stone-600 font-serif text-lg">
                 <div dangerouslySetInnerHTML={{ __html: aiResult.content.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<b class="text-ink">$1</b>') }} />
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Quiz Modal */}
        {showQuiz && (
            <ChapterQuiz 
                content={currentContent.join('\n\n')} 
                onClose={() => setShowQuiz(false)} 
            />
        )}
        
        {/* Character Chat Sidebar */}
        {showChat && (
           <CharacterChat 
              contextText={currentContent.join('\n\n')}
              onClose={() => setShowChat(false)}
           />
        )}
      </AnimatePresence>

    </div>
  );
};

export default Reader;
