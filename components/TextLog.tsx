
import React, { useState } from 'react';
import { analyzeFoodText } from '../services/geminiService';
import { FoodEntry } from '../types';

interface TextLogProps {
  onAnalyzeComplete: (entry: FoodEntry) => void;
  onCancel: () => void;
}

const QUICK_ADDS = [
  { icon: '☕', name: 'Black Coffee' },
  { icon: '🍌', name: 'Banana' },
  { icon: '🥚', name: '2 Boiled Eggs' },
  { icon: '🥪', name: 'Turkey Sandwich' },
  { icon: '🥤', name: 'Protein Shake' },
  { icon: '🥣', name: 'Oatmeal w/ Berries' },
];

const TextLog: React.FC<TextLogProps> = ({ onAnalyzeComplete, onCancel }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (textToAnalyze: string) => {
    if (!textToAnalyze.trim()) return;
    
    setIsLoading(true);
    setError(null);
    setInput(textToAnalyze);

    try {
      const result = await analyzeFoodText(textToAnalyze);
      
      const newEntry: FoodEntry = {
        id: Date.now().toString(),
        name: result.name || textToAnalyze,
        timestamp: Date.now(),
        macros: result.macros || { calories: 0, protein: 0, carbs: 0, fat: 0 },
        confidenceScore: result.confidenceScore || 50,
        analysis: result.analysis || 'Analysis complete.',
      };

      onAnalyzeComplete(newEntry);
    } catch (err) {
      setError('Could not analyze food. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-dark flex flex-col animate-fade-in">
      {/* Header */}
      <div className="p-4 flex justify-between items-center bg-surface border-b border-gray-800">
        <button onClick={onCancel} className="text-gray-400 hover:text-white">
          Cancel
        </button>
        <h3 className="text-white font-semibold">Log Meal</h3>
        <div className="w-10"></div>
      </div>

      <div className="flex-1 p-6 flex flex-col">
        <label className="text-sm text-gray-400 mb-2 font-medium">What did you eat?</label>
        <div className="relative">
            <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g., Grilled salmon with quinoa and broccoli..."
            className="w-full bg-surface border border-gray-700 rounded-xl p-4 text-white placeholder-gray-600 focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none h-32 text-lg"
            autoFocus
            />
             {isLoading && (
                <div className="absolute right-4 bottom-4">
                     <i className="fa-solid fa-circle-notch fa-spin text-primary"></i>
                </div>
            )}
        </div>

        {error && (
            <p className="text-red-400 text-xs mt-2 bg-red-500/10 p-2 rounded border border-red-500/20">{error}</p>
        )}

        <button
          onClick={() => handleAnalyze(input)}
          disabled={!input.trim() || isLoading}
          className="mt-4 w-full bg-primary hover:bg-emerald-600 disabled:opacity-50 disabled:bg-gray-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2"
        >
          {isLoading ? 'Analyzing...' : <>Log Food <i className="fa-solid fa-arrow-right"></i></>}
        </button>

        {/* Quick Adds */}
        <div className="mt-8">
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Quick Add</h4>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ADDS.map((item) => (
              <button
                key={item.name}
                onClick={() => handleAnalyze(item.name)}
                disabled={isLoading}
                className="flex items-center gap-3 p-3 bg-surface border border-gray-700 rounded-xl hover:border-gray-500 hover:bg-gray-800 transition-all text-left group"
              >
                <span className="text-xl group-hover:scale-110 transition-transform">{item.icon}</span>
                <span className="text-sm text-gray-300 font-medium">{item.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TextLog;
