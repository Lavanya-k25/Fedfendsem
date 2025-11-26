import React, { useMemo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from 'recharts';
import { FoodEntry, UserProfile, MacroData } from '../types';

interface DashboardProps {
  entries: FoodEntry[];
  userProfile: UserProfile;
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

// --- FEEDBACK LOOP ENGINE HELPERS ---

const isSameDay = (timestamp1: number, timestamp2: number) => {
    const d1 = new Date(timestamp1);
    const d2 = new Date(timestamp2);
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
};

const getTimeOfDay = (): 'morning' | 'afternoon' | 'evening' | 'night' => {
    const hour = new Date().getHours();
    if (hour < 11) return 'morning';
    if (hour < 16) return 'afternoon';
    if (hour < 21) return 'evening';
    return 'night';
};

const Dashboard: React.FC<DashboardProps> = ({ entries, userProfile }) => {
  const [activeInsightIndex, setActiveInsightIndex] = useState(0);

  // 1. SEPARATE DATA SCOPES
  // Current Day Data (For Charts)
  const todayEntries = useMemo(() => 
    entries.filter(e => isSameDay(e.timestamp, Date.now())), 
  [entries]);

  // Historical Data (For Pattern Recognition)
  const historyEntries = useMemo(() => 
    entries.filter(e => !isSameDay(e.timestamp, Date.now())), 
  [entries]);

  // Calculate Today's Totals
  const todayMacros: MacroData = todayEntries.reduce(
    (acc, entry) => ({
      protein: acc.protein + entry.macros.protein,
      carbs: acc.carbs + entry.macros.carbs,
      fat: acc.fat + entry.macros.fat,
      calories: acc.calories + entry.macros.calories,
    }),
    { protein: 0, carbs: 0, fat: 0, calories: 0 }
  );

  const macroData = [
    { name: 'Protein', value: todayMacros.protein },
    { name: 'Carbs', value: todayMacros.carbs },
    { name: 'Fat', value: todayMacros.fat },
  ];

  const remainingCalories = Math.max(0, userProfile.targetMacros.calories - todayMacros.calories);
  
  // Calculate Average Health Score (Today)
  const todayScore = todayEntries.length > 0 
    ? Math.round(todayEntries.reduce((acc, curr) => acc + (curr.confidenceScore || 0), 0) / todayEntries.length)
    : 0;

  const timeOfDay = getTimeOfDay();

  // --- FEEDBACK LOOP ENGINE ---
  const adaptiveInsights = useMemo(() => {
    const insights: any[] = [];
    
    // Pattern 1: Immediate Status (The "Now" Context)
    const calorieProgress = todayMacros.calories / userProfile.targetMacros.calories;
    
    if (todayEntries.length === 0) {
        if (timeOfDay === 'morning') {
            insights.push({
                title: "Morning Kickstart",
                text: "Empty tank? Start with 500ml of water and a high-protein breakfast to stabilize glucose.",
                icon: "fa-mug-hot",
                color: "text-orange-400",
                bg: "bg-orange-500/10",
                border: "border-orange-500/20"
            });
        } else {
             insights.push({
                title: "Tracking Reminder",
                text: "You haven't logged anything today. Consistency is the secret ingredient to results.",
                icon: "fa-clock",
                color: "text-blue-400",
                bg: "bg-blue-500/10",
                border: "border-blue-500/20"
            });
        }
    } else if (calorieProgress > 0.9 && timeOfDay !== 'night') {
        insights.push({
            title: "Energy Budget Full",
            text: "You've hit your calorie target early. Focus on volume eating (leafy greens) if you're still hungry.",
            icon: "fa-battery-full",
            color: "text-red-400",
            bg: "bg-red-500/10",
            border: "border-red-500/20"
        });
    }

    // Pattern 2: Trend Analysis (The "History" Context)
    // Group history by day
    const dailyHistory: Record<string, MacroData> = {};
    historyEntries.forEach(e => {
        const key = new Date(e.timestamp).toDateString();
        if (!dailyHistory[key]) dailyHistory[key] = { protein: 0, carbs: 0, fat: 0, calories: 0 };
        dailyHistory[key].protein += e.macros.protein;
        dailyHistory[key].calories += e.macros.calories;
    });
    
    const pastDays = Object.values(dailyHistory);
    
    // Check Protein Consistency
    if (pastDays.length >= 2) {
        const last3Days = pastDays.slice(0, 3);
        const avgProtein = last3Days.reduce((sum, d) => sum + d.protein, 0) / last3Days.length;
        const targetProtein = userProfile.targetMacros.protein;

        if (avgProtein < targetProtein * 0.8) {
             insights.push({
                title: "Protein Streak Low",
                text: `Your protein has been low for ${last3Days.length} days. Prioritize lean meats or tofu today to recover.`,
                icon: "fa-dumbbell",
                color: "text-primary",
                bg: "bg-primary/10",
                border: "border-primary/20"
            });
        }
    }

    // Pattern 3: Late Night Habits
    if (timeOfDay === 'night' && remainingCalories > 300) {
        insights.push({
            title: "Late Night Recovery",
            text: "You have calories left. A casein-rich snack (like cottage cheese) now can help muscle repair during sleep.",
            icon: "fa-moon",
            color: "text-indigo-400",
            bg: "bg-indigo-500/10",
            border: "border-indigo-500/20"
        });
    }

    // Pattern 4: Variety Check
    const uniqueFoods = new Set(entries.slice(-10).map(e => e.name.toLowerCase()));
    if (entries.length > 5 && uniqueFoods.size < 4) {
         insights.push({
            title: "Expand Your Palate",
            text: "You've been eating the same foods. Variety improves gut microbiome health. Try a new veggie today!",
            icon: "fa-carrot",
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
            border: "border-emerald-500/20"
        });
    }

    // Fallback Insight
    if (insights.length === 0) {
        insights.push({
            title: "Steady Progress",
            text: "Your logs are consistent. Keep maintaining this rhythm. Remember to hydrate!",
            icon: "fa-droplet",
            color: "text-blue-400",
            bg: "bg-blue-500/10",
            border: "border-blue-500/20"
        });
    }

    return insights;
  }, [todayMacros, historyEntries, entries, timeOfDay, userProfile]);

  // Derived Data for Weekly Chart
  const weeklyData = useMemo(() => {
      const days = [];
      for(let i=6; i>=0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dayStr = d.toDateString();
          // Find entries for this day
          const dayEntries = entries.filter(e => new Date(e.timestamp).toDateString() === dayStr);
          const cals = dayEntries.reduce((sum, e) => sum + e.macros.calories, 0);
          days.push({
              day: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
              calories: cals,
              target: userProfile.targetMacros.calories // For reference
          });
      }
      return days;
  }, [entries, userProfile]);


  return (
    <div className="space-y-6 animate-fade-in pb-8">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Today's Flow</h2>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <p className="text-gray-400 text-sm">Context: {getTimeOfDay().charAt(0).toUpperCase() + getTimeOfDay().slice(1)}</p>
          </div>
        </div>
        <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white font-bold shadow-lg ring-2 ring-primary/20">
          {userProfile.name.charAt(0).toUpperCase()}
        </div>
      </header>

      {/* ADAPTIVE INSIGHT CAROUSEL */}
      <div className="relative">
        <div className={`p-4 rounded-xl border ${adaptiveInsights[0].border} ${adaptiveInsights[0].bg} flex items-start gap-4 shadow-sm transition-all duration-500`}>
            <div className={`w-8 h-8 rounded-full ${adaptiveInsights[0].bg} flex items-center justify-center flex-shrink-0 mt-1`}>
                <i className={`fa-solid ${adaptiveInsights[0].icon} ${adaptiveInsights[0].color}`}></i>
            </div>
            <div>
                <h4 className={`font-bold text-sm ${adaptiveInsights[0].color} mb-1 uppercase tracking-wider`}>
                    {adaptiveInsights[0].title}
                </h4>
                <p className="text-gray-300 text-sm leading-snug">
                    {adaptiveInsights[0].text}
                </p>
            </div>
        </div>
        {adaptiveInsights.length > 1 && (
            <div className="flex justify-center gap-1 mt-2">
                {adaptiveInsights.map((_, idx) => (
                    <div key={idx} className={`w-1.5 h-1.5 rounded-full ${idx === 0 ? 'bg-gray-400' : 'bg-gray-700'}`}></div>
                ))}
            </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Calories Card */}
        <div className="bg-surface p-5 rounded-2xl border border-gray-700/50 shadow-xl relative overflow-hidden group">
          <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl transition-transform group-hover:scale-110"></div>
          <p className="text-gray-400 text-[10px] uppercase tracking-wider font-bold">Calories Remaining</p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className={`text-3xl font-bold tracking-tighter ${remainingCalories < 200 && remainingCalories > 0 ? 'text-red-400' : 'text-white'}`}>
              {remainingCalories}
            </span>
            <span className="text-xs text-gray-500 font-medium">/ {userProfile.targetMacros.calories}</span>
          </div>
          <div className="w-full bg-gray-800 h-1.5 mt-3 rounded-full overflow-hidden">
             <div 
                className={`h-full rounded-full transition-all duration-1000 ease-out ${remainingCalories < 200 ? 'bg-red-500' : 'bg-primary'}`}
                style={{ width: `${Math.min((todayMacros.calories / userProfile.targetMacros.calories) * 100, 100)}%` }}
             ></div>
          </div>
        </div>
        
        {/* Score Card */}
        <div className="bg-surface p-5 rounded-2xl border border-gray-700/50 shadow-xl relative overflow-hidden group">
           <div className="absolute -top-4 -right-4 w-24 h-24 bg-secondary/10 rounded-full blur-2xl transition-transform group-hover:scale-110"></div>
          <p className="text-gray-400 text-[10px] uppercase tracking-wider font-bold">Daily Quality</p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className={`text-3xl font-bold tracking-tighter ${todayScore > 80 ? 'text-emerald-400' : todayScore > 50 ? 'text-yellow-400' : 'text-gray-500'}`}>
              {todayScore === 0 ? '--' : todayScore}
            </span>
            <span className="text-xs text-gray-500 font-medium">/ 100</span>
          </div>
          <p className="text-[10px] text-gray-500 mt-2 font-medium">Nutrient Density Score</p>
        </div>
      </div>

      {/* Weekly Trend (New Feature) */}
      <div className="bg-surface p-4 rounded-2xl border border-gray-700/50 shadow-xl">
        <h3 className="text-xs font-semibold text-gray-400 mb-4 uppercase tracking-wider flex justify-between">
            <span>7-Day Consistency</span>
            {userProfile.targetMacros.calories && <span className="text-primary">Target: {userProfile.targetMacros.calories}</span>}
        </h3>
        <div className="h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                    <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.05)'}}
                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#374151', fontSize: '12px' }}
                    />
                    <Bar dataKey="calories" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} />
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Macro Breakdown */}
      <div className="bg-surface p-6 rounded-2xl border border-gray-700/50 shadow-xl backdrop-blur-sm">
        <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Today's Balance</h3>
        <div className="flex items-center gap-6">
            <div className="h-32 w-32 flex-shrink-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                    data={macroData}
                    innerRadius={38}
                    outerRadius={55}
                    paddingAngle={6}
                    dataKey="value"
                    stroke="none"
                    cornerRadius={4}
                    >
                    {macroData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                    </Pie>
                </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                    <span className="text-[10px] text-gray-400 uppercase font-bold">Eaten</span>
                    <span className="text-xl font-bold text-white">{todayMacros.calories}</span>
                </div>
            </div>
            
            <div className="flex-1 space-y-4">
                {macroData.map((item, idx) => {
                    const target = idx === 0 ? userProfile.targetMacros.protein : idx === 1 ? userProfile.targetMacros.carbs : userProfile.targetMacros.fat;
                    const percent = Math.min((item.value / target) * 100, 100);
                    return (
                        <div key={item.name} className="group">
                            <div className="flex justify-between text-xs mb-1.5">
                                <span className="text-gray-300 font-medium">{item.name}</span>
                                <span className="text-gray-400">{item.value}g <span className="text-gray-600">/ {target}g</span></span>
                            </div>
                            <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                                <div 
                                    className="h-full rounded-full transition-all duration-1000 ease-out relative" 
                                    style={{ 
                                        width: `${percent}%`,
                                        backgroundColor: COLORS[idx]
                                    }}
                                >
                                    <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/20"></div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      {/* Recent Entries */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wider">Today's Meals</h3>
        {todayEntries.length === 0 ? (
          <div className="text-center py-8 bg-surface/30 rounded-2xl border-2 border-dashed border-gray-700 flex flex-col items-center justify-center group cursor-pointer hover:bg-surface/50 transition-colors">
            <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <i className="fa-solid fa-camera text-xl text-gray-500 group-hover:text-primary transition-colors"></i>
            </div>
            <p className="text-xs text-gray-400 font-medium">Log your first meal</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayEntries.slice().reverse().map((entry) => (
              <div key={entry.id} className="bg-surface p-3 rounded-xl border border-gray-700 flex gap-4 hover:border-gray-600 transition-colors cursor-default">
                 {/* Image Thumbnail */}
                 <div className="w-16 h-16 rounded-lg bg-gray-800 flex-shrink-0 overflow-hidden relative shadow-inner">
                    {entry.imageUrl ? (
                         <img src={entry.imageUrl} alt={entry.name} className="w-full h-full object-cover transform hover:scale-110 transition-transform duration-500" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500">
                             <i className="fa-solid fa-utensils"></i>
                        </div>
                    )}
                 </div>
                 
                 <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex justify-between items-start mb-1">
                        <h4 className="font-semibold text-white truncate text-sm">{entry.name}</h4>
                        <span className="text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">{entry.macros.calories} kcal</span>
                    </div>
                    <div className="flex gap-3 text-[10px] text-gray-400 font-medium">
                        <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> {entry.macros.protein}g P</span>
                        <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> {entry.macros.carbs}g C</span>
                        <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div> {entry.macros.fat}g F</span>
                    </div>
                 </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;