import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en/common.json';
import enWelcome from './locales/en/welcome.json';
import enLibrary from './locales/en/library.json';
import enAddBook from './locales/en/addBook.json';
import enExercises from './locales/en/exercises.json';
import enStatistics from './locales/en/statistics.json';
import enOnboarding from './locales/en/onboarding.json';
import enReader from './locales/en/reader.json';
import enAchievements from './locales/en/achievements.json';
import enCharacterChat from './locales/en/characterChat.json';
import ukCommon from './locales/uk/common.json';
import ukWelcome from './locales/uk/welcome.json';
import ukLibrary from './locales/uk/library.json';
import ukAddBook from './locales/uk/addBook.json';
import ukExercises from './locales/uk/exercises.json';
import ukStatistics from './locales/uk/statistics.json';
import ukOnboarding from './locales/uk/onboarding.json';
import ukReader from './locales/uk/reader.json';
import ukAchievements from './locales/uk/achievements.json';
import ukCharacterChat from './locales/uk/characterChat.json';

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            uk: {
                common: ukCommon,
                welcome: ukWelcome,
                library: ukLibrary,
                addBook: ukAddBook,
                exercises: ukExercises,
                statistics: ukStatistics,
                onboarding: ukOnboarding,
                reader: ukReader,
                achievements: ukAchievements,
                characterChat: ukCharacterChat
            },
            en: {
                common: enCommon,
                welcome: enWelcome,
                library: enLibrary,
                addBook: enAddBook,
                exercises: enExercises,
                statistics: enStatistics,
                onboarding: enOnboarding,
                reader: enReader,
                achievements: enAchievements,
                characterChat: enCharacterChat
            }
        },
        ns: ['common', 'welcome', 'library', 'addBook', 'exercises', 'statistics', 'onboarding', 'reader', 'achievements', 'characterChat'],
        defaultNS: 'common',
        fallbackLng: 'uk',
        supportedLngs: ['uk', 'en'],
        interpolation: {
            escapeValue: false
        },
        detection: {
            order: ['localStorage', 'navigator', 'htmlTag'],
            caches: ['localStorage']
        }
    });

export default i18n;
