
import { GoogleGenAI, Type } from "@google/genai";
import { Story, Character, StoryPage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const parseStoryAndCharacters = async (rawText: string): Promise<{
  title: string;
  characters: Character[];
  pages: { text: string; illustrationPrompt: string }[];
}> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze this children's story and structure it for a book.
    - Identify main characters and provide extremely detailed visual descriptions (clothing, hair, physical traits) to ensure consistency in illustrations.
    - Split the story into 5-10 pages.
    - For each page, write the text and a specific visual scene description.
    
    STORY TEXT:
    ${rawText}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                visualPrompt: { type: Type.STRING, description: "Detailed physical description for image generation consistency" }
              },
              required: ["name", "description", "visualPrompt"]
            }
          },
          pages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                illustrationPrompt: { type: Type.STRING }
              },
              required: ["text", "illustrationPrompt"]
            }
          }
        },
        required: ["title", "characters", "pages"]
      }
    }
  });

  const data = JSON.parse(response.text);
  return data;
};

export const generateIllustration = async (
  scenePrompt: string, 
  characterPrompts: string[], 
  style: string
): Promise<string | null> => {
  const combinedPrompt = `A children's book illustration in ${style} style. 
  Main character features: ${characterPrompts.join(". ")}.
  Scene description: ${scenePrompt}.
  Keep the style consistent and avoid text in the image.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: combinedPrompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "4:3"
        }
      }
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error) {
    console.error("Image generation error:", error);
  }
  return null;
};
