import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, BookPlus, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { parseFB2 } from '../utils/fb2Parser';
import { Book } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../store';

interface Props {
  onBack: () => void;
  onBookAdded: () => void;
}

const AddBook: React.FC<Props> = ({ onBack, onBookAdded }) => {
  const addBook = useStore(state => state.addBook);
  const books = useStore(state => state.books);
  const { t } = useTranslation(['addBook', 'common']);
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
      
      setTimeout(() => {
        onBookAdded();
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
    <div className="min-h-screen bg-paper flex flex-col relative overflow-hidden">
      <div className="p-6">
        <button 
          onClick={onBack} 
          className="flex items-center gap-2 text-stone-500 hover:text-ink transition font-sans"
        >
          <ArrowLeft size={20} />
          <span>{t('backToLibrary', { ns: 'addBook' })}</span>
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center"
        >
          <div className="mb-6 flex justify-center">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-stone-100">
              <BookPlus className="text-accent w-8 h-8" />
            </div>
          </div>

          <h2 className="text-3xl font-display font-bold text-ink mb-3 italic">
            {t('title', { ns: 'addBook' })}
          </h2>
          <p className="text-stone-500 mb-10 font-sans">
            {t('subtitle', { ns: 'addBook' })}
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
            
            <div className="text-sm font-medium text-stone-600 font-sans">
              {loading ? t('processing', { ns: 'addBook' }) : t('dropHint', { ns: 'addBook' })}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default AddBook;