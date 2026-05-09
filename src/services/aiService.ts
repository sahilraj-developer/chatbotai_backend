import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import logger from '../config/logger';

let aiClient: GoogleGenAI | null = null;
let deepseekClient: OpenAI | null = null;
let groqClient: OpenAI | null = null;
let openRouterClient: OpenAI | null = null;

const isValidKey = (key?: string) => key && key.trim() !== '' && !key.includes('your_');

const getGeminiClient = () => {
  if (!aiClient && isValidKey(process.env.GEMINI_API_KEY)) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiClient;
};

const getDeepSeekClient = () => {
  if (!deepseekClient && isValidKey(process.env.DEEPSEEK_API_KEY)) {
    deepseekClient = new OpenAI({
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: 'https://api.deepseek.com',
    });
  }
  return deepseekClient;
};

const getGroqClient = () => {
  if (!groqClient && isValidKey(process.env.GROQ_API_KEY)) {
    groqClient = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }
  return groqClient;
};

const getOpenRouterClient = () => {
  if (!openRouterClient && isValidKey(process.env.OPENROUTER_API_KEY)) {
    openRouterClient = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: 'https://openrouter.ai/api/v1',
    });
  }
  return openRouterClient;
};

export const getAiResponse = async (prompt: string): Promise<string> => {
  if (!isValidKey(process.env.GEMINI_API_KEY) && !isValidKey(process.env.DEEPSEEK_API_KEY) && !isValidKey(process.env.GROQ_API_KEY) && !isValidKey(process.env.OPENROUTER_API_KEY)) {
    logger.warn('No valid AI API keys are set. Using mocked response.');
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(`[MOCK] This is a simulated response to: "${prompt}"`);
      }, 1000);
    });
  }

  // Fallback 1: Gemini
  try {
    const ai = getGeminiClient();
    if (ai) {
      logger.info(`Sending prompt to Gemini: "${prompt}"`);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      if (response.text) return response.text;
    }
  } catch (error) {
    logger.error(`Error generating content with Gemini: ${error}. Trying next fallback.`);
  }

  // Fallback 2: Groq (Llama 3 8B - very fast and free tier)
  try {
    const groq = getGroqClient();
    if (groq) {
      logger.info(`Sending prompt to Groq: "${prompt}"`);
      const completion = await groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama3-8b-8192",
      });
      if (completion.choices[0]?.message?.content) return completion.choices[0].message.content;
    }
  } catch (error) {
    logger.error(`Error generating content with Groq: ${error}. Trying next fallback.`);
  }
  
  // Fallback 3: DeepSeek
  try {
    const deepseek = getDeepSeekClient();
    if (deepseek) {
      logger.info(`Sending prompt to DeepSeek: "${prompt}"`);
      const completion = await deepseek.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "deepseek-chat",
      });
      if (completion.choices[0]?.message?.content) return completion.choices[0].message.content;
    }
  } catch (error) {
    logger.error(`Error generating content with DeepSeek: ${error}. Trying next fallback.`);
  }

  // Fallback 4: OpenRouter (Google Gemma 7B free tier)
  try {
    const openrouter = getOpenRouterClient();
    if (openrouter) {
      logger.info(`Sending prompt to OpenRouter: "${prompt}"`);
      const completion = await openrouter.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "google/gemma-7b-it:free",
      });
      if (completion.choices[0]?.message?.content) return completion.choices[0].message.content;
    }
  } catch (error) {
    logger.error(`Error generating content with OpenRouter: ${error}. All fallbacks failed.`);
  }

  return 'Sorry, I encountered an error while processing your request with all available AI providers. Please check your API keys.';
};
