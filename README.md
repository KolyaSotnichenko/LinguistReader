# LinguistReader

**An AI reading companion for language learners.** Upload a book, read it in the browser, and let Gemini explain any word, sentence or grammar point in context, then practise with exercises and quizzes built from what you just read.

## Features

- **Library and reader**: import `.fb2` books, read chapter by chapter, tap a word to translate it.
- **Context-aware explanations**: word translations, dictionary entries, grammar breakdowns, simplified versions of hard passages, and "what does this mean here" explanations.
- **Chat with characters**: the app detects the book's characters and lets you talk to them, in character.
- **Practice**: generated exercises, end-of-chapter quizzes and chapter recaps.
- **Multimodal**: generated illustrations for words and scenes, and text-to-speech.
- **Progress**: reading statistics, achievements, and an AI review of your progress.
- **Interface in English and Ukrainian** (i18next).

## How it works

All AI features live in [`services/geminiService.ts`](services/geminiService.ts): typed functions (`translateWord`, `analyzeGrammar`, `detectCharacters`, `getCharacterChatResponse`, `generateBookQuiz`, ...) that call the Google Gen AI SDK with structured-output schemas and cache responses locally for 24 hours to save tokens.

## Stack

React 19 · TypeScript · Vite · Zustand · Framer Motion · i18next · Google Gen AI SDK (Gemini)

## Run locally

Requires Node.js 18+ and a Gemini API key.

```bash
pnpm install
echo "GEMINI_API_KEY=your-key" > .env.local
pnpm dev
```
