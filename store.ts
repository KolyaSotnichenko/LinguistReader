
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Book, SavedWord, UserProgressAnalysis, ReaderSettings, AIResponseLanguage } from './types';

interface AppState {
  books: Book[];
  savedWords: SavedWord[];
  userAnalysis: UserProgressAnalysis | null; // Cached analysis
  readerSettings: ReaderSettings; // New Settings
  aiResponseLanguage: AIResponseLanguage;
  
  addBook: (book: Book) => void;
  deleteBook: (id: string) => void;
  updateBookProgress: (id: string, paragraphIndex: number) => void;
  
  addWord: (word: SavedWord) => void;
  updateWord: (id: string, updates: Partial<SavedWord>) => void;
  deleteWord: (id: string) => void;

  setUserAnalysis: (analysis: UserProgressAnalysis) => void;
  updateReaderSettings: (settings: Partial<ReaderSettings>) => void; // New Action
  setAiResponseLanguage: (language: AIResponseLanguage) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      books: [],
      savedWords: [],
      userAnalysis: null,
      readerSettings: {
        theme: 'paper',
        fontSize: 19,
        fontFamily: 'serif'
      },
      aiResponseLanguage: 'uk',

      addBook: (book) => set((state) => ({ 
        books: [...state.books, book] 
      })),

      deleteBook: (id) => set((state) => ({ 
        books: state.books.filter((b) => b.id !== id) 
      })),

      updateBookProgress: (id, paragraphIndex) => set((state) => ({
        books: state.books.map((b) => 
          b.id === id 
            ? { ...b, currentParagraphIndex: paragraphIndex, lastRead: Date.now() } 
            : b
        )
      })),

      addWord: (word) => set((state) => {
        // Prevent duplicates based on original word
        if (state.savedWords.some(w => w.original.toLowerCase() === word.original.toLowerCase())) {
          return state;
        }
        return { savedWords: [word, ...state.savedWords] };
      }),
      
      updateWord: (id, updates) => set((state) => ({
        savedWords: state.savedWords.map(w => w.id === id ? { ...w, ...updates } : w)
      })),
      
      deleteWord: (id) => set((state) => ({
        savedWords: state.savedWords.filter(w => w.id !== id)
      })),

      setUserAnalysis: (analysis) => set({ userAnalysis: analysis }),
      
      updateReaderSettings: (settings) => set((state) => ({
        readerSettings: { ...state.readerSettings, ...settings }
      })),
      setAiResponseLanguage: (language) => set({ aiResponseLanguage: language }),
    }),
    {
      name: 'linguist-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
