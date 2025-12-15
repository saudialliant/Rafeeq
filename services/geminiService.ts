import { GoogleGenAI, Type } from "@google/genai";
import { Scene, ImageSize } from "../types";

// Helper to get client instance. 
// We create a new instance each time to ensure we pick up any newly selected API key in the environment.
const getAiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const retryWithBackoff = async <T>(
  operation: () => Promise<T>, 
  retries: number = 3, 
  delay: number = 2000
): Promise<T> => {
  try {
    return await operation();
  } catch (error: any) {
    const errString = JSON.stringify(error);
    const message = error.message || error.error?.message || errString;
    
    // Extract status code from various possible locations within the error object
    const status = error.status || 
                   error.code || 
                   error.response?.status || 
                   error.error?.code || 
                   error.error?.status || 
                   0;

    // Check for 503 (Overloaded/Unavailable) or generic "overloaded" messages
    const isOverloaded = status === 503 || 
                         message.includes('503') || 
                         message.includes('overloaded') || 
                         message.includes('UNAVAILABLE');
                         
    // Check for 429 (Rate Limit)
    const isRateLimit = status === 429 || 
                        message.includes('429') || 
                        message.includes('RESOURCE_EXHAUSTED');
    
    if (retries > 0 && (isOverloaded || isRateLimit)) {
      console.warn(`Model busy or rate limited (Status: ${status}). Retrying in ${delay}ms...`, error);
      await wait(delay);
      return retryWithBackoff(operation, retries - 1, delay * 2);
    }
    throw error;
  }
};

export const breakScriptIntoScenes = async (script: string): Promise<Scene[]> => {
  const ai = getAiClient();
  
  // We can also apply retry logic to text generation, though it's less prone to 503s on Pro models compared to Image models.
  return retryWithBackoff(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Analyze the following script and break it down into a sequence of key visual scenes for a storyboard. 
      
      Instructions:
      1. 'visualDescription': Provide a highly detailed visual description in ENGLISH suitable for an image generation model.
      2. 'narrativeContext': Provide a summary of the dialogue or action in ARABIC (اللغة العربية).
      
      Script:
      ${script}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sceneNumber: { type: Type.INTEGER },
              visualDescription: { type: Type.STRING },
              narrativeContext: { type: Type.STRING }
            },
            required: ["sceneNumber", "visualDescription", "narrativeContext"]
          }
        }
      }
    });

    if (response.text) {
      try {
        return JSON.parse(response.text) as Scene[];
      } catch (e) {
        console.error("Failed to parse scenes JSON", e);
        return [];
      }
    }
    return [];
  });
};

export const generateSceneImage = async (prompt: string, size: ImageSize): Promise<string | undefined> => {
  const ai = getAiClient();
  
  // Increased retries to 5 and initial delay to 4000ms for better resilience against 503s
  return retryWithBackoff(async () => {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [
            { text: prompt }
          ]
        },
        config: {
          imageConfig: {
            imageSize: size,
            aspectRatio: "16:9" // Cinematic aspect ratio for storyboards
          }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return undefined;
    } catch (error) {
      // Re-throw to be caught by retryWithBackoff
      throw error;
    }
  }, 5, 4000); 
};

export const createChat = () => {
  const ai = getAiClient();
  return ai.chats.create({
    model: "gemini-3-pro-preview",
    config: {
      systemInstruction: "أنت مساعد إبداعي مفيد لمخرج سينمائي ورسام لوحات قصصية. ساعدهم في تحسين الأفكار، أو تحسين النصوص، أو شرح المفاهيم المرئية. تحدث باللغة العربية."
    }
  });
};