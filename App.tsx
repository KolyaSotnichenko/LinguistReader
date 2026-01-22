import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import WelcomeScreen from './components/WelcomeScreen';
import Library from './components/Library';
import Reader from './components/Reader';
import Exercises from './components/Exercises';
import AddBook from './components/AddBook';
import Statistics from './components/Statistics';
import OnboardingTutorial from './components/OnboardingTutorial';
import { Book, ViewState } from './types';
import { useStore } from './store';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('welcome');
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  
  const books = useStore(state => state.books);
  const savedWords = useStore(state => state.savedWords);

  useEffect(() => {
    if (books.length > 0) {
      setView('library');
    }
  }, []);

  const handleBookLoaded = () => {
    // Navigate to onboarding after a book is added
    setView('onboarding');
  };

  const handleSelectBook = (book: Book) => {
    const latestBook = books.find(b => b.id === book.id) || book;
    setCurrentBook(latestBook);
    setView('reader');
  };

  return (
    <div className="font-sans text-ink">
       <AnimatePresence mode="wait">
         {view === 'welcome' && (
           <motion.div key="welcome" exit={{ opacity: 0 }} className="absolute inset-0">
             <WelcomeScreen onBookLoaded={handleBookLoaded} />
           </motion.div>
         )}

         {view === 'add-book' && (
           <motion.div key="add-book" initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="absolute inset-0">
             <AddBook onBack={() => setView('library')} onBookAdded={handleBookLoaded} />
           </motion.div>
         )}

         {view === 'onboarding' && (
            <motion.div key="onboarding" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
              <OnboardingTutorial onComplete={() => setView('library')} />
            </motion.div>
         )}

         {view === 'library' && (
           <motion.div key="library" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
             <Library 
               onSelectBook={handleSelectBook} 
               onAddBook={() => setView('add-book')} 
               onOpenExercises={() => setView('exercises')}
               onOpenStatistics={() => setView('statistics')}
             />
           </motion.div>
         )}

         {view === 'reader' && currentBook && (
           <motion.div key="reader" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }} className="absolute inset-0">
             <Reader 
                book={currentBook} 
                onBack={() => setView('library')} 
             />
           </motion.div>
         )}

         {view === 'exercises' && (
            <motion.div key="exercises" initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="absolute inset-0">
              <Exercises 
                words={savedWords} 
                onBack={() => setView('library')} 
              />
            </motion.div>
         )}
         
         {view === 'statistics' && (
            <motion.div key="statistics" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute inset-0">
              <Statistics onBack={() => setView('library')} />
            </motion.div>
         )}
       </AnimatePresence>
    </div>
  );
};

export default App;
