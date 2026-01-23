import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { parseFB2 } from '../utils/fb2Parser';
import { Book } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../store';

interface Props {
  onBookLoaded: () => void;
}

const WelcomeScreen: React.FC<Props> = ({ onBookLoaded }) => {
  const addBook = useStore(state => state.addBook);
  const books = useStore(state => state.books);
  const { t, i18n } = useTranslation(['welcome', 'common']);
  const currentLanguage = i18n.resolvedLanguage || i18n.language;
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [loading, setLoading] = useState(false);

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.fb2')) {
      alert(t('errors.invalidFile', { ns: 'common' }));
      return;
    }
    
    setLoading(true);
    try {
      const { metadata, content } = await parseFB2(file);
      
      // Check for duplicates
      const isDuplicate = books.some(b => b.title === metadata.title);
      if (isDuplicate) {
        alert(t('errors.duplicateBook', { ns: 'common', title: metadata.title }));
        setLoading(false);
        return;
      }

      const newBook: Book = {
        id: uuidv4(),
        title: metadata.title,
        author: metadata.author,
        cover: metadata.cover || undefined,
        content,
        currentParagraphIndex: 0,
        lastRead: Date.now()
      };
      
      addBook(newBook);
      
      // Artificial delay for UX
      setTimeout(() => {
        onBookLoaded();
      }, 1000);
      
    } catch (e) {
      console.error(e);
      alert(t('errors.readError', { ns: 'common' }));
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-paper relative overflow-hidden">
      {/* Decorative background circles */}
      <div className="absolute top-[-20%] left-[-10%] w-[50vh] h-[50vh] bg-accent/5 rounded-full blur-3xl" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60vh] h-[60vh] bg-stone-200/40 rounded-full blur-3xl" />

      <div className="absolute top-6 right-6 z-20 flex items-center gap-3 text-xs font-sans">
        <span className="text-stone-400 uppercase tracking-widest">{t('languageLabel', { ns: 'welcome' })}</span>
        <div className="flex items-center bg-white/70 border border-stone-200 rounded-full p-1 shadow-sm">
          <button
            onClick={() => i18n.changeLanguage('uk')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-widest transition ${currentLanguage === 'uk' ? 'bg-ink text-white' : 'text-stone-500 hover:text-ink'}`}
          >
            UA
          </button>
          <button
            onClick={() => i18n.changeLanguage('en')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-widest transition ${currentLanguage === 'en' ? 'bg-ink text-white' : 'text-stone-500 hover:text-ink'}`}
          >
            EN
          </button>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="max-w-md w-full text-center z-10"
      >
        <div className="mb-8 flex justify-center">
          <div className="w-20 h-20 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/20 rotate-3">
            <BookOpen className="text-white w-10 h-10" />
          </div>
        </div>

        <h1 className="text-5xl font-display font-bold text-ink mb-4 italic tracking-tight">
          {t('title', { ns: 'welcome' })}
        </h1>
        <p className="text-stone-500 mb-12 text-lg leading-relaxed font-sans font-light">
          {t('subtitle', { ns: 'welcome' })}
        </p>

        <motion.div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`
            cursor-pointer rounded-3xl border-2 border-dashed p-10 transition-all duration-300
            flex flex-col items-center gap-4 bg-white/50 backdrop-blur-sm
            ${isDragOver ? 'border-accent bg-accent/5' : 'border-stone-300 hover:border-accent hover:bg-white'}
          `}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            accept=".fb2" 
            className="hidden" 
            onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])}
          />
          
          {loading ? (
             <motion.div 
               animate={{ rotate: 360 }}
               transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
             >
               <Upload className="w-8 h-8 text-accent" />
             </motion.div>
          ) : (
            <Upload className="w-8 h-8 text-stone-400" />
          )}
          
          <div className="text-sm font-medium text-stone-600">
            {loading ? t('processing', { ns: 'welcome' }) : t('dropHint', { ns: 'welcome' })}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default WelcomeScreen;