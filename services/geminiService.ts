import { GoogleGenAI, Type, Modality } from "@google/genai";
import {
  DictionaryAnalysis,
  DetectedCharacter,
  GrammarAnalysis,
  UserProgressAnalysis,
  AIResponseLanguage,
} from "../types";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const getLanguageName = (language: AIResponseLanguage) => {
  return language === "en" ? "English" : "Ukrainian";
};

const getLanguageInstruction = (language: AIResponseLanguage) => {
  return `Respond in ${getLanguageName(language)}.`;
};

type CacheEntry<T> = { value: T; timestamp: number };

const CACHE_KEY = "linguist-ai-cache";
const CACHE_TTL_MS = 1000 * 60 * 60 * 24;

let memoryCache: Record<string, CacheEntry<unknown>> | null = null;

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return `${hash}`;
};

const buildCacheKey = (namespace: string, payload: unknown) => {
  return `${namespace}:${hashString(JSON.stringify(payload))}`;
};

const loadCacheStore = () => {
  if (memoryCache) return memoryCache;
  let store: Record<string, CacheEntry<unknown>> = {};
  if (typeof window !== "undefined" && "localStorage" in window) {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          store = parsed as Record<string, CacheEntry<unknown>>;
        }
      } catch {
        store = {};
      }
    }
  }
  memoryCache = store;
  pruneCacheStore();
  return store;
};

const persistCacheStore = () => {
  if (
    typeof window !== "undefined" &&
    "localStorage" in window &&
    memoryCache
  ) {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
    } catch {
      return;
    }
  }
};

const pruneCacheStore = () => {
  if (!memoryCache) return;
  const now = Date.now();
  let changed = false;
  for (const key of Object.keys(memoryCache)) {
    const entry = memoryCache[key];
    if (!entry || typeof entry.timestamp !== "number") {
      delete memoryCache[key];
      changed = true;
      continue;
    }
    if (now - entry.timestamp > CACHE_TTL_MS) {
      delete memoryCache[key];
      changed = true;
    }
  }
  if (changed) {
    persistCacheStore();
  }
};

const getCachedValue = <T>(key: string): T | null => {
  const store = loadCacheStore();
  const entry = store[key] as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    delete store[key];
    persistCacheStore();
    return null;
  }
  return entry.value;
};

const setCachedValue = <T>(key: string, value: T) => {
  const store = loadCacheStore();
  store[key] = { value, timestamp: Date.now() };
  persistCacheStore();
};

// Quick definition/translation for the reader popover
export const translateWord = async (
  word: string,
  sentenceContext: string,
  language: AIResponseLanguage,
): Promise<string> => {
  const cacheKey = buildCacheKey("translateWord", {
    word,
    sentenceContext,
    language,
  });
  const cached = getCachedValue<string>(cacheKey);
  if (cached !== null) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Context: "${sentenceContext}"
    Task: Translate the word "${word}" into ${languageName}.
    Constraint: Return ONLY the direct translation (one word or a short phrase) in ${languageName}.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    const result = response.text?.trim() || "Translation failed";
    if (response.text) {
      setCachedValue(cacheKey, result);
    }
    return result;
  } catch (error) {
    console.error("Translation error:", error);
    return "Error";
  }
};

// Deep analysis for saving to dictionary (Flashcards)
export const analyzeWordForDictionary = async (
  word: string,
  sentenceContext: string,
  language: AIResponseLanguage,
): Promise<DictionaryAnalysis> => {
  const cacheKey = buildCacheKey("analyzeWordForDictionary", {
    word,
    sentenceContext,
    language,
  });
  const cached = getCachedValue<DictionaryAnalysis>(cacheKey);
  if (cached) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Analyze the word "${word}" within this context: "${sentenceContext}".
    
    All output fields (translation, definition) MUST be in ${languageName}.
    
    Return JSON:
    1. translation: The translation in ${languageName}.
    2. definition: A clear explanation of the meaning in ${languageName}.
    3. usage: An example sentence using the word in English (keep usage in English for practice).
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translation: { type: Type.STRING },
            definition: { type: Type.STRING },
            usage: { type: Type.STRING },
          },
        },
      },
    });

    if (response.text) {
      const parsed = JSON.parse(response.text) as DictionaryAnalysis;
      setCachedValue(cacheKey, parsed);
      return parsed;
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Dictionary analysis error:", error);
    return {
      translation: "Error",
      definition: "Could not load definition",
      usage: "-",
    };
  }
};

