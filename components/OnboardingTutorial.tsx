import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, BookOpen, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Props {
  onComplete: () => void;
}

const OnboardingTutorial: React.FC<Props> = ({ onComplete }) => {
  const { t } = useTranslation(['onboarding']);
  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-md flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-paper w-full max-w-md rounded-3xl shadow-2xl overflow-hidden relative p-10 flex flex-col items-center text-center font-serif border border-stone-100"
      >
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="w-24 h-24 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-8 relative">
            <Sparkles className="text-accent w-12 h-12" />
            <motion.div 
               animate={{ rotate: 360 }}
               transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
               className="absolute inset-0 border-2 border-dashed border-accent/30 rounded-full"
            />
          </div>

          <h2 className="text-3xl font-display font-bold text-ink mb-4">
             {t('title', { ns: 'onboarding' })}
          </h2>
          
          <p className="text-stone-600 mb-8 leading-relaxed">
            {t('subtitle', { ns: 'onboarding' })}
          </p>
          
          <p className="text-sm text-stone-400 font-sans uppercase tracking-widest mb-8">
            {t('tagline', { ns: 'onboarding' })}
          </p>

          <button 
            onClick={onComplete}
            className="w-full bg-ink text-white py-4 rounded-xl text-lg font-medium shadow-xl hover:bg-accent transition-all flex items-center justify-center gap-3 group"
          >
            {t('cta', { ns: 'onboarding' })} <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default OnboardingTutorial;
