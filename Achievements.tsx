import React, { useState } from "react";
import { 
  Trophy, 
  Flame, 
  Clock, 
  CheckCircle, 
  Lock, 
  Sparkles, 
  BookOpen, 
  Award,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Sliders,
  Play,
  Check
} from "lucide-react";

interface Badge {
  id: string;
  title: string;
  description: string;
  category: "streak" | "hours" | "progress" | "general";
  reqValue: number;
  currentValue: number;
  unit: string;
  icon: React.ReactNode;
  unlockedColor: string; // Tailwind class
  glowColor: string; // Tailwind glow filter style
}

interface AchievementsProps {
  currentStreak: number;
  totalHoursStudied: number;
  overallProgressPct: number;
  onSimulateValues?: (simulatedStreak: number, simulatedHours: number, simulatedProgress: number) => void;
  isSimulatedActive?: boolean;
}

export function Achievements({ 
  currentStreak, 
  totalHoursStudied, 
  overallProgressPct,
  onSimulateValues,
  isSimulatedActive = false
}: AchievementsProps) {
  // Simulator state inside the component if not managed externally
  const [simStreak, setSimStreak] = useState(currentStreak);
  const [simHours, setSimHours] = useState(totalHoursStudied);
  const [simProgress, setSimProgress] = useState(overallProgressPct);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync with props when not in manual simulation mode
  const effectiveStreak = isSimulating ? simStreak : currentStreak;
  const effectiveHours = isSimulating ? simHours : totalHoursStudied;
  const effectiveProgress = isSimulating ? simProgress : overallProgressPct;

  const badges: Badge[] = [
    {
      id: "streak_10",
      title: "10-Day Momentum",
      description: "Consistent daily prep. Maintain a streak of 10 consecutive study days.",
      category: "streak",
      reqValue: 10,
      currentValue: effectiveStreak,
      unit: "days",
      icon: <Flame className="w-6 h-6" />,
      unlockedColor: "bg-linear-to-tr from-amber-500 to-rose-500 text-white border-amber-400/30",
      glowColor: "shadow-amber-500/25 dark:shadow-amber-500/15"
    },
    {
      id: "hours_100",
      title: "Centurion Scholar",
      description: "Put in the hard work. Accumulate 100 total hours of logged focus study time.",
      category: "hours",
      reqValue: 100,
      currentValue: effectiveHours,
      unit: "hours",
      icon: <Clock className="w-6 h-6" />,
      unlockedColor: "bg-linear-to-tr from-blue-500 to-indigo-600 text-white border-indigo-400/30",
      glowColor: "shadow-indigo-500/25 dark:shadow-indigo-500/15"
    },
    {
      id: "progress_50",
      title: "Syllabus Conqueror",
      description: "Halfway through the mountain. Get at least 50% of all curriculum subjects done.",
      category: "progress",
      reqValue: 50,
      currentValue: effectiveProgress,
      unit: "%",
      icon: <Trophy className="w-6 h-6" />,
      unlockedColor: "bg-linear-to-tr from-[#818cf8] to-purple-600 text-white border-purple-400/30",
      glowColor: "shadow-purple-500/25 dark:shadow-purple-500/15"
    },
    {
      id: "streak_basic",
      title: "First Spark",
      description: "Light the fire. Initiate your daily study streak with at least 1 day logged.",
      category: "streak",
      reqValue: 1,
      currentValue: effectiveStreak,
      unit: "days",
      icon: <Award className="w-6 h-6 text-orange-450" />,
      unlockedColor: "bg-linear-to-tr from-orange-400 to-amber-500 text-white border-orange-450/30",
      glowColor: "shadow-orange-500/20"
    },
    {
      id: "hours_basic",
      title: "Deep Work Pioneer",
      description: "Focus blocks. Record your first 5 hours of deep study.",
      category: "hours",
      reqValue: 5,
      currentValue: effectiveHours,
      unit: "hours",
      icon: <BookOpen className="w-6 h-6" />,
      unlockedColor: "bg-linear-to-tr from-cyan-500 to-teal-500 text-white border-teal-400/30",
      glowColor: "shadow-teal-500/20"
    },
    {
      id: "progress_basic",
      title: "Curriculum Catalyst",
      description: "Move the needle. Mark first few topics as complete (reaches at least 10% progress).",
      category: "progress",
      reqValue: 10,
      currentValue: effectiveProgress,
      unit: "%",
      icon: <CheckCircle className="w-6 h-6" />,
      unlockedColor: "bg-linear-to-tr from-emerald-400 to-teal-600 text-white border-emerald-500/30",
      glowColor: "shadow-emerald-500/20"
    }
  ];

  const unlockedCount = badges.filter(b => b.currentValue >= b.reqValue).length;

  const handleApplySimulation = () => {
    if (onSimulateValues) {
      onSimulateValues(simStreak, simHours, simProgress);
    }
  };

  const handleResetSimulation = () => {
    setSimStreak(currentStreak);
    setSimHours(totalHoursStudied);
    setSimProgress(overallProgressPct);
    setIsSimulating(false);
    if (onSimulateValues) {
      onSimulateValues(currentStreak, totalHoursStudied, overallProgressPct);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-6">
      
      {/* HEADER ROW */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-105 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#818cf8]" />
            <h4 className="text-sm font-black uppercase text-stone-900 dark:text-white tracking-wider">
              Student Accomplishments & Medals
            </h4>
          </div>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Earn premium status badges as you hit deep focus milestones and syllabus progress goals.
          </p>
        </div>
        
        {/* Unlocked status badge */}
        <div className="shrink-0 bg-stone-50 dark:bg-zinc-950/30 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-850 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 animate-pulse" />
          <span className="text-xs font-black text-stone-800 dark:text-zinc-200">
            {unlockedCount} of {badges.length} Unlocked
          </span>
        </div>
      </div>

      {/* CORE BADGES GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {badges.map((badge) => {
          const isUnlocked = badge.currentValue >= badge.reqValue;
          const progressPercent = Math.min(100, Math.round((badge.currentValue / badge.reqValue) * 100));
          
          return (
            <div 
              key={badge.id}
              className={`p-4 rounded-xl border transition-all duration-300 relative overflow-hidden flex flex-col justify-between ${
                isUnlocked 
                  ? `bg-white dark:bg-zinc-900 border-stone-200 dark:border-zinc-800 shadow-sm ${badge.glowColor} ring-1 ring-stone-950/5 dark:ring-white/5` 
                  : "bg-stone-50/40 dark:bg-zinc-950/15 border-dashed border-stone-200 dark:border-zinc-850 opacity-80"
              }`}
            >
              {/* Top Row: Medal Icon & Lock Status */}
              <div className="flex items-start gap-3.5">
                
                {/* Visual Circle Badge Container */}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm ${
                  isUnlocked 
                    ? badge.unlockedColor 
                    : "bg-stone-200/55 dark:bg-zinc-800/80 border border-stone-300/35 dark:border-zinc-700 text-stone-400 dark:text-zinc-500"
                }`}>
                  {isUnlocked ? (
                    badge.icon
                  ) : (
                    <div className="relative">
                      <div className="opacity-45">{badge.icon}</div>
                      <div className="absolute inset-0 flex items-center justify-center bg-stone-200/50 dark:bg-zinc-800/50 rounded-lg">
                        <Lock className="w-4 h-4 text-stone-500 dark:text-zinc-400" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Text Description */}
                <div className="space-y-1 pr-4">
                  <div className="flex items-center gap-1.5">
                    <h5 className={`text-xs font-black tracking-tight ${
                      isUnlocked ? "text-stone-900 dark:text-white" : "text-stone-500 dark:text-zinc-400"
                    }`}>
                      {badge.title}
                    </h5>
                    {isUnlocked && (
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold px-1.5 py-0.5 rounded-full uppercase scale-90">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-stone-500 dark:text-zinc-400 leading-normal font-medium">
                    {badge.description}
                  </p>
                </div>
              </div>

              {/* Progress Tracker Footer */}
              <div className="mt-4 pt-3 border-t border-stone-100/60 dark:border-zinc-850/40 space-y-1.5">
                <div className="flex justify-between items-center text-[9px] font-mono">
                  <span className="text-stone-400 dark:text-zinc-500 font-bold uppercase tracking-wider">
                    Progress
                  </span>
                  <span className={`font-black ${
                    isUnlocked ? "text-emerald-600 dark:text-emerald-400" : "text-[#818cf8]"
                  }`}>
                    {badge.currentValue.toFixed(badge.category === "hours" ? 1 : 0)} / {badge.reqValue} {badge.unit} ({progressPercent}%)
                  </span>
                </div>
                
                {/* Progress bar line */}
                <div className="w-full bg-stone-100 dark:bg-zinc-950/50 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      isUnlocked 
                        ? "bg-linear-to-r from-emerald-500 to-teal-500" 
                        : "bg-linear-to-r from-indigo-500 to-violet-500"
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 🛠️ EVALUATION INTERACTIVE SIMULATOR CARD */}
      <div className="bg-linear-to-tr from-amber-500/[0.03] to-indigo-505/[0.03] border border-dashed border-stone-200 dark:border-zinc-800 p-4 rounded-xl space-y-3.5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-500 shrink-0" />
            <div>
              <h5 className="text-[11px] font-black uppercase text-stone-900 dark:text-white tracking-wider">
                Accomplishment Simulation Hub
              </h5>
              <p className="text-[10px] text-stone-500 dark:text-zinc-400">
                Instantly simulate study stats to verify unlocked states & animated glowing cards.
              </p>
            </div>
          </div>
          
          <button
            onClick={() => {
              setIsSimulating(!isSimulating);
              if (isSimulating) {
                // Reset stats when switching off simulation
                handleResetSimulation();
              }
            }}
            className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all border cursor-pointer ${
              isSimulating 
                ? "bg-amber-600 text-white border-amber-500" 
                : "bg-white dark:bg-zinc-950 hover:bg-stone-50 dark:hover:bg-zinc-850 text-stone-600 dark:text-zinc-350 border-stone-250 dark:border-zinc-800"
            }`}
          >
            {isSimulating ? "🛑 Sim Active" : "🛠️ Enable Sim"}
          </button>
        </div>

        {isSimulating && (
          <div className="space-y-3.5 pt-1.5 border-t border-stone-200/50 dark:border-zinc-850 text-xs">
            {/* Slider 1: Streak */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-stone-550 dark:text-zinc-400 font-bold uppercase">Simulate Day Streak:</span>
                <span className="font-extrabold text-orange-500">{simStreak} Days</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="30" 
                value={simStreak} 
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setSimStreak(val);
                  if (onSimulateValues) onSimulateValues(val, simHours, simProgress);
                }}
                className="w-full accent-[#818cf8] cursor-pointer"
              />
            </div>

            {/* Slider 2: Hours */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-stone-550 dark:text-zinc-400 font-bold uppercase">Simulate Study Volume:</span>
                <span className="font-extrabold text-blue-500">{simHours} Hours</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="120" 
                value={simHours} 
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setSimHours(val);
                  if (onSimulateValues) onSimulateValues(simStreak, val, simProgress);
                }}
                className="w-full accent-[#818cf8] cursor-pointer"
              />
            </div>

            {/* Slider 3: Progress */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-stone-550 dark:text-zinc-400 font-bold uppercase">Simulate Syllabus DonePct:</span>
                <span className="font-extrabold text-purple-500">{simProgress}% Complete</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={simProgress} 
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setSimProgress(val);
                  if (onSimulateValues) onSimulateValues(simStreak, simHours, val);
                }}
                className="w-full accent-[#818cf8] cursor-pointer"
              />
            </div>

            {/* Sim Action buttons */}
            <div className="flex gap-2 pt-1 font-mono">
              <button
                type="button"
                onClick={() => {
                  // Set to absolute max to instantly unlock all badges
                  setSimStreak(12);
                  setSimHours(105);
                  setSimProgress(65);
                  if (onSimulateValues) onSimulateValues(12, 105, 65);
                }}
                className="flex-1 py-1.5 bg-[#818cf8]/10 hover:bg-[#818cf8]/20 border border-[#818cf8]/30 rounded-lg text-indigo-750 dark:text-indigo-350 text-[9px] font-bold uppercase tracking-wider transition cursor-pointer"
              >
                ⚡ Max-out (Unlock All)
              </button>
              
              <button
                type="button"
                onClick={handleResetSimulation}
                className="px-3 py-1.5 bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700 rounded-lg text-stone-600 dark:text-zinc-400 border border-stone-200 dark:border-zinc-700 text-[9px] font-bold uppercase tracking-wider transition cursor-pointer"
              >
                Reset to Real
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
