import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageSquare, Send, User, Sparkles, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { detectCharacters, getCharacterChatResponse } from '../services/geminiService';
import { DetectedCharacter, ChatMessage } from '../types';
import { useStore } from '../store';

interface Props {
  contextText: string;
  onClose: () => void;
}

const CharacterChat: React.FC<Props> = ({ contextText, onClose }) => {
  const [characters, setCharacters] = useState<DetectedCharacter[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<DetectedCharacter | null>(null);
  const [loadingChars, setLoadingChars] = useState(true);
  const aiResponseLanguage = useStore(state => state.aiResponseLanguage);
  const { t } = useTranslation(['characterChat']);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadCharacters = async () => {
      const chars = await detectCharacters(contextText, aiResponseLanguage);
      setCharacters(chars);
      setLoadingChars(false);
    };
    loadCharacters();
  }, [contextText, aiResponseLanguage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || !selectedCharacter) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: inputText,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    const responseText = await getCharacterChatResponse(
      selectedCharacter.name,
      userMsg.text,
      contextText,
      messages.map(m => ({ sender: m.sender, text: m.text })),
      aiResponseLanguage
    );

    const charMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      sender: 'character',
      text: responseText,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, charMsg]);
    setIsTyping(false);
  };

  const startChat = (char: DetectedCharacter) => {
    setSelectedCharacter(char);
    setMessages([{
      id: 'init',
      sender: 'character',
      text: t('introMessage', { ns: 'characterChat', name: char.name }),
      timestamp: Date.now()
    }]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      className="fixed inset-y-0 right-0 w-full sm:w-[400px] bg-paper shadow-2xl z-50 border-l border-stone-200 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 bg-white border-b border-stone-100 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-accent text-white p-2 rounded-lg">
            <MessageSquare size={18} />
          </div>
          <div>
            <h3 className="font-display font-bold text-ink">{t('header.title', { ns: 'characterChat' })}</h3>
            <p className="text-[10px] text-stone-400 font-sans uppercase tracking-widest">
              {selectedCharacter ? t('header.subtitleWithName', { ns: 'characterChat', name: selectedCharacter.name }) : t('header.subtitleEmpty', { ns: 'characterChat' })}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-full text-stone-400 transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden relative bg-[#F9F7F1]">
        {!selectedCharacter ? (
          // Character Selection Screen
          <div className="h-full overflow-y-auto p-6">
            <h4 className="text-xl font-display font-bold text-ink mb-6 text-center">{t('selection.title', { ns: 'characterChat' })}</h4>

            {loadingChars ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-4">
                <Loader2 className="animate-spin text-accent w-8 h-8" />
                <p className="text-stone-400 font-serif italic">{t('selection.loading', { ns: 'characterChat' })}</p>
              </div>
            ) : characters.length > 0 ? (
              <div className="space-y-3">
                {characters.map((char, idx) => (
                  <motion.button
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => startChat(char)}
                    className="w-full bg-white p-4 rounded-xl shadow-sm border border-stone-100 hover:border-accent hover:shadow-md transition-all flex items-center gap-4 group text-left"
                  >
                    <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-accent group-hover:text-white transition-colors">
                      <User size={24} />
                    </div>
                    <div>
                      <div className="font-bold text-ink font-sans">{char.name}</div>
                      <div className="text-xs text-stone-500 italic">{char.role}</div>
                    </div>
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="text-center text-stone-500 mt-10">
                <p>{t('selection.empty', { ns: 'characterChat' })}</p>
                <button onClick={onClose} className="mt-4 text-accent font-bold hover:underline">{t('selection.back', { ns: 'characterChat' })}</button>
              </div>
            )}
          </div>
        ) : (
          // Chat Screen
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] p-4 rounded-2xl font-serif text-sm leading-relaxed shadow-sm ${msg.sender === 'user'
                      ? 'bg-ink text-white rounded-tr-none'
                      : 'bg-white text-ink border border-stone-100 rounded-tl-none'
                    }`}>
                    {msg.text}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="bg-white border border-stone-100 px-4 py-3 rounded-2xl rounded-tl-none flex gap-1">
                    <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-75"></span>
                    <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce delay-150"></span>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-stone-100">
              <div className="relative">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder={t('input.placeholder', { ns: 'characterChat', name: selectedCharacter.name })}
                  disabled={isTyping}
                  className="w-full bg-stone-50 border border-stone-200 rounded-full pl-5 pr-12 py-3 text-sm focus:outline-none focus:border-accent transition-colors font-sans"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputText.trim() || isTyping}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-accent text-white rounded-full hover:bg-accent-hover disabled:opacity-50 disabled:bg-stone-300 transition-colors"
                >
                  <Send size={16} />
                </button>
              </div>
              <button onClick={() => setSelectedCharacter(null)} className="text-[10px] text-stone-400 uppercase tracking-widest font-bold mt-2 hover:text-ink transition-colors flex items-center justify-center gap-1 w-full">
                {t('input.changeCharacter', { ns: 'characterChat' })}
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default CharacterChat;