// Analyze Grammar of a sentence
export const analyzeGrammar = async (
  sentence: string,
  language: AIResponseLanguage,
): Promise<GrammarAnalysis | null> => {
  const cacheKey = buildCacheKey("analyzeGrammar", { sentence, language });
  const cached = getCachedValue<GrammarAnalysis>(cacheKey);
  if (cached) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Analyze the grammar of this specific sentence: "${sentence}"
    
    Provide the explanation and structure in ${languageName}.
    
    Return JSON:
    {
      "tense": "e.g., Past Perfect Continuous",
      "structure": "Brief breakdown (e.g., Subject + Auxiliary + Verb...)",
      "explanation": "Why this tense/structure is used here? Explain in ${languageName}."
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tense: { type: Type.STRING },
            structure: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
        },
      },
    });

    if (response.text) {
      const parsed = JSON.parse(response.text) as GrammarAnalysis;
      setCachedValue(cacheKey, parsed);
      return parsed;
    }
    return null;
  } catch (error) {
    console.error("Grammar analysis error:", error);
    return null;
  }
};

// Simplify Text
export const simplifyText = async (
  text: string,
  language: AIResponseLanguage,
): Promise<string> => {
  const cacheKey = buildCacheKey("simplifyText", { text, language });
  const cached = getCachedValue<string>(cacheKey);
  if (cached !== null) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Rewrite the following text in simple, easy-to-understand English (Level A2/B1).
    Keep the original meaning but use simpler vocabulary and sentence structures.
    ${languageName}
    
    Original Text: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    const result = response.text || "Could not simplify text.";
    if (response.text) {
      setCachedValue(cacheKey, result);
    }
    return result;
  } catch (error) {
    console.error("Simplification error:", error);
    return "Error simplifying text.";
  }
};

// Generate Story Recap
export const generateRecap = async (
  previousContent: string[],
  language: AIResponseLanguage,
): Promise<string> => {
  const context = previousContent.join(" ").slice(-3000);
  const cacheKey = buildCacheKey("generateRecap", { context, language });
  const cached = getCachedValue<string>(cacheKey);
  if (cached !== null) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  // Take last ~2000 chars of previous content
  const prompt = `
    You are a helpful reading assistant.
    Based on the following text (which is what the reader just finished):
    "${context}"
    
    Write a concise "Story So Far" recap (3-4 bullet points) to remind the reader what is happening.
    Write the summary in ${languageName}.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    const result = response.text || "Could not generate recap.";
    if (response.text) {
      setCachedValue(cacheKey, result);
    }
    return result;
  } catch (error) {
    console.error("Recap error", error);
    return "Error generating recap.";
  }
};

// Generate an image for the word
export const generateWordImage = async (
  word: string,
): Promise<string | null> => {
  const ai = getAIClient();
  const model = "gemini-2.5-flash-image";

  const prompt = `
    Generate a simple, iconic, vector-style illustration representing the concept of "${word}". 
    Use a clean white background. High contrast, minimalist design suitable for a language learning flashcard.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: prompt }],
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Image generation error:", error);
    return null;
  }
};

