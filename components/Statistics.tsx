import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BarChart3, TrendingUp, Book, Brain, Loader2, Award, Trophy, Star, Target, Calendar, ListChecks, ArrowRight, RefreshCw, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store';
import { analyzeUserProgress } from '../services/geminiService';
import { UserProgressAnalysis } from '../types';
import { ACHIEVEMENTS_LIST, checkAchievements } from '../utils/achievementSystem';

interface Props {
  onBack: () => void;
}

const Statistics: React.FC<Props> = ({ onBack }) => {
  const books = useStore(state => state.books);
  const savedWords = useStore(state => state.savedWords);
  const cachedAnalysis = useStore(state => state.userAnalysis);
  const setUserAnalysis = useStore(state => state.setUserAnalysis);
  const aiResponseLanguage = useStore(state => state.aiResponseLanguage);
  const { t } = useTranslation(['statistics', 'achievements']);
  
  const [loading, setLoading] = useState(false);

  // Calculate unlocked achievements locally and in real-time
  const unlockedAchievementIds = useMemo(() => {
     return checkAchievements(books, savedWords);
  }, [books, savedWords]);

  // Initial load logic: Only fetch if no cache exists and we have data
  useEffect(() => {
    if (!cachedAnalysis && (books.length > 0 || savedWords.length > 0)) {
      handleRefreshAnalysis();
    }
  }, []);

  const handleRefreshAnalysis = async () => {
    setLoading(true);
    try {
      const bookTitles = books.map(b => b.title);
      const words = savedWords.map(w => w.original);
      const result = await analyzeUserProgress(bookTitles, words, aiResponseLanguage);
      setUserAnalysis(result);
    } catch (error) {
      console.error("Analysis failed", error);
    } finally {
      setLoading(false);
    }
  };

  // Determine what to show
  const analysis = cachedAnalysis;

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col font-serif">
      <header className="p-6 bg-white border-b border-stone-100 flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-ink transition">
          <ArrowLeft size={20} />
          <span className="font-sans font-medium">{t('nav.back', { ns: 'statistics' })}</span>
        </button>
        <div className="flex items-center gap-2 text-ink">
          <BarChart3 className="text-accent" />
          <span className="font-display font-bold text-xl">{t('header.title', { ns: 'statistics' })}</span>
        </div>
        
        {/* Refresh Button */}
        <button 
          onClick={handleRefreshAnalysis}
          disabled={loading || (books.length === 0 && savedWords.length === 0)}
          className="flex items-center gap-2 text-stone-400 hover:text-accent disabled:opacity-50 transition-colors"
          title={t('actions.refreshTitle', { ns: 'statistics' })}
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          <span className="font-sans font-bold text-xs uppercase tracking-wider hidden sm:inline">
            {loading ? t('actions.refreshLoading', { ns: 'statistics' }) : t('actions.refreshLabel', { ns: 'statistics' })}
          </span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-5xl mx-auto space-y-8">
          
          {/* Hero Stats - Always Real-time from Store */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                 <Book size={60} />
               </div>
               <div className="flex items-center gap-3 mb-2 text-stone-400 text-sm font-sans uppercase tracking-widest">
                 <Book size={16} /> {t('stats.totalBooks', { ns: 'statistics' })}
               </div>
               <div className="text-4xl font-display font-bold text-ink">{books.length}</div>
             </div>
             
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                 <Brain size={60} />
               </div>
               <div className="flex items-center gap-3 mb-2 text-stone-400 text-sm font-sans uppercase tracking-widest">
                 <Brain size={16} /> {t('stats.savedWords', { ns: 'statistics' })}
               </div>
               <div className="text-4xl font-display font-bold text-ink">{savedWords.length}</div>
             </div>

             <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                 <TrendingUp size={60} />
               </div>
               <div className="flex items-center gap-3 mb-2 text-stone-400 text-sm font-sans uppercase tracking-widest">
                 <TrendingUp size={16} /> {t('stats.estimateLevel', { ns: 'statistics' })}
               </div>
               <div className="text-4xl font-display font-bold text-ink">
                 {savedWords.length > 50 ? 'B1' : savedWords.length > 100 ? 'B2' : 'A1/A2'}
               </div>
             </div>
          </div>

          {/* AI Analysis & Plan */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-lg border border-stone-100 overflow-hidden relative"
          >
             <div className="h-2 bg-gradient-to-r from-accent to-yellow-400 w-full" />
             <div className="p-8 md:p-12">
                {loading && !analysis ? (
                   <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="w-10 h-10 text-accent animate-spin mb-4" />
                      <p className="font-sans text-stone-500">{t('analysis.loading', { ns: 'statistics' })}</p>
                   </div>
                ) : analysis ? (
                   <div className={`flex flex-col gap-12 ${loading ? 'opacity-50 pointer-events-none' : ''}`}>
                      
                      {/* Top Row: Archetype & Level */}
                      <div className="flex flex-col md:flex-row gap-8 items-start">
                          <div className="flex-1">
                             <div className="inline-block bg-accent/10 text-accent px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
                                {t('analysis.archetypeLabel', { ns: 'statistics' })}
                             </div>
                             <h2 className="text-4xl font-display font-bold text-ink mb-4">{analysis.archetype}</h2>
                             <p className="text-stone-600 text-lg leading-relaxed font-serif mb-6">
                               {analysis.description}
                             </p>
                             
                             <div className="flex flex-wrap gap-2">
                               {analysis.topThemes.map((theme, idx) => (
                                 <span key={idx} className="bg-stone-100 text-stone-600 px-3 py-1 rounded-md text-sm font-sans font-medium">
                                   {theme}
                                 </span>
                               ))}
                             </div>
                          </div>

                          {/* CEFR Level Badge */}
                          <div className="w-full md:w-auto bg-stone-900 text-white rounded-2xl p-6 min-w-[200px] text-center shadow-xl">
                             <div className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-2">{t('analysis.bookLevelLabel', { ns: 'statistics' })}</div>
                             <div className="text-5xl font-display font-bold text-accent mb-1">{(analysis.cefrLevel || "A1").split(' ')[0]}</div>
                             <div className="text-sm font-sans text-stone-300">{(analysis.cefrLevel || t('analysis.defaultLevel', { ns: 'statistics' })).split('-')[1] || t('analysis.levelFallback', { ns: 'statistics' })}</div>
                          </div>
                      </div>

                      <div className="w-full h-px bg-stone-100" />
                      
                      {/* Personal Plan Section (Premium Feature) */}
                      {analysis.studyPlan && (
                        <div>
                          <div className="flex items-center gap-2 mb-6">
                             <Target className="text-accent" size={24} />
                             <h3 className="font-display font-bold text-2xl text-ink">{t('plan.title', { ns: 'statistics' })}</h3>
                             <span className="bg-yellow-100 text-yellow-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wider ml-2">{t('labels.aiGenerated', { ns: 'statistics' })}</span>
                          </div>

                          <div className="bg-gradient-to-br from-stone-50 to-white border border-stone-200 rounded-2xl p-6 md:p-8">
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                
                                {/* Daily Goal */}
                                <div className="flex flex-col items-center text-center p-4 bg-white rounded-xl shadow-sm border border-stone-100">
                                   <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center mb-3">
                                      <Calendar size={24} />
                                   </div>
                                   <div className="text-3xl font-bold text-ink mb-1">{t('plan.dailyGoalValue', { ns: 'statistics', minutes: analysis.studyPlan.dailyGoalMinutes })}</div>
                                   <div className="text-xs text-stone-400 uppercase tracking-widest">{t('plan.dailyGoalLabel', { ns: 'statistics' })}</div>
                                </div>

                                {/* Focus Area */}
                                <div className="flex flex-col items-center text-center p-4 bg-white rounded-xl shadow-sm border border-stone-100">
                                   <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-500 flex items-center justify-center mb-3">
                                      <Target size={24} />
                                   </div>
                                   <div className="text-xl font-bold text-ink mb-1 line-clamp-2">{analysis.studyPlan.focusArea}</div>
                                   <div className="text-xs text-stone-400 uppercase tracking-widest">{t('plan.focusLabel', { ns: 'statistics' })}</div>
                                </div>

                                {/* Milestone */}
                                <div className="flex flex-col items-center text-center p-4 bg-white rounded-xl shadow-sm border border-stone-100">
                                   <div className="w-12 h-12 rounded-full bg-green-50 text-green-500 flex items-center justify-center mb-3">
                                      <Award size={24} />
                                   </div>
                                   <div className="text-xl font-bold text-ink mb-1 line-clamp-2">{analysis.studyPlan.nextMilestone}</div>
                                   <div className="text-xs text-stone-400 uppercase tracking-widest">{t('plan.milestoneLabel', { ns: 'statistics' })}</div>
                                </div>
                             </div>

                             <div className="mt-8">
                                <h4 className="font-bold text-stone-600 mb-4 flex items-center gap-2">
                                  <ListChecks size={18} /> {t('plan.tipsLabel', { ns: 'statistics' })}
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                   {analysis.studyPlan.tips.map((tip, i) => (
                                     <div key={i} className="bg-white p-4 rounded-xl border border-stone-100 text-sm text-stone-600 font-serif italic shadow-sm hover:border-accent/30 transition-colors">
                                       "{tip}"
                                     </div>
                                   ))}
                                </div>
                             </div>
                          </div>
                        </div>
                      )}

                      <div className="w-full h-px bg-stone-100" />

                      {/* Achievements Grid (Real-time tracking) */}
                      <div>
                         <div className="flex items-center gap-2 mb-6">
                           <Trophy className="text-yellow-500" size={24} />
                           <h3 className="font-display font-bold text-2xl text-ink">{t('achievements.title', { ns: 'statistics' })}</h3>
                         </div>
                         
                         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                           {ACHIEVEMENTS_LIST.map((ach) => {
                             const isUnlocked = unlockedAchievementIds.includes(ach.id);
                             
                             return (
                               <div 
                                 key={ach.id} 
                                 className={`
                                   p-4 rounded-xl flex items-start gap-3 transition-all duration-300 border
                                   ${isUnlocked 
                                     ? 'bg-stone-50 border-stone-100 hover:shadow-md' 
                                     : 'bg-stone-50/50 border-stone-100 opacity-60 grayscale'
                                   }
                                 `}
                               >
                                 <div className={`
                                    text-3xl w-12 h-12 flex items-center justify-center rounded-full shadow-sm
                                    ${isUnlocked ? 'bg-white' : 'bg-stone-100'}
                                 `}>
                                   {isUnlocked ? ach.icon : <Lock size={16} className="text-stone-400" />}
                                 </div>
                                 <div>
                                   <div className={`font-bold font-sans text-sm ${isUnlocked ? 'text-ink' : 'text-stone-400'}`}>
                                      {t(`achievements.${ach.id}.title`, { ns: 'achievements', defaultValue: ach.title })}
                                   </div>
                                   <div className="text-xs text-stone-500 leading-snug mt-1">
                                      {t(`achievements.${ach.id}.description`, { ns: 'achievements', defaultValue: ach.description })}
                                   </div>
                                 </div>
                               </div>
                             );
                           })}
                         </div>
                      </div>

                   </div>
                ) : (
                   <div className="flex flex-col items-center justify-center py-24 text-center">
                     <div className="bg-stone-100 p-6 rounded-full mb-4">
                        <BarChart3 className="w-12 h-12 text-stone-300" />
                     </div>
                     <h3 className="text-2xl font-display font-bold text-ink mb-2">{t('empty.title', { ns: 'statistics' })}</h3>
                     <p className="text-stone-500 max-w-md mb-8">{t('empty.subtitle', { ns: 'statistics' })}</p>
                     
                     <button 
                        onClick={handleRefreshAnalysis}
                        disabled={books.length === 0}
                        className="bg-accent text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-accent-hover transition disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                       {t('empty.action', { ns: 'statistics' })}
                     </button>
                   </div>
                )}
             </div>
          </motion.div>
          
        </div>
      </div>
    </div>
  );
};

export default Statistics;
