
export interface MacroData {
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

export interface FoodEntry {
  id: string;
  name: string;
  timestamp: number;
  macros: MacroData;
  imageUrl?: string;
  confidenceScore?: number; // 0-100 score of how healthy/nutrient-dense the meal is
  analysis: string; // AI commentary
}

export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type Gender = 'male' | 'female' | 'other';

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  height: number; // in cm
  weight: number; // in kg
  activityLevel: ActivityLevel;
  goal: 'weight_loss' | 'muscle_gain' | 'maintenance' | 'energy';
  dietaryRestrictions: string[]; // e.g. "Vegan", "Gluten Free"
  allergies: string;
  targetMacros: MacroData;
}

export enum AppView {
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  FOOD_LENS = 'FOOD_LENS',
  TEXT_LOG = 'TEXT_LOG',
  CHEF_BOT = 'CHEF_BOT',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}
