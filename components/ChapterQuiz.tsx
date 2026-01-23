import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, BrainCircuit, ChevronRight, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateBookQuiz } from '../services/geminiService';
import { useStore } from '../store';

interface Props {
  content: string; // The text content to generate quiz from
  onClose: () => void;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

const ChapterQuiz: React.FC<Props> = ({ content, onClose }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [completed, setCompleted] = useState(false);
  const aiResponseLanguage = useStore(state => state.aiResponseLanguage);
  const { t } = useTranslation(['reader']);

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const quizData = await generateBookQuiz(content, aiResponseLanguage);
        if (quizData && quizData.length > 0) {
          setQuestions(quizData);
        } else {
          // Fallback or error handling could go here
          console.error("No questions generated");
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [content, aiResponseLanguage]);

  const handleOptionClick = (option: string) => {
    if (selectedOption) return; // Prevent changing answer
    setSelectedOption(option);
    if (option === questions[currentIndex].correctAnswer) {
      setScore(s => s + 1);
    }
    setShowExplanation(true);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setShowExplanation(false);
    } else {
      setCompleted(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-paper w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 bg-white border-b border-stone-100 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-accent/10 p-2 rounded-xl text-accent">
              <BrainCircuit size={20} />
            </div>
            <div>
              <h3 className="font-display font-bold text-ink text-lg">{t('quiz.title', { ns: 'reader' })}</h3>
              <p className="text-xs text-stone-500 font-sans uppercase tracking-wider">{t('labels.aiGenerated', { ns: 'reader' })}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-400 hover:text-ink">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="w-10 h-10 text-accent animate-spin mb-4" />
              <p className="font-display text-xl text-ink mb-2">{t('quiz.loadingTitle', { ns: 'reader' })}</p>
              <p className="text-stone-500 font-sans text-sm">{t('quiz.loadingSubtitle', { ns: 'reader' })}</p>
            </div>
          ) : completed ? (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
                <Check size={40} />
              </div>
              <h2 className="text-3xl font-display font-bold text-ink mb-2">{t('quiz.completedTitle', { ns: 'reader' })}</h2>
              <p className="text-lg text-stone-500 mb-8 font-serif">{t('quiz.score', { ns: 'reader', score, total: questions.length })}</p>

              <button
                onClick={onClose}
                className="bg-stone-900 text-white px-8 py-3 rounded-xl hover:bg-accent transition-all font-medium shadow-lg"
              >
                {t('quiz.backToReading', { ns: 'reader' })}
              </button>
            </div>
          ) : questions.length > 0 ? (
            <div className="flex flex-col h-full">
              <div className="flex justify-between items-center mb-6 text-xs font-bold text-stone-400 uppercase tracking-widest">
                <span>{t('quiz.counter', { ns: 'reader', current: currentIndex + 1, total: questions.length })}</span>
                <span>{t('quiz.points', { ns: 'reader', score })}</span>
              </div>

              <h4 className="text-xl font-serif font-medium text-ink leading-relaxed mb-8">
                {questions[currentIndex].question}
              </h4>

              <div className="space-y-3 mb-8">
                {questions[currentIndex].options.map((option, idx) => {
                  let stateClasses = "bg-white border-stone-200 hover:border-stone-300";

                  if (selectedOption) {
                    if (option === questions[currentIndex].correctAnswer) {
                      stateClasses = "bg-green-50 border-green-200 text-green-800";
                    } else if (option === selectedOption) {
                      stateClasses = "bg-red-50 border-red-200 text-red-800";
                    } else {
                      stateClasses = "opacity-50 border-stone-100";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={!!selectedOption}
                      onClick={() => handleOptionClick(option)}
                      className={`w-full p-4 rounded-xl border text-left font-sans text-sm transition-all duration-200 flex justify-between items-center ${stateClasses} ${!selectedOption && 'hover:shadow-md'}`}
                    >
                      <span>{option}</span>
                      {selectedOption && option === questions[currentIndex].correctAnswer && <Check size={16} />}
                      {selectedOption && option === selectedOption && option !== questions[currentIndex].correctAnswer && <X size={16} />}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {showExplanation && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-stone-100 p-4 rounded-xl mb-6 text-sm text-stone-600 font-serif leading-relaxed"
                  >
                    <strong className="text-ink font-sans block mb-1">{t('quiz.explanationLabel', { ns: 'reader' })}</strong>
                    {questions[currentIndex].explanation}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-auto flex justify-end">
                <button
                  onClick={handleNext}
                  disabled={!selectedOption}
                  className="flex items-center gap-2 bg-ink text-white px-6 py-2.5 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-accent transition-colors"
                >
                  <span>{currentIndex === questions.length - 1 ? t('quiz.finish', { ns: 'reader' }) : t('quiz.next', { ns: 'reader' })}</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-stone-500">
              {t('quiz.loadError', { ns: 'reader' })}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ChapterQuiz;
