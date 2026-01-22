import { GoogleGenAI, Type, Modality } from "@google/genai";
import { DictionaryAnalysis, DetectedCharacter, GrammarAnalysis, UserProgressAnalysis } from "../types";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// Quick definition/translation for the reader popover
export const translateWord = async (word: string, sentenceContext: string): Promise<string> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  
  // ALWAYS UKRAINIAN
  const prompt = `
    Context: "${sentenceContext}"
    Task: Переклади слово "${word}" українською мовою.
    Constraint: Поверни ТІЛЬКИ прямий переклад (одне слово або коротка фраза).
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text?.trim() || "Translation failed";
  } catch (error) {
    console.error("Translation error:", error);
    return "Error";
  }
};

// Deep analysis for saving to dictionary (Flashcards)
export const analyzeWordForDictionary = async (word: string, sentenceContext: string): Promise<DictionaryAnalysis> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";

  const prompt = `
    Analyze the word "${word}" within this context: "${sentenceContext}".
    
    All output fields (translation, definition) MUST be in UKRAINIAN.
    
    Return JSON:
    1. translation: The translation in Ukrainian.
    2. definition: A clear explanation of the meaning in Ukrainian.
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
          }
        }
      }
    });
    
    if (response.text) {
       return JSON.parse(response.text) as DictionaryAnalysis;
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Dictionary analysis error:", error);
    return {
      translation: "Error",
      definition: "Could not load definition",
      usage: "-"
    };
  }
};

// Analyze Grammar of a sentence
export const analyzeGrammar = async (sentence: string): Promise<GrammarAnalysis | null> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";

  const prompt = `
    Analyze the grammar of this specific sentence: "${sentence}"
    
    Provide the explanation and structure in UKRAINIAN.
    
    Return JSON:
    {
      "tense": "e.g., Past Perfect Continuous",
      "structure": "Brief breakdown (e.g., Subject + Auxiliary + Verb...)",
      "explanation": "Why this tense/structure is used here? Explain in Ukrainian."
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
                explanation: { type: Type.STRING }
            }
        }
      }
    });

    if (response.text) {
        return JSON.parse(response.text) as GrammarAnalysis;
    }
    return null;
  } catch (error) {
    console.error("Grammar analysis error:", error);
    return null;
  }
};

// Simplify Text 
export const simplifyText = async (text: string): Promise<string> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";

  const prompt = `
    Rewrite the following text in simple, easy-to-understand English (Level A2/B1).
    Keep the original meaning but use simpler vocabulary and sentence structures.
    
    Original Text: "${text}"
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "Could not simplify text.";
  } catch (error) {
    console.error("Simplification error:", error);
    return "Error simplifying text.";
  }
};

// Generate Story Recap
export const generateRecap = async (previousContent: string[]): Promise<string> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
    
  // Take last ~2000 chars of previous content
  const context = previousContent.join(" ").slice(-3000);

  const prompt = `
    You are a helpful reading assistant.
    Based on the following text (which is what the reader just finished):
    "${context}"
    
    Write a concise "Story So Far" recap (3-4 bullet points) to remind the reader what is happening.
    Write the summary in UKRAINIAN.
  `;

  try {
    const response = await ai.models.generateContent({
        model,
        contents: prompt
    });
    return response.text || "Could not generate recap.";
  } catch (error) {
      console.error("Recap error", error);
      return "Error generating recap.";
  }
}

// Generate an image for the word
export const generateWordImage = async (word: string): Promise<string | null> => {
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
        parts: [{ text: prompt }]
      }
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
export const generateSceneIllustration = async (textSegment: string): Promise<string | null> => {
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
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "4:3",
        }
      }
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
export const generateSpeech = async (text: string): Promise<ArrayBuffer | null> => {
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
            prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Deep, storytelling voice
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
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

export const explainContext = async (selection: string, fullParagraph: string): Promise<string> => {
  const ai = getAIClient();
  const model = "gemini-3-pro-preview";

  const prompt = `
    Ти досвідчений викладач англійської для українців.
    
    Fragment: "${selection}"
    Full Context: "${fullParagraph}"
    
    Task: Поясни значення цього фрагменту українською мовою.
    Поясни цікаву граматику, ідіоми або відтінки значень. Будь лаконічним.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "Explanation failed";
  } catch (error) {
    console.error("Explanation error:", error);
    return "Sorry, an error occurred.";
  }
};

export const generateExercise = async (words: {original: string, translation: string}[]): Promise<any> => {
  if (words.length === 0) return null;
  
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";

  const wordsList = words.slice(0, 10).map(w => w.original).join(", ");
  
  const prompt = `
    Create 3 fill-in-the-blank questions to test knowledge of these words: ${wordsList}.
    The 'translation' field must be an explanation of the context in UKRAINIAN.
    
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
        responseMimeType: "application/json"
      }
    });
    
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Exercise generation error:", error);
    return [];
  }
};

