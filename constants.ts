export const GEMINI_TEXT_MODEL = 'gemini-2.5-flash';
export const GEMINI_VISION_MODEL = 'gemini-2.5-flash-image';

export const SYSTEM_INSTRUCTION_CHEF = `You are "Chef Opti", an elite nutritionist and adaptive chef. 
Your goal is to help the user meet their specific nutrition goals by suggesting meals based on what they have already eaten today.
Be concise, encouraging, and scientific but accessible.
Always prioritize whole foods.`;

export const MOCK_PROFILE_TARGETS = {
  weight_loss: { protein: 150, carbs: 100, fat: 50, calories: 1800 },
  muscle_gain: { protein: 200, carbs: 300, fat: 80, calories: 2800 },
  maintenance: { protein: 150, carbs: 250, fat: 70, calories: 2400 },
  energy: { protein: 140, carbs: 200, fat: 80, calories: 2200 },
};
