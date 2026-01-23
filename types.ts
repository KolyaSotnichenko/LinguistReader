export interface Book {
  id: string;
  title: string;
  author: string;
  cover?: string; // Base64
  content: string[]; // Array of paragraphs
  currentParagraphIndex: number; // Replaces 'progress' for exact tracking
  lastRead: number; // Timestamp
}

export interface SavedWord {
  id: string;
  original: string;
  translation: string;
  definition?: string; // Explanation
  usage?: string; // Example sentence
  imageUrl?: string; // New field for visual association
  context: string; // The original sentence where it was found
  learnedLevel: number; // 0-5 (Spaced repetition)
  lastReviewed: number;
}

export interface FB2Metadata {
  title: string;
  author: string;
  cover: string | null;
}

export type ViewState =
  | "welcome"
  | "library"
  | "reader"
  | "exercises"
  | "add-book"
  | "onboarding"
  | "statistics";
export type AIResponseLanguage = "uk" | "en";

export interface DictionaryAnalysis {
  translation: string;
  definition: string;
  usage: string;
}

export interface GrammarAnalysis {
  tense: string;
  structure: string; // Brief S-V-O breakdown
  explanation: string; // Why this grammar is used
}

export interface ChatMessage {
  id: string;
  sender: "user" | "character";
  text: string;
  timestamp: number;
}

export interface DetectedCharacter {
  name: string;
  role: string; // Short description like "Protagonist" or "The villain"
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  condition: (books: Book[], words: SavedWord[]) => boolean;
}

export interface PersonalizedPlan {
  dailyGoalMinutes: number;
  focusArea: string; // e.g. "Phrasal Verbs" or "Descriptive Adjectives"
  tips: string[]; // 3 actionable tips
  nextMilestone: string; // e.g. "Reach 500 words"
}

export interface UserProgressAnalysis {
  archetype: string; // e.g., "The Linguistic Detective"
  description: string; // Description of their reading style
  fluencyPrediction: string; // e.g., "At this pace, B2 in 3 months"
  cefrLevel: string; // "B1 - Intermediate"
  topThemes: string[]; // e.g., ["Romance", "History"]
  // Achievements are now handled separately by code, not AI
  studyPlan: PersonalizedPlan;
}

export type ReaderTheme = "paper" | "sepia" | "dark";

export interface ReaderSettings {
  theme: ReaderTheme;
  fontSize: number; // in px
  fontFamily: "serif" | "sans";
}
