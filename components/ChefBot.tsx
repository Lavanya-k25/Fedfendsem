
import React, { useState, useEffect, useRef } from 'react';
import { chatWithChef } from '../services/geminiService';
import { ChatMessage, FoodEntry, UserProfile } from '../types';

interface ChefBotProps {
  entries: FoodEntry[];
  userProfile: UserProfile;
}

const QUICK_ACTIONS = [
  "🥗 Suggest a Lunch",
  "🍎 Healthy Snack",
  "🏋️ Post-Workout Meal",
  "📉 Low Carb Dinner"
];

const ChefBot: React.FC<ChefBotProps> = ({ entries, userProfile }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'model',
      text: `Hi ${userProfile.name}! I'm Chef Opti. I'm analyzing your macros in real-time. How can I help you balance your day?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Filter entries for TODAY only for the "Current Status" calculation
      const todayStr = new Date().toDateString();
      const todayEntries = entries.filter(e => new Date(e.timestamp).toDateString() === todayStr);

      const todaySummary = todayEntries.map(e => `${e.name} (${e.macros.calories}kcal, P:${e.macros.protein}g)`).join(', ');
      
      const totalCalories = todayEntries.reduce((sum, e) => sum + e.macros.calories, 0);
      const remainingCalories = userProfile.targetMacros.calories - totalCalories;
      
      // Calculate missing macros
      const currentProtein = todayEntries.reduce((sum, e) => sum + e.macros.protein, 0);
      const proteinStatus = currentProtein < userProfile.targetMacros.protein * 0.5 ? "Low Protein Day" : "Protein on Track";

      const context = `
        User Profile: ${JSON.stringify(userProfile)}
        
        CURRENT STATUS (TODAY):
        - Foods Eaten: ${todaySummary || "Nothing logged today yet."}
        - Calories Consumed: ${totalCalories} / ${userProfile.targetMacros.calories}
        - Remaining Budget: ${remainingCalories}
        - Protein Status: ${proteinStatus} (${currentProtein}g eaten)
        
        TASK:
        Provide specific, recipe-focused advice. 
        If asking for a meal, check what macros are missing from TODAY'S budget and suggest accordingly.
        If they have eaten a lot of carbs, suggest fats/protein.
        Keep responses concise (under 100 words) and friendly.
      `;

      // Format history for Gemini SDK
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await chatWithChef(history, userMsg.text, context);

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      setMessages((prev) => [...prev, { 
          id: Date.now().toString(), 
          role: 'model', 
          text: "I'm having trouble connecting to the kitchen right now. Try again?" 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 p-2">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'model' && (
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                     <i className="fa-solid fa-robot text-primary text-xs"></i>
                </div>
            )}
            <div
              className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-md ${
                msg.role === 'user'
                  ? 'bg-primary text-white rounded-br-none'
                  : 'bg-surface border border-gray-700 text-gray-200 rounded-bl-none'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                 <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                     <i className="fa-solid fa-robot text-primary text-xs"></i>
                </div>
                 <div className="bg-surface border border-gray-700 px-4 py-3 rounded-2xl rounded-bl-none flex gap-2 items-center">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                 </div>
            </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Actions & Input */}
      <div className="bg-dark/95 backdrop-blur border-t border-gray-800 p-4 space-y-3">
        {/* Quick Chips */}
        {!isLoading && (
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {QUICK_ACTIONS.map((action) => (
                    <button
                        key={action}
                        onClick={() => handleSend(action)}
                        className="whitespace-nowrap bg-surface border border-gray-700 hover:border-primary/50 hover:bg-surface/80 text-xs text-gray-300 px-3 py-1.5 rounded-full transition-colors"
                    >
                        {action}
                    </button>
                ))}
            </div>
        )}

        <div className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask Chef Opti..."
            className="w-full bg-surface text-white border border-gray-700 rounded-full py-3 px-5 pr-12 focus:outline-none focus:border-primary transition-all shadow-inner"
          />
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-primary rounded-full flex items-center justify-center text-white hover:bg-emerald-600 disabled:opacity-50 disabled:bg-gray-700 transition-all shadow-lg shadow-primary/20"
          >
            <i className="fa-solid fa-paper-plane text-xs"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChefBot;
