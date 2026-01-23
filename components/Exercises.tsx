import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SavedWord } from '../types';
import { ArrowLeft, RefreshCw, BrainCircuit, BookOpen, MessageCircle, Sparkles, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateExercise, analyzeWordForDictionary } from '../services/geminiService';
import { useStore } from '../store';

interface Props {
  words: SavedWord[];
  onBack: () => void;
}

const Exercises: React.FC<Props> = ({ words, onBack }) => {
  const updateWord = useStore(state => state.updateWord);
  const aiResponseLanguage = useStore(state => state.aiResponseLanguage);
  const { t } = useTranslation(['exercises']);

  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    if (mode === 'quiz' && quizQuestions.length === 0) {
      loadQuiz();
    }
  }, [mode]);

  const loadQuiz = async () => {
    setQuizLoading(true);
    const questions = await generateExercise(words, aiResponseLanguage);
    setQuizQuestions(questions);
    setQuizLoading(false);
  };

  const handleQuizAnswer = (answer: string) => {
    if (selectedAnswer) return;
    setSelectedAnswer(answer);
    if (answer === quizQuestions[quizIndex].answer) {
      setQuizScore(s => s + 1);
    }
    
    setTimeout(() => {
       if (quizIndex < quizQuestions.length - 1) {
         setQuizIndex(i => i + 1);
         setSelectedAnswer(null);
       } else {
         alert(t('quiz.completed', { ns: 'exercises', score: quizScore + (answer === quizQuestions[quizIndex].answer ? 1 : 0), total: quizQuestions.length }));
         setMode('flashcards');
         setQuizIndex(0);
         setQuizScore(0);
         setSelectedAnswer(null);
       }
    }, 1500);
  };

  const handleNextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIndex((prev) => (prev + 1) % words.length);
    }, 200);
  };

  const handleRegenerateCard = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card flip
    if (isRegenerating) return;
    
    setIsRegenerating(true);
    const currentWord = words[currentCardIndex];
    
    try {
      const analysis = await analyzeWordForDictionary(currentWord.original, currentWord.context, aiResponseLanguage);
      
      updateWord(currentWord.id, {
        translation: analysis.translation,
        definition: analysis.definition,
        usage: analysis.usage,
        lastReviewed: Date.now()
      });
    } catch (error) {
      console.error("Failed to regenerate", error);
    } finally {
      setIsRegenerating(false);
    }
  };

  if (words.length === 0) {
    return (
       <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-6 text-center">
          <BrainCircuit className="w-16 h-16 text-stone-300 mb-4" />
          <h2 className="text-xl font-bold font-display text-ink">{t('empty.title', { ns: 'exercises' })}</h2>
          <p className="text-stone-500 mb-6 font-sans">{t('empty.subtitle', { ns: 'exercises' })}</p>
          <button onClick={onBack} className="text-accent font-medium hover:underline">{t('empty.back', { ns: 'exercises' })}</button>
       </div>
    );
  }

  const currentWord = words[currentCardIndex];

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="p-4 flex items-center justify-between bg-white border-b border-stone-200">
        <button onClick={onBack} className="p-2 hover:bg-stone-100 rounded-full flex items-center gap-2 text-stone-500 font-sans">
          <ArrowLeft className="text-ink" size={20} />
          <span className="hidden sm:inline text-sm font-medium">{t('nav.back', { ns: 'exercises' })}</span>
        </button>

        <div className="flex gap-2 bg-stone-100 p-1 rounded-lg">
           <button 
             onClick={() => setMode('flashcards')}
             className={`px-4 py-1.5 rounded-md text-sm font-medium transition font-sans ${mode === 'flashcards' ? 'bg-white shadow text-ink' : 'text-stone-500 hover:text-stone-700'}`}
           >
             {t('tabs.flashcards', { ns: 'exercises' })}
           </button>
           <button 
             onClick={() => setMode('quiz')}
             className={`px-4 py-1.5 rounded-md text-sm font-medium transition font-sans ${mode === 'quiz' ? 'bg-white shadow text-ink' : 'text-stone-500 hover:text-stone-700'}`}
           >
             {t('tabs.quiz', { ns: 'exercises' })}
           </button>
        </div>

        <div className="w-20"></div> {/* Spacer for alignment */}
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6">
        
        {mode === 'flashcards' && (
          <div className="w-full max-w-md perspective-1000">
            <div className="text-center mb-4 text-stone-400 text-sm font-sans">
               {t('flashcards.counter', { ns: 'exercises', current: currentCardIndex + 1, total: words.length })}
            </div>
            
            <motion.div
              className="relative w-full aspect-[3/4] sm:aspect-[4/3] cursor-pointer"
              onClick={() => setIsFlipped(!isFlipped)}
              initial={false}
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Front */}
              <div 
                className="absolute inset-0 bg-white rounded-3xl shadow-xl flex flex-col items-center justify-center p-6 border border-stone-100 overflow-hidden"
                style={{ backfaceVisibility: "hidden" }}
              >
                {currentWord.imageUrl ? (
                   <div className="w-full h-40 mb-4 bg-stone-50 rounded-lg flex items-center justify-center overflow-hidden">
                      <img src={currentWord.imageUrl} alt={currentWord.original} className="w-full h-full object-contain mix-blend-multiply" />
                   </div>
                ) : (
                   <div className="w-full h-40 mb-4 bg-stone-50 rounded-lg flex items-center justify-center">
                     <BrainCircuit className="text-stone-200 w-16 h-16" />
                   </div>
                )}

                <h2 className="text-4xl font-display font-bold text-ink mb-2 italic text-center">{currentWord.original}</h2>
                <div className="mt-4 text-stone-300 flex items-center gap-2 text-xs font-sans">
                  <RefreshCw size={12} /> <span>{t('flashcards.flipHint', { ns: 'exercises' })}</span>
                </div>
              </div>

              {/* Back - Detailed Info */}
              <div 
                className="absolute inset-0 bg-stone-900 rounded-3xl shadow-xl flex flex-col p-8 text-white overflow-y-auto custom-scrollbar relative"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                {/* Regenerate Button */}
                <button 
                  onClick={handleRegenerateCard}
                  disabled={isRegenerating}
                  className="absolute top-4 right-4 text-stone-500 hover:text-accent transition-colors flex items-center gap-2 bg-stone-800/50 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest border border-stone-700"
                >
                  {isRegenerating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  {isRegenerating ? t('flashcards.regenerating', { ns: 'exercises' }) : t('flashcards.regenerate', { ns: 'exercises' })}
                </button>

                <div className="text-center mb-6 mt-4">
                   <h3 className="text-3xl font-display italic text-accent mb-1">{currentWord.translation}</h3>
                   <p className="text-stone-500 text-sm font-sans">{currentWord.original}</p>
                </div>

                <div className="space-y-4 text-sm text-stone-300 font-sans">
                   {currentWord.definition && (
                     <div className="bg-white/5 p-3 rounded-lg">
                       <div className="flex items-center gap-2 text-accent mb-1 text-xs font-bold uppercase tracking-wider">
                        <BookOpen size={12} /> {t('details.definition', { ns: 'exercises' })}
                      </div>
                       <p className="leading-relaxed font-serif">{currentWord.definition}</p>
                     </div>
                   )}

                   {currentWord.usage && (
                     <div className="bg-white/5 p-3 rounded-lg">
                       <div className="flex items-center gap-2 text-accent mb-1 text-xs font-bold uppercase tracking-wider">
                        <MessageCircle size={12} /> {t('details.example', { ns: 'exercises' })}
                      </div>
                       <p className="italic leading-relaxed font-serif">"{currentWord.usage}"</p>
                     </div>
                   )}

                   {/* Fallback to context if no generated fields yet */}
                   {!currentWord.definition && !currentWord.usage && (
                     <div className="border-t border-stone-700 pt-4 mt-2 font-serif">
                       <div className="text-xs text-stone-500 mb-1 uppercase tracking-widest">{t('details.context', { ns: 'exercises' })}</div>
                       <div className="italic">"{currentWord.context}"</div>
                     </div>
                   )}
                </div>
              </div>
            </motion.div>

            <div className="flex justify-center mt-10 gap-6">
              <button 
                 onClick={handleNextCard}
                 className="flex items-center gap-2 px-6 py-3 bg-white border border-stone-200 rounded-full hover:border-accent hover:text-accent shadow-sm transition font-sans font-medium"
              >
                <RefreshCw size={18} />
                <span>{t('flashcards.next', { ns: 'exercises' })}</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'quiz' && (
           <div className="w-full max-w-lg">
             {quizLoading ? (
               <div className="flex flex-col items-center text-stone-500">
                  <RefreshCw className="animate-spin w-8 h-8 mb-4 text-accent" />
                  <p className="font-sans">{t('quiz.loading', { ns: 'exercises' })}</p>
               </div>
             ) : quizQuestions.length > 0 && quizIndex < quizQuestions.length ? (
               <div className="bg-white p-8 rounded-3xl shadow-xl border border-stone-100">
                  <div className="mb-6">
                     <span className="text-xs font-bold text-accent uppercase tracking-wider font-sans">{t('quiz.counter', { ns: 'exercises', current: quizIndex + 1, total: quizQuestions.length })}</span>
                     <h3 className="text-2xl font-display italic mt-3 font-medium leading-relaxed text-ink">
                       {quizQuestions[quizIndex].question.split('___').map((part: string, i: number) => (
                         <React.Fragment key={i}>
                           {part}
                           {i === 0 && <span className="inline-block w-20 border-b-2 border-dashed border-stone-300 mx-2"></span>}
                         </React.Fragment>
                       ))}
                     </h3>
                     <p className="text-sm text-stone-400 mt-2 font-serif">{quizQuestions[quizIndex].translation}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {quizQuestions[quizIndex].options.map((option: string, idx: number) => {
                      const isSelected = selectedAnswer === option;
                      const isCorrect = option === quizQuestions[quizIndex].answer;
                      
                      let btnClass = "bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-700";
                      if (selectedAnswer) {
                        if (isCorrect) btnClass = "bg-green-100 border-green-300 text-green-800";
                        else if (isSelected) btnClass = "bg-red-100 border-red-300 text-red-800";
                        else btnClass = "opacity-50";
                      }

                      return (
                        <button
                          key={idx}
                          disabled={!!selectedAnswer}
                          onClick={() => handleQuizAnswer(option)}
                          className={`p-4 rounded-xl border text-left font-medium font-sans transition-all duration-300 ${btnClass}`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
               </div>
             ) : (
                <div className="text-center text-red-500 font-sans">{t('quiz.loadError', { ns: 'exercises' })}</div>
             )}
           </div>
        )}

      </main>
    </div>
  );
};

export default Exercises;
