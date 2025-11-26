
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './components/Dashboard';
import FoodLens from './components/FoodLens';
import TextLog from './components/TextLog';
import ChefBot from './components/ChefBot';
import Onboarding from './components/Onboarding';
import { AppView, FoodEntry, UserProfile } from './types';

const App = () => {
  const [view, setView] = useState<AppView>(AppView.ONBOARDING);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Load data from LocalStorage on startup
  useEffect(() => {
    const savedProfile = localStorage.getItem('opti_userProfile');
    const savedEntries = localStorage.getItem('opti_entries');

    if (savedProfile) {
      setUserProfile(JSON.parse(savedProfile));
      setView(AppView.DASHBOARD);
    }
    if (savedEntries) {
      setEntries(JSON.parse(savedEntries));
    }
    setIsLoading(false);
  }, []);

  // Save data whenever it changes
  useEffect(() => {
    if (userProfile) {
      localStorage.setItem('opti_userProfile', JSON.stringify(userProfile));
    }
  }, [userProfile]);

  useEffect(() => {
    localStorage.setItem('opti_entries', JSON.stringify(entries));
  }, [entries]);

  const handleOnboardingComplete = (profile: UserProfile) => {
    setUserProfile(profile);
    setView(AppView.DASHBOARD);
  };

  const handleFoodAnalyzed = (entry: FoodEntry) => {
    setEntries((prev) => [...prev, entry]);
    setView(AppView.DASHBOARD);
  };

  const handleReset = () => {
    if(confirm('Reset all data? This cannot be undone.')) {
        localStorage.clear();
        window.location.reload();
    }
  }

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleViewChange = (newView: AppView) => {
    setView(newView);
    setIsMenuOpen(false);
  }

  if (isLoading) return null;

  if (view === AppView.ONBOARDING) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen bg-dark text-white font-sans max-w-md mx-auto relative shadow-2xl overflow-hidden flex flex-col">
      
      {/* Top Bar for Reset (Hidden feature for demo) */}
      <div className="absolute top-0 right-0 p-2 z-50 opacity-20 hover:opacity-100 transition-opacity">
        <button onClick={handleReset} className="text-xs text-red-500 font-mono">Reset App</button>
      </div>

      {/* Content Area */}
      <main className="flex-1 overflow-y-auto pt-6 px-4 pb-24 scroll-smooth">
        {view === AppView.DASHBOARD && userProfile && (
          <Dashboard entries={entries} userProfile={userProfile} />
        )}
        
        {view === AppView.CHEF_BOT && userProfile && (
          <ChefBot entries={entries} userProfile={userProfile} />
        )}
      </main>

      {/* Overlays */}
      {view === AppView.FOOD_LENS && (
        <FoodLens 
            onAnalyzeComplete={handleFoodAnalyzed} 
            onCancel={() => setView(AppView.DASHBOARD)} 
        />
      )}

      {view === AppView.TEXT_LOG && (
        <TextLog
            onAnalyzeComplete={handleFoodAnalyzed}
            onCancel={() => setView(AppView.DASHBOARD)}
        />
      )}

      {/* Add Menu Overlay */}
      {isMenuOpen && (
        <div className="absolute inset-0 bg-black/80 z-30 flex flex-col justify-end pb-24 animate-fade-in" onClick={() => setIsMenuOpen(false)}>
            <div className="flex flex-col gap-4 px-8 mb-4">
                <button 
                    onClick={(e) => { e.stopPropagation(); handleViewChange(AppView.FOOD_LENS); }}
                    className="bg-surface border border-gray-700 p-4 rounded-2xl flex items-center gap-4 hover:bg-gray-800 transition-colors shadow-xl"
                >
                    <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center text-primary">
                        <i className="fa-solid fa-camera text-xl"></i>
                    </div>
                    <div className="text-left">
                        <h4 className="font-bold text-white">Scan Food</h4>
                        <p className="text-xs text-gray-400">Use AI Vision to analyze meal</p>
                    </div>
                </button>

                <button 
                     onClick={(e) => { e.stopPropagation(); handleViewChange(AppView.TEXT_LOG); }}
                     className="bg-surface border border-gray-700 p-4 rounded-2xl flex items-center gap-4 hover:bg-gray-800 transition-colors shadow-xl"
                >
                    <div className="w-12 h-12 bg-secondary/20 rounded-full flex items-center justify-center text-secondary">
                        <i className="fa-solid fa-pen text-xl"></i>
                    </div>
                    <div className="text-left">
                        <h4 className="font-bold text-white">Manual Log</h4>
                        <p className="text-xs text-gray-400">Type description or use quick add</p>
                    </div>
                </button>
            </div>
        </div>
      )}

      {/* Bottom Navigation */}
      {view !== AppView.FOOD_LENS && view !== AppView.TEXT_LOG && (
        <div className="absolute bottom-0 left-0 right-0 bg-surface/95 border-t border-gray-800 p-4 pb-6 flex justify-around items-center z-40 backdrop-blur-md">
          <button 
            onClick={() => handleViewChange(AppView.DASHBOARD)}
            className={`flex flex-col items-center gap-1 transition-colors ${view === AppView.DASHBOARD ? 'text-primary' : 'text-gray-500 hover:text-gray-300'}`}
          >
            <i className="fa-solid fa-chart-pie text-xl"></i>
            <span className="text-[10px] font-medium">Flow</span>
          </button>

          <button 
            onClick={toggleMenu}
            className={`w-14 h-14 rounded-full -mt-10 shadow-lg flex items-center justify-center text-white hover:scale-105 transition-transform active:scale-95 ring-4 ring-dark z-50 ${isMenuOpen ? 'bg-gray-700 rotate-45' : 'bg-primary shadow-primary/40'}`}
          >
             <i className="fa-solid fa-plus text-2xl transition-transform"></i>
          </button>

          <button 
            onClick={() => handleViewChange(AppView.CHEF_BOT)}
            className={`flex flex-col items-center gap-1 transition-colors ${view === AppView.CHEF_BOT ? 'text-primary' : 'text-gray-500 hover:text-gray-300'}`}
          >
            <i className="fa-solid fa-user-doctor text-xl"></i>
            <span className="text-[10px] font-medium">Chef AI</span>
          </button>
        </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