// Generate a full scene illustration
export const generateSceneIllustration = async (
  textSegment: string,
): Promise<string | null> => {
  const ai = getAIClient();
  const model = "gemini-2.5-flash-image";

  const prompt = `
    Create a beautiful, atmospheric digital art illustration for the following scene from a book.
    Style: Detailed, storybook style, soft lighting, cinematic composition.
    Text: "${textSegment.substring(0, 1000)}"
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "4:3",
        },
      },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Scene generation error:", error);
    return null;
  }
};

// Generate Audio (TTS)
export const generateSpeech = async (
  text: string,
): Promise<ArrayBuffer | null> => {
  const ai = getAIClient();
  const model = "gemini-2.5-flash-preview-tts";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Fenrir" }, // Deep, storytelling voice
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      // Decode Base64 to ArrayBuffer
      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes.buffer;
    }
    return null;
  } catch (error) {
    console.error("TTS error:", error);
    return null;
  }
};

export const explainContext = async (
  selection: string,
  fullParagraph: string,
  language: AIResponseLanguage,
): Promise<string> => {
  const cacheKey = buildCacheKey("explainContext", {
    selection,
    fullParagraph,
    language,
  });
  const cached = getCachedValue<string>(cacheKey);
  if (cached !== null) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    You are an experienced English teacher.
    
    Fragment: "${selection}"
    Full Context: "${fullParagraph}"
    
    Task: Explain the meaning of this fragment in ${languageName}.
    Explain interesting grammar, idioms, or nuances. Be concise.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    const result = response.text || "Explanation failed";
    if (response.text) {
      setCachedValue(cacheKey, result);
    }
    return result;
  } catch (error) {
    console.error("Explanation error:", error);
    return "Sorry, an error occurred.";
  }
};

export const generateExercise = async (
  words: { original: string; translation: string }[],
  language: AIResponseLanguage,
): Promise<any> => {
  if (words.length === 0) return null;

  const wordsList = words
    .slice(0, 10)
    .map((w) => w.original)
    .join(", ");
  const cacheKey = buildCacheKey("generateExercise", { wordsList, language });
  const cached = getCachedValue<any>(cacheKey);
  if (cached) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Create 3 fill-in-the-blank questions to test knowledge of these words: ${wordsList}.
    The 'translation' field must be an explanation of the context in ${languageName}.
    
    Format JSON Array:
    [{
      "question": "Sentence with ___ (blank)",
      "answer": "correct_word",
      "options": ["word1", "word2", "word3", "correct_word"],
      "translation": "Explanation/Translation here"
    }]
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });
    const parsed = JSON.parse(response.text || "[]");
    if (response.text) {
      setCachedValue(cacheKey, parsed);
    }
    return parsed;
  } catch (error) {
    console.error("Exercise generation error:", error);
    return [];
  }
};

export const generateBookQuiz = async (
  contentContext: string,
  language: AIResponseLanguage,
): Promise<any> => {
  const context = contentContext.substring(0, 3000);
  const cacheKey = buildCacheKey("generateBookQuiz", { context, language });
  const cached = getCachedValue<any>(cacheKey);
  if (cached) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Based on the following text from a book chapter, create a quiz to test reading comprehension.
    Text: "${context}"

    Create 3 multiple choice questions.
    Each question must have 4 options (1 correct, 3 distractors).
    The explanation must be in ${languageName}.
    
    Return ONLY a JSON array with this structure:
    [
      {
        "question": "Question text in English?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctAnswer": "Option A",
        "explanation": "Why this is correct (in ${languageName})."
      }
    ]
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });
    const parsed = JSON.parse(response.text || "[]");
    if (response.text) {
      setCachedValue(cacheKey, parsed);
    }
    return parsed;
  } catch (error) {
    console.error("Quiz generation error:", error);
    return [];
  }
};

// Detect characters present in the current text segment
export const detectCharacters = async (
  textSegment: string,
  language: AIResponseLanguage,
): Promise<DetectedCharacter[]> => {
  const context = textSegment.substring(0, 4000);
  const cacheKey = buildCacheKey("detectCharacters", { context, language });
  const cached = getCachedValue<DetectedCharacter[]>(cacheKey);
  if (cached) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    Identify the top 3-4 distinct characters mentioned or present in this text segment.
    Text: "${context}"
    
    Return JSON Array:
    [{ "name": "Character Name", "role": "Brief role description in ${languageName}" }]
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });
    const parsed = JSON.parse(response.text || "[]");
    if (response.text) {
      setCachedValue(cacheKey, parsed);
    }
    return parsed;
  } catch (error) {
    console.error("Character detection error:", error);
    return [];
  }
};

// Chat with a specific character
export const getCharacterChatResponse = async (
  characterName: string,
  userMessage: string,
  context: string,
  chatHistory: { sender: "user" | "character"; text: string }[],
  language: AIResponseLanguage,
): Promise<string> => {
  const historyStr = chatHistory
    .slice(-4)
    .map((m) => `${m.sender === "user" ? "Reader" : characterName}: ${m.text}`)
    .join("\n");
  const cacheKey = buildCacheKey("getCharacterChatResponse", {
    characterName,
    userMessage,
    context: context.substring(0, 2000),
    historyStr,
    language,
  });
  const cached = getCachedValue<string>(cacheKey);
  if (cached !== null) return cached;

  const ai = getAIClient();
  // Using flash for faster chat responses and to avoid 'thinking mode' constraints
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const prompt = `
    You are roleplaying as ${characterName} from the book.
    
    Current Book Context: "${context.substring(0, 2000)}"
    
    Previous Conversation:
    ${historyStr}
    
    Reader's Message: "${userMessage}"
    
    Task: Respond to the reader AS ${characterName}. 
    - Use the tone, vocabulary, and personality of the character found in the text.
    - Keep it relatively short (under 3 sentences) and conversational.
    - If the reader asks about the plot, explain it from YOUR perspective.
    ${getLanguageInstruction(language)}
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    const result = response.text || "...";
    if (response.text) {
      setCachedValue(cacheKey, result);
    }
    return result;
  } catch (error) {
    console.error("Chat error:", error);
    return "(The character seems lost in thought...)";
  }
};

