
import React, { useState } from 'react';
import { generateProfileGoal } from '../services/geminiService';
import { UserProfile, MacroData, Gender, ActivityLevel } from '../types';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
}

const STEPS = ['Basics', 'Body', 'Lifestyle', 'Goal'];

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    name: '',
    age: 25,
    gender: 'male',
    height: 170,
    weight: 70,
    activityLevel: 'moderately_active',
    goal: 'maintenance',
    dietaryRestrictions: [],
    allergies: '',
  });

  const handleChange = (field: keyof UserProfile, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(prev => prev + 1);
    } else {
      finishOnboarding();
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(prev => prev - 1);
  };

  const finishOnboarding = async () => {
    setIsGenerating(true);
    try {
      // Use AI to calculate targets based on the structured data
      const macros = await generateProfileGoal(formData);
      
      const fullProfile: UserProfile = {
        ...(formData as UserProfile), // Cast is safe here assuming valid inputs
        targetMacros: macros,
      };
      
      onComplete(fullProfile);
    } catch (error) {
      console.error(error);
      setIsGenerating(false);
    }
  };

  const renderStepContent = () => {
    switch(step) {
      case 0: // Basics
        return (
          <div className="space-y-4 animate-fade-in">
            <h2 className="text-xl font-bold text-white">Let's get to know you</h2>
            <div>
              <label className="block text-xs text-gray-400 mb-1">First Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="w-full bg-surface border border-gray-700 rounded-lg p-3 text-white focus:border-primary outline-none"
                placeholder="Name"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Age</label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => handleChange('age', parseInt(e.target.value))}
                className="w-full bg-surface border border-gray-700 rounded-lg p-3 text-white focus:border-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Gender</label>
              <div className="flex gap-2">
                {(['male', 'female', 'other'] as Gender[]).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleChange('gender', g)}
                    className={`flex-1 py-3 rounded-lg capitalize border ${formData.gender === g ? 'bg-primary/20 border-primary text-primary' : 'bg-surface border-gray-700 text-gray-400'}`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      case 1: // Body
        return (
          <div className="space-y-4 animate-fade-in">
             <h2 className="text-xl font-bold text-white">Body Metrics</h2>
             <div>
              <label className="block text-xs text-gray-400 mb-1">Height (cm)</label>
              <input
                type="number"
                value={formData.height}
                onChange={(e) => handleChange('height', parseInt(e.target.value))}
                className="w-full bg-surface border border-gray-700 rounded-lg p-3 text-white focus:border-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Weight (kg)</label>
              <input
                type="number"
                value={formData.weight}
                onChange={(e) => handleChange('weight', parseInt(e.target.value))}
                className="w-full bg-surface border border-gray-700 rounded-lg p-3 text-white focus:border-primary outline-none"
              />
            </div>
          </div>
        );
      case 2: // Lifestyle
        return (
          <div className="space-y-4 animate-fade-in">
             <h2 className="text-xl font-bold text-white">Activity Level</h2>
             <div className="space-y-2">
                {[
                  { id: 'sedentary', label: 'Sedentary', desc: 'Little to no exercise' },
                  { id: 'lightly_active', label: 'Lightly Active', desc: 'Light exercise 1-3 days/week' },
                  { id: 'moderately_active', label: 'Moderately Active', desc: 'Moderate exercise 3-5 days/week' },
                  { id: 'very_active', label: 'Very Active', desc: 'Hard exercise 6-7 days/week' }
                ].map((level) => (
                  <button
                    key={level.id}
                    onClick={() => handleChange('activityLevel', level.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${formData.activityLevel === level.id ? 'bg-primary/20 border-primary' : 'bg-surface border-gray-700 hover:border-gray-500'}`}
                  >
                    <div className={`font-semibold ${formData.activityLevel === level.id ? 'text-primary' : 'text-white'}`}>{level.label}</div>
                    <div className="text-xs text-gray-400">{level.desc}</div>
                  </button>
                ))}
             </div>
          </div>
        );
      case 3: // Goal
        return (
          <div className="space-y-4 animate-fade-in">
             <h2 className="text-xl font-bold text-white">Your Goal</h2>
             <div className="grid grid-cols-2 gap-2">
               {['weight_loss', 'muscle_gain', 'maintenance', 'energy'].map(goal => (
                 <button
                    key={goal}
                    onClick={() => handleChange('goal', goal)}
                    className={`p-3 rounded-lg border capitalize text-sm font-medium ${formData.goal === goal ? 'bg-primary/20 border-primary text-primary' : 'bg-surface border-gray-700 text-gray-300'}`}
                 >
                   {goal.replace('_', ' ')}
                 </button>
               ))}
             </div>
             
             <div>
               <label className="block text-xs text-gray-400 mb-1">Allergies / Restrictions</label>
               <input
                type="text"
                value={formData.allergies}
                onChange={(e) => handleChange('allergies', e.target.value)}
                placeholder="e.g. Peanuts, Dairy, Gluten"
                className="w-full bg-surface border border-gray-700 rounded-lg p-3 text-white focus:border-primary outline-none"
              />
             </div>
          </div>
        );
      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-dark">
      <div className="w-full max-w-sm">
        {/* Progress Bar */}
        <div className="flex gap-2 mb-8">
          {STEPS.map((_, idx) => (
            <div 
              key={idx} 
              className={`h-1 flex-1 rounded-full transition-colors ${idx <= step ? 'bg-primary' : 'bg-gray-800'}`}
            ></div>
          ))}
        </div>

        {/* Header Icon */}
        <div className="text-center mb-6">
             <div className="w-16 h-16 bg-gradient-to-tr from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
                <i className="fa-solid fa-leaf text-3xl text-white"></i>
            </div>
            {step === 0 && (
                <>
                    <h1 className="text-2xl font-bold text-white mb-1">OptiNourish</h1>
                    <p className="text-sm text-gray-400">Context-Aware Adaptive Nutrition</p>
                </>
            )}
        </div>

        {/* Step Content */}
        <div className="min-h-[300px]">
          {renderStepContent()}
        </div>

        {/* Navigation */}
        <div className="flex gap-4 mt-6">
          {step > 0 && (
            <button
              onClick={handleBack}
              className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl font-medium transition-colors"
            >
              Back
            </button>
          )}
          <button
            onClick={handleNext}
            disabled={isGenerating}
            className="flex-1 py-3 bg-primary hover:bg-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-primary/25 transition-all flex items-center justify-center"
          >
            {isGenerating ? <i className="fa-solid fa-circle-notch fa-spin"></i> : (step === STEPS.length - 1 ? 'Calculate Plan' : 'Next')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
