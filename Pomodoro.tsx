import { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX, Minimize2, Maximize2, Zap, Coffee, Award } from "lucide-react";

interface PomodoroProps {
  chapterId: string;
  chapterName: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  onLogStudyTime: (chapterId: string, seconds: number) => void;
  onClose: () => void;
}

export function Pomodoro({
  chapterId,
  chapterName,
  subjectId,
  subjectName,
  subjectColor,
  onLogStudyTime,
  onClose
}: PomodoroProps) {
  const [customWorkMin, setCustomWorkMin] = useState("25");
  const [customBreakMin, setCustomBreakMin] = useState("5");

  const [duration, setDuration] = useState(25 * 60); // default 25 min
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<"work" | "break">("work");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [totalAccumulated, setTotalAccumulated] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Play chime using Web Audio API synthesis
  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playTone = (freq: number, start: number, duration: number, type: OscillatorType = "sine") => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gainNode.gain.setValueAtTime(0, start);
        gainNode.gain.linearRampToValueAtTime(0.2, start + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };
      // Play ascending warm notes (C5, E5, G5, C6)
      playTone(523.25, audioCtx.currentTime, 0.4);
      playTone(659.25, audioCtx.currentTime + 0.15, 0.4);
      playTone(783.99, audioCtx.currentTime + 0.3, 0.4);
      playTone(1046.5, audioCtx.currentTime + 0.45, 0.8, "triangle");
    } catch (e) {
      console.warn("Audio failure", e);
    }
  };

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsRunning(false);
            playChime();
            
            if (mode === "work") {
              onLogStudyTime(chapterId, duration);
              setTotalAccumulated((acc) => acc + duration);
              // Auto-switch to break
              setMode("break");
              const breakM = parseInt(customBreakMin) || 5;
              setDuration(breakM * 60);
              return breakM * 60;
            } else {
              // Auto-switch to work
              setMode("work");
              const workM = parseInt(customWorkMin) || 25;
              setDuration(workM * 60);
              return workM * 60;
            }
          }
          // Log incrementally in database every 1 minute to save state if closed
          if (mode === "work" && (prev % 60 === 0)) {
            onLogStudyTime(chapterId, 60);
            setTotalAccumulated((acc) => acc + 60);
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, mode, chapterId, duration, customWorkMin, customBreakMin]);

  const selectPreset = (minutes: number, isBreak: boolean) => {
    setIsRunning(false);
    setMode(isBreak ? "break" : "work");
    setDuration(minutes * 60);
    setTimeLeft(minutes * 60);
    if (isBreak) {
      setCustomBreakMin(String(minutes));
    } else {
      setCustomWorkMin(String(minutes));
    }
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(duration);
  };

  const toggleRunning = () => {
    setIsRunning(!isRunning);
  };

  const progressPct = ((duration - timeLeft) / duration) * 100;
  const radius = 42;
  const strokeDash = 2 * Math.PI * radius;
  const strokeOffset = strokeDash - (progressPct / 100) * strokeDash;

  const fmtTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (isMinimized) {
    return (
      <div 
        id="minimized-pomodoro"
        className="fixed bottom-16 right-4 z-40 bg-zinc-900 border border-zinc-800 text-white rounded-full px-4 py-2 flex items-center gap-3 shadow-2xl animate-bounce"
        style={{ animationDuration: "3s" }}
      >
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: mode === "work" ? subjectColor : "#22c55e", transform: isRunning ? "scale(1)" : "scale(0.85)" }} />
        <span className="text-xs font-mono font-bold tracking-tight">
          {mode === "work" ? "STUDY" : "BREAK"}: {fmtTime(timeLeft)}
        </span>
        <button onClick={toggleRunning} className="p-1 hover:bg-zinc-800 rounded-full transition-colors text-zinc-300">
          {isRunning ? <Pause size={12} fill="white" /> : <Play size={12} fill="white" />}
        </button>
        <button onClick={() => setIsMinimized(false)} className="p-1 hover:bg-zinc-800 rounded-full transition-colors text-zinc-300">
          <Maximize2 size={12} />
        </button>
      </div>
    );
  }

  return (
    <div 
      id="pomodoro-container"
      className="bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 p-5 shadow-xl transition-all"
    >
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100 dark:border-zinc-800">
        <div>
          <span 
            className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full"
            style={{ backgroundColor: `${subjectColor}15`, color: subjectColor }}
          >
            {subjectName}
          </span>
          <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mt-1 truncate max-w-[180px]">
            {chapterName}
          </h4>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)} 
            className="p-1.5 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded-lg text-stone-500 dark:text-zinc-400"
            title={soundEnabled ? "Mute alert chime" : "Enable alert chime"}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button 
            onClick={() => setIsMinimized(true)} 
            className="p-1.5 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded-lg text-stone-500 dark:text-zinc-400"
            title="Minimize to floating bubble"
          >
            <Minimize2 size={16} />
          </button>
          <button 
            onClick={onClose} 
            className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 text-xs font-semibold px-2 py-1 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center">
        {/* Toggle Mode Title */}
        <div className="flex items-center gap-1.5 mb-3 px-3 py-1 bg-zinc-50 dark:bg-zinc-800 border dark:border-zinc-700/50 rounded-full">
          {mode === "work" ? (
            <>
              <Zap size={14} className="text-amber-500 animate-pulse" />
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Deep Work Phase</span>
            </>
          ) : (
            <>
              <Coffee size={14} className="text-emerald-500" />
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Brain Cleanse Break</span>
            </>
          )}
        </div>

        {/* Timer Countdown Visualiser */}
        <div className="relative w-40 h-40 flex items-center justify-center my-2">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle 
              cx="50" 
              cy="50" 
              r={radius} 
              className="stroke-stone-100 dark:stroke-zinc-800 fill-none" 
              strokeWidth="6"
            />
            <circle 
              cx="50" 
              cy="50" 
              r={radius} 
              fill="none" 
              className="transition-all"
              style={{
                stroke: mode === "work" ? subjectColor : "#10b981",
                strokeWidth: 6,
                strokeDasharray: strokeDash,
                strokeDashoffset: strokeOffset,
                strokeLinecap: "round"
              }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-3xl font-mono font-extrabold text-stone-900 dark:text-stone-50 leading-none">
              {fmtTime(timeLeft)}
            </span>
            <span className="text-[10px] text-stone-400 mt-1 uppercase tracking-widest font-semibold">
              {mode === "work" ? "Remain" : "Rest"}
            </span>
          </div>
        </div>

        {/* Timer Presets */}
        <div className="flex gap-2 mb-4 w-full justify-center">
          <button 
            onClick={() => selectPreset(25, false)}
            className={`px-3 py-1 text-xs rounded-lg font-semibold border transition-all ${
              duration === 25 * 60 && mode === "work"
                ? `bg-stone-900 border-stone-900 text-white dark:bg-stone-100 dark:border-stone-100 dark:text-zinc-900`
                : "bg-stone-50 dark:bg-zinc-800 dark:border-zinc-700/50 text-stone-600 dark:text-zinc-300 hover:border-stone-400"
            }`}
          >
            ⏱️ 25m Focus
          </button>
          <button 
            onClick={() => selectPreset(5, true)}
            className={`px-3 py-1 text-xs rounded-lg font-semibold border transition-all ${
              duration === 5 * 60 && mode === "break"
                ? "bg-emerald-600 border-emerald-600 text-white"
                : "bg-stone-50 dark:bg-zinc-800 dark:border-zinc-700/50 text-stone-600 dark:text-zinc-300 hover:border-stone-400"
            }`}
          >
            ☕ 5m Break
          </button>
          <button 
            onClick={() => selectPreset(15, true)}
            className={`px-3 py-1 text-xs rounded-lg font-semibold border transition-all ${
              duration === 15 * 60 && mode === "break"
                ? "bg-emerald-600 border-emerald-600 text-white"
                : "bg-stone-50 dark:bg-zinc-800 dark:border-zinc-700/50 text-stone-600 dark:text-zinc-300 hover:border-stone-400"
            }`}
          >
            🌴 15m Rest
          </button>
        </div>

        {/* Preference Input Settings */}
        <div className="w-full bg-stone-50/50 dark:bg-zinc-800/20 border border-stone-100 dark:border-zinc-800/50 rounded-xl p-2 mb-4 text-center shadow-2xs">
          <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-zinc-500 block mb-1.5">
            ⚙️ Custom Duration Preference
          </span>
          <div className="flex items-center justify-center gap-2">
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-stone-500 dark:text-zinc-400">Work:</span>
              <input
                type="number"
                min="1"
                max="180"
                value={customWorkMin}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomWorkMin(val);
                  const min = parseInt(val) || 25;
                  if (mode === "work") {
                    setDuration(min * 60);
                    if (!isRunning) {
                      setTimeLeft(min * 60);
                    }
                  }
                }}
                className="w-11 px-1 py-1 text-xs font-extrabold text-center rounded-lg border border-slate-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 text-slate-850 dark:text-slate-100 outline-none"
              />
              <span className="text-[9px] text-stone-400 font-medium font-mono">m</span>
            </div>
            
            <span className="text-stone-300 dark:text-zinc-700 font-normal">|</span>

            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-stone-500 dark:text-zinc-400">Break:</span>
              <input
                type="number"
                min="1"
                max="60"
                value={customBreakMin}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomBreakMin(val);
                  const min = parseInt(val) || 5;
                  if (mode === "break") {
                    setDuration(min * 60);
                    if (!isRunning) {
                      setTimeLeft(min * 60);
                    }
                  }
                }}
                className="w-11 px-1 py-1 text-xs font-extrabold text-center rounded-lg border border-slate-200 dark:border-zinc-750 bg-white dark:bg-zinc-950 text-slate-850 dark:text-slate-100 outline-none"
              />
              <span className="text-[9px] text-stone-400 font-medium font-mono">m</span>
            </div>

            <button
              type="button"
              onClick={() => {
                const workM = parseInt(customWorkMin) || 25;
                const breakM = parseInt(customBreakMin) || 5;
                setIsRunning(false);
                if (mode === "work") {
                  setDuration(workM * 60);
                  setTimeLeft(workM * 60);
                } else {
                  setDuration(breakM * 60);
                  setTimeLeft(breakM * 60);
                }
              }}
              className="text-[9px] font-extrabold uppercase px-2 py-1 bg-indigo-650 hover:bg-indigo-700 text-white rounded transition cursor-pointer border-none shadow-xs"
            >
              Set
            </button>
          </div>
        </div>

        {/* Core Controls */}
        <div className="flex gap-4 items-center justify-center">
          <button 
            onClick={resetTimer}
            className="p-3 text-stone-500 hover:text-stone-800 dark:text-zinc-400 dark:hover:text-stone-100 bg-stone-100 dark:bg-zinc-800 hover:scale-108 active:scale-95 rounded-full transition-all"
            title="Reset active segment"
          >
            <RotateCcw size={18} />
          </button>

          <button 
            onClick={toggleRunning}
            className="p-4 rounded-full text-white shadow-lg shadow-amber-500/10 hover:scale-108 active:scale-95 transition-all"
            style={{ backgroundColor: mode === "work" ? subjectColor : "#10b981" }}
          >
            {isRunning ? <Pause size={24} fill="white" /> : <Play size={24} className="ml-1" fill="white" />}
          </button>
        </div>

        {totalAccumulated > 0 && (
          <div className="mt-4 flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <Award size={14} />
            Study logged this session: {Math.round(totalAccumulated / 60)} mins
          </div>
        )}
      </div>
    </div>
  );
}