// AI Progress Analysis (New)
export const analyzeUserProgress = async (
  booksRead: string[],
  wordsSaved: string[],
  language: AIResponseLanguage,
): Promise<UserProgressAnalysis> => {
  const cacheKey = buildCacheKey("analyzeUserProgress", {
    booksRead,
    wordsSaved: wordsSaved.slice(0, 50),
    language,
  });
  const cached = getCachedValue<UserProgressAnalysis>(cacheKey);
  if (cached) return cached;

  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  const languageName = getLanguageName(language);

  const defaultAnalysis: UserProgressAnalysis =
    language === "en"
      ? {
          archetype: "The Novice Explorer",
          description:
            "You are just starting your journey. Add books to discover your style!",
          fluencyPrediction: "Start reading to get a prediction.",
          cefrLevel: "A1 - Beginner",
          topThemes: [],
          studyPlan: {
            dailyGoalMinutes: 15,
            focusArea: "Basic Vocabulary",
            tips: [
              "Read 1 page daily",
              "Save 3 new words",
              "Review saved words",
            ],
            nextMilestone: "Finish first chapter",
          },
        }
      : {
          archetype: "Новачок-дослідник",
          description:
            "Ви лише починаєте шлях. Додайте книги, щоб розкрити свій стиль!",
          fluencyPrediction: "Почніть читати, щоб отримати прогноз.",
          cefrLevel: "A1 - Початковий",
          topThemes: [],
          studyPlan: {
            dailyGoalMinutes: 15,
            focusArea: "Базова лексика",
            tips: [
              "Читайте 1 сторінку щодня",
              "Зберігайте 3 нові слова",
              "Повторюйте збережені слова",
            ],
            nextMilestone: "Завершіть перший розділ",
          },
        };

  // If no data, return defaults
  if (booksRead.length === 0 && wordsSaved.length === 0) {
    return defaultAnalysis;
  }

  const prompt = `
    Analyze the reading habits of this user.
    Books in library: ${booksRead.join(", ")}
    Words saved (sample): ${wordsSaved.slice(0, 50).join(", ")}
    
    Task: Create a "Reader Persona" profile in ${languageName}.
    1. Estimate their CEFR level (A1-C2).
    2. **Create a personalized weekly study plan.**
    
    Return JSON:
    {
      "archetype": "Title like 'The Philosopher'",
      "description": "Description in Ukrainian",
      "fluencyPrediction": "Prediction in Ukrainian",
      "cefrLevel": "B2 - Upper Intermediate",
      "topThemes": ["Genre 1", "Genre 2"],
      "studyPlan": {
        "dailyGoalMinutes": 25,
        "focusArea": "Specific area (e.g. 'Modal Verbs' or 'Medical Vocabulary') in Ukrainian",
        "tips": ["Tip 1 in Ukrainian", "Tip 2 in Ukrainian", "Tip 3 in Ukrainian"],
        "nextMilestone": "Short goal in Ukrainian"
      }
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            archetype: { type: Type.STRING },
            description: { type: Type.STRING },
            fluencyPrediction: { type: Type.STRING },
            cefrLevel: { type: Type.STRING },
            topThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
            studyPlan: {
              type: Type.OBJECT,
              properties: {
                dailyGoalMinutes: { type: Type.NUMBER },
                focusArea: { type: Type.STRING },
                tips: { type: Type.ARRAY, items: { type: Type.STRING } },
                nextMilestone: { type: Type.STRING },
              },
            },
          },
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const result = {
      ...defaultAnalysis,
      ...parsed,
      // Ensure critical fields are present
      cefrLevel: parsed.cefrLevel || defaultAnalysis.cefrLevel,
      studyPlan: parsed.studyPlan || defaultAnalysis.studyPlan,
    };
    if (response.text) {
      setCachedValue(cacheKey, result);
    }
    return result;
  } catch (error) {
    console.error("Progress analysis error", error);
    return {
      ...defaultAnalysis,
      archetype: "The Mystery Reader",
      description: "We need more data to analyze your style.",
    };
  }
};