export const generateBookQuiz = async (contentContext: string): Promise<any> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Based on the following text from a book chapter, create a quiz to test reading comprehension.
    Text: "${contentContext.substring(0, 3000)}"

    Create 3 multiple choice questions.
    Each question must have 4 options (1 correct, 3 distractors).
    
    Return ONLY a JSON array with this structure:
    [
      {
        "question": "Question text in English?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctAnswer": "Option A",
        "explanation": "Why this is correct (in Ukrainian)."
      }
    ]
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });
    
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Quiz generation error:", error);
    return [];
  }
};

// Detect characters present in the current text segment
export const detectCharacters = async (textSegment: string): Promise<DetectedCharacter[]> => {
  const ai = getAIClient();
  const model = "gemini-3-flash-preview";

  const prompt = `
    Identify the top 3-4 distinct characters mentioned or present in this text segment.
    Text: "${textSegment.substring(0, 4000)}"
    
    Return JSON Array:
    [{ "name": "Character Name", "role": "Brief role description (e.g. The Detective)" }]
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });
    return JSON.parse(response.text || "[]");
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
  chatHistory: {sender: 'user'|'character', text: string}[]
): Promise<string> => {
  const ai = getAIClient();
  // Using flash for faster chat responses and to avoid 'thinking mode' constraints
  const model = "gemini-3-flash-preview";

  const historyStr = chatHistory.slice(-4).map(m => `${m.sender === 'user' ? 'Reader' : characterName}: ${m.text}`).join('\n');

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
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "...";
  } catch (error) {
    console.error("Chat error:", error);
    return "(The character seems lost in thought...)";
  }
};

// AI Progress Analysis (New)
export const analyzeUserProgress = async (
  booksRead: string[], 
  wordsSaved: string[]
): Promise<UserProgressAnalysis> => {
  const ai = getAIClient();
  const model = "gemini-3-pro-preview";

  const defaultAnalysis: UserProgressAnalysis = {
      archetype: "The Novice Explorer",
      description: "You are just starting your journey. Add books to discover your style!",
      fluencyPrediction: "Start reading to get a prediction.",
      cefrLevel: "A1 - Beginner",
      topThemes: [],
      studyPlan: {
          dailyGoalMinutes: 15,
          focusArea: "Basic Vocabulary",
          tips: ["Read 1 page daily", "Save 3 new words", "Review saved words"],
          nextMilestone: "Finish first chapter"
      }
  };

  // If no data, return defaults
  if (booksRead.length === 0 && wordsSaved.length === 0) {
      return defaultAnalysis;
  }

  const prompt = `
    Analyze the reading habits of this user.
    Books in library: ${booksRead.join(", ")}
    Words saved (sample): ${wordsSaved.slice(0, 50).join(", ")}
    
    Task: Create a "Reader Persona" profile in UKRAINIAN.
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
                         nextMilestone: { type: Type.STRING }
                      }
                    }
                }
            }
        }
    });
    
    const parsed = JSON.parse(response.text || "{}");
    return {
        ...defaultAnalysis,
        ...parsed,
        // Ensure critical fields are present
        cefrLevel: parsed.cefrLevel || defaultAnalysis.cefrLevel,
        studyPlan: parsed.studyPlan || defaultAnalysis.studyPlan
    };
  } catch (error) {
    console.error("Progress analysis error", error);
    return {
        ...defaultAnalysis,
        archetype: "The Mystery Reader",
        description: "We need more data to analyze your style."
    };
  }
}