import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Book } from '../types';
import { Plus, BookOpen, Trash2, Dumbbell, BarChart3, ChevronRight, LayoutGrid, List as ListIcon, Sparkles, Quote, Settings, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store';

interface Props {
  onSelectBook: (book: Book) => void;
  onAddBook: () => void;
  onOpenExercises: () => void;
  onOpenStatistics: () => void;
}

const Library: React.FC<Props> = ({ onSelectBook, onAddBook, onOpenExercises, onOpenStatistics }) => {
  const books = useStore(state => state.books);
  const deleteBook = useStore(state => state.deleteBook);
  const savedWords = useStore(state => state.savedWords);
  const aiResponseLanguage = useStore(state => state.aiResponseLanguage);
  const setAiResponseLanguage = useStore(state => state.setAiResponseLanguage);
  const { t, i18n } = useTranslation(['library']);
  const currentLanguage = i18n.resolvedLanguage || i18n.language;

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [inspiration, setInspiration] = useState<{ book: Book, text: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Stats calculation
  const totalBooks = books.length;

  // Killer Feature: Random Inspiration Snippet
  useEffect(() => {
    if (books.length > 0 && !inspiration) {
      const randomBook = books[Math.floor(Math.random() * books.length)];
      // Pick a random paragraph from the middle 50% of the book to avoid intro/outro
      const startRange = Math.floor(randomBook.content.length * 0.2);
      const endRange = Math.floor(randomBook.content.length * 0.8);
      const randomParaIndex = Math.floor(Math.random() * (endRange - startRange + 1)) + startRange;

      // Find a paragraph that has some length
      let text = randomBook.content[randomParaIndex];
      if (text && text.length > 50 && text.length < 300) {
        setInspiration({ book: randomBook, text });
      }
    }
  }, [books]);

  return (
    <div className="h-screen bg-paper flex flex-col overflow-hidden">
      {/* Fixed Header */}
      <header className="flex-none flex flex-col sm:flex-row justify-between items-start sm:items-end p-6 sm:p-12 sm:pb-8 max-w-7xl w-full mx-auto gap-4 z-10 bg-paper">
        <div>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-ink italic tracking-tight">{t('header.title', { ns: 'library' })}</h1>
          <div className="hidden sm:block h-1 w-20 bg-accent mt-4 mb-2"></div>
          <p className="hidden sm:block text-stone-500 font-sans tracking-wide text-sm uppercase">{t('header.subtitle', { ns: 'library' })}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full sm:w-auto">

          <button
            onClick={() => setShowSettings(true)}
            className="h-12 w-12 rounded-full border border-stone-200 bg-white shadow-sm hover:border-accent hover:text-accent transition-all flex items-center justify-center text-stone-500"
            title={t('settings.title', { ns: 'library' })}
          >
            <Settings size={18} />
          </button>

          <button
            onClick={onOpenStatistics}
            className="group flex-1 sm:flex-none h-12 px-4 sm:px-6 rounded-full border border-stone-200 hover:border-accent hover:bg-white transition-all duration-300 flex items-center justify-center gap-2 bg-stone-50"
            title={t('actions.statsTitle', { ns: 'library' })}
          >
            <BarChart3 size={18} className="text-stone-400 group-hover:text-accent transition-colors" />
            <span className="hidden sm:inline font-sans font-bold text-stone-500 group-hover:text-accent transition-colors text-xs uppercase tracking-wider">{t('actions.statsLabel', { ns: 'library' })}</span>
          </button>

          <button
            onClick={onOpenExercises}
            className="group flex-1 sm:flex-none h-12 px-4 sm:px-6 rounded-full border border-stone-200 hover:border-accent hover:bg-white transition-all duration-300 flex items-center justify-center gap-2 bg-stone-50"
            title={t('actions.exercisesTitle', { ns: 'library' })}
          >
            <Dumbbell size={18} className="text-stone-400 group-hover:text-accent transition-colors" />
            <span className="hidden sm:inline font-sans font-bold text-stone-500 group-hover:text-accent transition-colors text-xs uppercase tracking-wider">{t('actions.exercisesLabel', { ns: 'library' })}</span>
            <span className="flex bg-white border border-stone-100 text-stone-400 text-[10px] font-bold px-2 py-0.5 rounded-full group-hover:border-accent/20 group-hover:text-accent transition-colors">
              {savedWords.length}
            </span>
          </button>

          <button
            onClick={onAddBook}
            className="group flex-1 sm:flex-none h-12 px-4 sm:px-6 rounded-full bg-ink text-paper hover:bg-accent transition-all duration-300 shadow-xl shadow-stone-900/10 flex items-center justify-center gap-2"
            title={t('actions.addTitle', { ns: 'library' })}
          >
            <Plus size={20} className="text-accent group-hover:text-white transition-colors" />
            <span className="hidden sm:inline font-sans font-medium">{t('actions.addLabel', { ns: 'library' })}</span>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-6"
            onClick={() => setShowSettings(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 10, opacity: 0 }}
              className="bg-paper w-full max-w-md rounded-3xl shadow-2xl border border-stone-200 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 bg-white border-b border-stone-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-accent/10 text-accent flex items-center justify-center">
                    <Settings size={18} />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-ink text-lg">{t('settings.title', { ns: 'library' })}</h3>
                    <p className="text-xs text-stone-400 uppercase tracking-widest">{t('settings.subtitle', { ns: 'library' })}</p>
                  </div>
                </div>
                <button onClick={() => setShowSettings(false)} className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-ink transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <div className="text-xs text-stone-400 uppercase tracking-widest font-bold">{t('settings.uiLanguageLabel', { ns: 'library' })}</div>
                  <div className="relative">
                    <select
                      value={currentLanguage}
                      onChange={(e) => i18n.changeLanguage(e.target.value)}
                      className="w-full appearance-none bg-white border border-stone-200 text-sm font-bold uppercase tracking-widest text-ink rounded-2xl px-4 py-3 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 cursor-pointer"
                    >
                      <option value="uk">{t('language.uk', { ns: 'library' })}</option>
                      <option value="en">{t('language.en', { ns: 'library' })}</option>
                    </select>
                    <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none rotate-90" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-stone-400 uppercase tracking-widest font-bold">{t('settings.aiLanguageLabel', { ns: 'library' })}</div>
                  <div className="relative">
                    <select
                      value={aiResponseLanguage}
                      onChange={(e) => setAiResponseLanguage(e.target.value as 'uk' | 'en')}
                      className="w-full appearance-none bg-white border border-stone-200 text-sm font-bold uppercase tracking-widest text-ink rounded-2xl px-4 py-3 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 cursor-pointer"
                    >
                      <option value="uk">{t('language.uk', { ns: 'library' })}</option>
                      <option value="en">{t('language.en', { ns: 'library' })}</option>
                    </select>
                    <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none rotate-90" />
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls & Killer Feature Area */}
      <div className="flex-none max-w-7xl w-full mx-auto px-6 sm:px-12 mb-4 space-y-6">
        {/* Killer Feature: Literary Pulse */}
        {inspiration && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-gradient-to-r from-stone-100 to-white border border-stone-200 rounded-2xl p-6 relative overflow-hidden group hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => onSelectBook(inspiration.book)}
          >
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Quote size={80} className="text-accent" />
            </div>
            <div className="flex flex-col sm:flex-row gap-6 items-start relative z-10">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 text-accent text-xs font-bold uppercase tracking-widest">
                  <Sparkles size={14} />
                  <span>{t('pulse.label', { ns: 'library' })}</span>
                </div>
                <p className="font-serif italic text-lg text-ink leading-relaxed mb-4">
                  "{inspiration.text}..."
                </p>
                <div className="flex items-center gap-2 text-stone-500 text-sm font-sans">
                  <span className="font-bold">{inspiration.book.title}</span>
                  <span className="w-1 h-1 bg-stone-300 rounded-full" />
                  <span>{inspiration.book.author}</span>
                </div>
              </div>
              <div className="hidden sm:flex items-center justify-center">
                <button className="bg-white border border-stone-200 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-widest text-ink hover:bg-accent hover:text-white hover:border-accent transition-colors">
                  {t('pulse.read', { ns: 'library' })}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* View Toggle */}
        <div className="flex justify-end">
          <div className="bg-stone-100 p-1 rounded-lg flex gap-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white shadow text-ink' : 'text-stone-400 hover:text-stone-600'}`}
              title={t('view.gridTitle', { ns: 'library' })}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow text-ink' : 'text-stone-400 hover:text-stone-600'}`}
              title={t('view.listTitle', { ns: 'library' })}
            >
              <ListIcon size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto reader-scroll px-6 sm:px-12 pb-12">
        <div className="max-w-7xl mx-auto mb-10">
          {books.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-24 px-4 text-center border-2 border-dashed border-stone-200 rounded-[2rem] bg-white/50"
            >
              <div className="w-24 h-24 bg-stone-100 rounded-full flex items-center justify-center mb-6">
                <BookOpen className="w-10 h-10 text-stone-300" />
              </div>
              <h3 className="text-2xl font-display font-bold text-ink mb-2">{t('empty.title', { ns: 'library' })}</h3>
              <p className="text-stone-500 max-w-md mb-8 font-serif">{t('empty.subtitle', { ns: 'library' })}</p>
              <button onClick={onAddBook} className="text-accent font-bold hover:text-accent-hover flex items-center gap-2 transition-colors">
                {t('empty.action', { ns: 'library' })} <ChevronRight size={16} />
              </button>
            </motion.div>
          ) : (
            <>
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-12 sm:gap-x-8">
                  {books.map((book) => {
                    const PARAGRAPHS_PER_PAGE = 8;
                    const totalPages = Math.ceil(book.content.length / PARAGRAPHS_PER_PAGE);
                    const currentPage = Math.floor(book.currentParagraphIndex / PARAGRAPHS_PER_PAGE);
                    const progressPercent = totalPages > 0 ? Math.round(((currentPage + 1) / totalPages) * 100) : 0;
                    const safePercent = Math.min(100, Math.max(0, progressPercent));
                    const showProgress = book.currentParagraphIndex > 0;

                    return (
                      <motion.div
                        key={book.id}
                        layoutId={book.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        whileHover={{ y: -8, rotateX: 5, rotateY: 5 }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                        className="group flex flex-col gap-4 cursor-pointer relative perspective-1000"
                        onClick={() => onSelectBook(book)}
                      >
                        {/* Physical Book Cover Effect */}
                        <div className="relative aspect-[2/3] w-full rounded-r-lg rounded-l-sm shadow-[5px_5px_15px_rgba(0,0,0,0.1),10px_10px_30px_rgba(0,0,0,0.05)] transition-all duration-500 group-hover:shadow-[10px_15px_40px_rgba(0,0,0,0.2)] bg-white overflow-hidden transform-gpu preserve-3d">
                          {/* Spine highlight */}
                          <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-gradient-to-r from-black/20 to-transparent z-20 mix-blend-multiply opacity-50" />
                          <div className="absolute top-0 bottom-0 left-[6px] w-[1px] bg-white/30 z-20" />

                          {/* Delete Button */}
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (window.confirm(t('delete.confirm', { ns: 'library', title: book.title }))) {
                                deleteBook(book.id);
                              }
                            }}
                            className="absolute top-2 right-2 z-30 bg-white/90 backdrop-blur text-ink p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-50 hover:text-red-600 shadow-sm transform scale-90 hover:scale-100"
                            title={t('delete.title', { ns: 'library' })}
                          >
                            <Trash2 size={16} />
                          </button>

                          {book.cover ? (
                            <div className="w-full h-full relative">
                              <img src={book.cover} alt={book.title} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/10 pointer-events-none" />
                            </div>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#2D2A26] relative">
                              <div className="absolute inset-4 border border-white/20" />
                              <BookOpen className="text-accent w-8 h-8 mb-4 opacity-80" />
                              <span className="text-white/90 font-display italic text-lg line-clamp-3 leading-tight tracking-wide">{book.title}</span>
                              <div className="h-0.5 w-8 bg-accent mt-4 mb-2" />
                              <span className="text-white/50 text-xs font-sans uppercase tracking-widest">{book.author.split(' ').pop()}</span>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1 px-1">
                          <h3 className="font-display font-bold text-lg text-ink leading-tight line-clamp-2 group-hover:text-accent transition-colors duration-300">
                            {book.title}
                          </h3>
                          <p className="text-sm text-stone-500 font-serif italic line-clamp-1">
                            {book.author}
                          </p>

                          {showProgress ? (
                            <div className="pt-2 flex items-center gap-3">
                              <div className="flex-1 h-1 bg-stone-200 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${safePercent}%` }}
                                  transition={{ duration: 1, ease: "easeOut" }}
                                  className="h-full bg-accent"
                                />
                              </div>
                              <span className="text-xs font-bold text-stone-400 font-sans tabular-nums">{safePercent}%</span>
                            </div>
                          ) : (
                            <div className="pt-2 flex items-center gap-2">
                              <span className="bg-stone-100 text-stone-400 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wider">
                                {t('badges.new', { ns: 'library' })}
                              </span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                /* LIST VIEW */
                <div className="flex flex-col gap-4">
                  {books.map((book) => {
                    const PARAGRAPHS_PER_PAGE = 8;
                    const totalPages = Math.ceil(book.content.length / PARAGRAPHS_PER_PAGE);
                    const currentPage = Math.floor(book.currentParagraphIndex / PARAGRAPHS_PER_PAGE);
                    const progressPercent = totalPages > 0 ? Math.round(((currentPage + 1) / totalPages) * 100) : 0;
                    const showProgress = book.currentParagraphIndex > 0;

                    return (
                      <motion.div
                        key={book.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="group bg-white rounded-xl p-4 border border-stone-100 hover:border-accent/30 hover:shadow-md transition-all flex gap-6 items-center cursor-pointer"
                        onClick={() => onSelectBook(book)}
                      >
                        {/* Small Cover */}
                        <div className="w-16 h-24 flex-none rounded shadow-sm overflow-hidden bg-stone-200 relative">
                          {book.cover ? (
                            <img src={book.cover} alt={book.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-[#2D2A26] text-white">
                              <BookOpen size={20} />
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-display font-bold text-xl text-ink truncate group-hover:text-accent transition-colors">{book.title}</h3>
                          <p className="text-stone-500 font-serif italic">{book.author}</p>
                        </div>

                        {/* Progress */}
                        <div className="w-32 hidden sm:block">
                          {showProgress ? (
                            <>
                              <div className="flex justify-between text-xs text-stone-400 mb-1 font-bold uppercase tracking-wider">
                                <span>{t('list.progressLabel', { ns: 'library' })}</span>
                                <span>{progressPercent}%</span>
                              </div>
                              <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                <div className="h-full bg-accent" style={{ width: `${progressPercent}%` }} />
                              </div>
                            </>
                          ) : (
                            <div className="text-xs text-stone-400 font-bold uppercase tracking-wider bg-stone-100 inline-block px-2 py-1 rounded-md">
                              {t('list.newLabel', { ns: 'library' })}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-4 pl-4 border-l border-stone-100">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (window.confirm(t('delete.confirm', { ns: 'library', title: book.title }))) {
                                deleteBook(book.id);
                              }
                            }}
                            className="p-2 text-stone-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                            title={t('delete.title', { ns: 'library' })}
                          >
                            <Trash2 size={18} />
                          </button>
                          <ChevronRight className="text-stone-300 group-hover:text-accent transition-colors" />
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex-none border-t border-stone-200 bg-paper/80 backdrop-blur-sm z-10">
        <div className="flex justify-between items-center text-stone-400 text-xs font-sans uppercase tracking-widest max-w-7xl mx-auto py-4 px-6 sm:px-12">
          <span>{t('footer.appName', { ns: 'library' })}</span>
          <span>{t('footer.collectionCount', { ns: 'library', count: totalBooks })}</span>
        </div>
      </div>
    </div>
  );
};

export default Library;
