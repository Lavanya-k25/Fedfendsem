
import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_TEXT_MODEL, GEMINI_VISION_MODEL, SYSTEM_INSTRUCTION_CHEF } from "../constants";
import { FoodEntry, MacroData, UserProfile } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes an image of food to extract nutritional information.
 */
export const analyzeFoodImage = async (base64Image: string, mimeType: string): Promise<Partial<FoodEntry>> => {
  try {
    const prompt = `Analyze this food image. Identify the dish. 
    Estimate the portion size and calculate the Calories, Protein (g), Carbs (g), and Fat (g).
    Also provide a 'confidenceScore' from 0-100 based on nutritional density (100 being extremely healthy whole foods, 0 being processed junk).
    Provide a short 1-sentence analysis commentary on the quality of the meal.`;

    const response = await ai.models.generateContent({
      model: GEMINI_VISION_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            calories: { type: Type.NUMBER },
            protein: { type: Type.NUMBER },
            carbs: { type: Type.NUMBER },
            fat: { type: Type.NUMBER },
            confidenceScore: { type: Type.NUMBER },
            analysis: { type: Type.STRING },
          },
          required: ["name", "calories", "protein", "carbs", "fat", "confidenceScore", "analysis"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");

    return {
      name: result.name,
      macros: {
        calories: result.calories,
        protein: result.protein,
        carbs: result.carbs,
        fat: result.fat,
      },
      confidenceScore: result.confidenceScore,
      analysis: result.analysis,
    };
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    throw new Error("Failed to analyze food image.");
  }
};

/**
 * Analyzes text input of food to extract nutritional information.
 */
export const analyzeFoodText = async (text: string): Promise<Partial<FoodEntry>> => {
    try {
      const prompt = `Analyze this food description: "${text}".
      Estimate standard portion sizes if not specified.
      Calculate Calories, Protein (g), Carbs (g), and Fat (g).
      Provide a 'confidenceScore' (0-100) based on nutritional density.
      Provide a short 1-sentence analysis commentary.`;
  
      const response = await ai.models.generateContent({
        model: GEMINI_TEXT_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
              confidenceScore: { type: Type.NUMBER },
              analysis: { type: Type.STRING },
            },
            required: ["name", "calories", "protein", "carbs", "fat", "confidenceScore", "analysis"],
          },
        },
      });
  
      const result = JSON.parse(response.text || "{}");
  
      return {
        name: result.name,
        macros: {
          calories: result.calories,
          protein: result.protein,
          carbs: result.carbs,
          fat: result.fat,
        },
        confidenceScore: result.confidenceScore,
        analysis: result.analysis,
      };
    } catch (error) {
      console.error("Gemini Text Error:", error);
      throw new Error("Failed to analyze food text.");
    }
  };

/**
 * Chat with the adaptive nutritionist.
 */
export const chatWithChef = async (
  history: { role: string; parts: { text: string }[] }[],
  message: string,
  userContext: string
) => {
  try {
    const chat = ai.chats.create({
      model: GEMINI_TEXT_MODEL,
      config: {
        systemInstruction: `${SYSTEM_INSTRUCTION_CHEF}\n\nUser Context:\n${userContext}`,
      },
      history: history,
    });

    const response = await chat.sendMessage({ message });
    return response.text;
  } catch (error) {
    console.error("Gemini Chat Error:", error);
    throw new Error("Failed to get response from Chef.");
  }
};

/**
 * Generate a personalized profile based on structured input.
 */
export const generateProfileGoal = async (profileData: Partial<UserProfile>): Promise<MacroData> => {
    try {
        const prompt = `
          Act as an expert sports nutritionist. Calculate the optimal daily macros for this person based on their details:
          Name: ${profileData.name}
          Age: ${profileData.age}
          Gender: ${profileData.gender}
          Height: ${profileData.height}cm
          Weight: ${profileData.weight}kg
          Activity Level: ${profileData.activityLevel}
          Goal: ${profileData.goal}
          Diet/Allergies: ${profileData.dietaryRestrictions?.join(', ')} ${profileData.allergies}

          Use the Mifflin-St Jeor equation logic implicitly.
          Return a JSON object with targets for: protein, carbs, fat, and calories.
        `;

        const response = await ai.models.generateContent({
            model: GEMINI_TEXT_MODEL,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        protein: { type: Type.NUMBER },
                        carbs: { type: Type.NUMBER },
                        fat: { type: Type.NUMBER },
                        calories: { type: Type.NUMBER },
                    },
                    required: ["protein", "carbs", "fat", "calories"]
                }
            }
        });
        return JSON.parse(response.text || "{}");
    } catch (e) {
        console.error("Profile Generation Error:", e);
        // Fallback defaults
        return { protein: 150, carbs: 200, fat: 70, calories: 2000 };
    }
}
