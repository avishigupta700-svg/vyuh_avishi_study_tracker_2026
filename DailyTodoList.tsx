import React, { useState, useEffect, useContext } from "react";
import { Plus, Trash2, CheckCircle2, Circle, Award, Clock, BookOpen, Sparkles } from "lucide-react";
import { SUBJECT_DEFS } from "../data/subjects";
import { TaskItem, DayTodo } from "../types";
import { ThemeContext } from "../App";

interface DailyTodoListProps {
  currentUser: { uid: string; username?: string } | null;
  efficiencyMap: Record<string, number>;
  onUpdateEfficiency: (dateStr: string, score: number) => void;
  todayStr: () => string;
}

const STUDY_TEMPLATES = [
  {
    name: "Balanced Daily Core",
    icon: "⚖️",
    hours: 8,
    tasks: [
      { text: "Ind AS 115 Revenue Contract rules", hours: 3, subjectId: "fr", priority: "high" as const },
      { text: "Portfolio Management Revision Unit 2", hours: 3, subjectId: "afm", priority: "high" as const },
      { text: "Direct Tax: Capital Gains Unit 1", hours: 2, subjectId: "dt", priority: "medium" as const }
    ]
  },
  {
    name: "Intensive Study Boost",
    icon: "🔥",
    hours: 11,
    tasks: [
      { text: "Ind AS 103 Business Combinations practice", hours: 4, subjectId: "fr", priority: "high" as const },
      { text: "Audit of Consolidated Financial Statements", hours: 3, subjectId: "aaa", priority: "high" as const },
      { text: "Assessment of Corporate Entities theory", hours: 2, subjectId: "dt", priority: "high" as const },
      { text: "GST Exemptions & Place of Supply", hours: 2, subjectId: "idt", priority: "medium" as const }
    ]
  },
  {
    name: "Revision & Mock Day",
    icon: "📝",
    hours: 6,
    tasks: [
      { text: "FR: Quick Ind AS formulas and formulas", hours: 1.5, subjectId: "fr", priority: "medium" as const },
      { text: "Mock Test Paper revision under timer", hours: 3, subjectId: "aaa", priority: "high" as const },
      { text: "Self-Paced Module MCQ practices", hours: 1.5, subjectId: "spom", priority: "low" as const }
    ]
  },
  {
    name: "Light Strategy Sprint",
    icon: "🌱",
    hours: 4,
    tasks: [
      { text: "Derivatives & Hedge Accounting basics", hours: 2, subjectId: "afm", priority: "medium" as const },
      { text: "GST Input Tax Credit eligibility rules", hours: 2, subjectId: "idt", priority: "high" as const }
    ]
  }
];

export function DailyTodoList({
  currentUser,
  efficiencyMap,
  onUpdateEfficiency,
  todayStr
}: DailyTodoListProps) {
  const { darkMode } = useContext(ThemeContext);
  const today = todayStr();

  // Primary state for today's list
  const [targetHours, setTargetHours] = useState<number>(8);
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  // Form states
  const [newTopic, setNewTopic] = useState("");
  const [newSubject, setNewSubject] = useState(SUBJECT_DEFS[0]?.id || "");
  const [newHours, setNewHours] = useState<string>("2");
  const [newPriority, setNewPriority] = useState<"high" | "medium" | "low">("medium");

  const handleLoadTemplate = (tpl: typeof STUDY_TEMPLATES[0]) => {
    const nextTasks: TaskItem[] = tpl.tasks.map((t, idx) => ({
      id: `task_tpl_${idx}_${Date.now()}`,
      text: t.text,
      hours: t.hours,
      priority: t.priority,
      subjectId: t.subjectId,
      done: false,
      createdAt: Date.now() + idx
    }));
    
    setTargetHours(tpl.hours);
    setTasks(nextTasks);
    saveAndCalc(tpl.hours, nextTasks);
  };

  // Load daily todo list from localStorage
  useEffect(() => {
    if (!currentUser) return;
    const key = `ca_todo:${currentUser.uid}:${today}`;
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored) as DayTodo;
        setTargetHours(parsed.targetHours || 8);
        setTasks(parsed.tasks || []);
      } else {
        // Safe fallback
        setTargetHours(8);
        setTasks([]);
      }
    } catch {
      setTargetHours(8);
      setTasks([]);
    }
  }, [currentUser, today]);

  // Save the todo list and trigger efficiency score updates
  const saveAndCalc = (updatedTarget: number, updatedTasks: TaskItem[]) => {
    if (!currentUser) return;
    
    // Save to daily todo storage
    const key = `ca_todo:${currentUser.uid}:${today}`;
    const data: DayTodo = {
      targetHours: updatedTarget,
      tasks: updatedTasks
    };
    localStorage.setItem(key, JSON.stringify(data));

    // Calculate Efficiency Score for today
    const completedHours = updatedTasks
      .filter(t => t.done)
      .reduce((sum, t) => sum + (Number(t.hours) || 0), 0);
    
    let score = 0;
    if (updatedTarget > 0) {
      score = Math.round((completedHours / updatedTarget) * 100);
    } else if (updatedTasks.length > 0) {
      // Fallback: ratio of done hours / total task hours
      const totalHours = updatedTasks.reduce((sum, t) => sum + (Number(t.hours) || 0), 0);
      if (totalHours > 0) {
        score = Math.round((completedHours / totalHours) * 100);
      }
    }

    // Trigger parent callback to save in efficiencyMap and update heatmap
    onUpdateEfficiency(today, score);
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;

    const newTask: TaskItem = {
      id: `task_${Date.now()}`,
      text: newTopic.trim(),
      hours: Number(newHours) || 1,
      priority: newPriority,
      subjectId: newSubject,
      done: false,
      createdAt: Date.now()
    };

    const nextTasks = [...tasks, newTask];
    setTasks(nextTasks);
    setNewTopic("");
    // Keep priority and subject as is for faster sequential entry

    saveAndCalc(targetHours, nextTasks);
  };

  const handleToggleDone = (taskId: string) => {
    const nextTasks = tasks.map(t => {
      if (t.id === taskId) {
        return { ...t, done: !t.done };
      }
      return t;
    });
    setTasks(nextTasks);
    saveAndCalc(targetHours, nextTasks);
  };

  const handleDeleteTask = (taskId: string) => {
    const nextTasks = tasks.filter(t => t.id !== taskId);
    setTasks(nextTasks);
    saveAndCalc(targetHours, nextTasks);
  };

  const handleUpdateTarget = (val: number) => {
    const updatedVal = Math.max(0.5, Math.min(24, val));
    setTargetHours(updatedVal);
    saveAndCalc(updatedVal, tasks);
  };

  // Stats
  const completedHrs = tasks.filter(t => t.done).reduce((acc, t) => acc + t.hours, 0);
  const totalHrsAdded = tasks.reduce((acc, t) => acc + t.hours, 0);
  const efficiencyScore = targetHours > 0 ? Math.round((completedHrs / targetHours) * 100) : 0;

  // Feedback note based on current daily target progress
  const getMotivationalFeedback = () => {
    if (tasks.length === 0) return "Add your target chapters and tasks for today. Power through! 🚀";
    if (completedHrs === 0) return `0 of ${targetHours} target hours hit. Check off a task to begin! ⚡`;
    if (efficiencyScore < 50) return `Study hours stacking up! ${completedHrs}/${targetHours} hrs completed (${efficiencyScore}%). Keep pushing! 💪`;
    if (efficiencyScore < 100) return `Excellent stride! You've achieved ${efficiencyScore}% of today's plan. Almost there! 🔥`;
    return `Incredible work! ${efficiencyScore}% efficiency score achieved. Daily goal fully accomplished! 🏆`;
  };

  return (
    <div className={`p-5 rounded-2xl border transition-all ${
      darkMode 
        ? "bg-slate-900 border-slate-800 text-slate-100 shadow-xl" 
        : "bg-white border-slate-200 text-slate-900 shadow-md"
    }`}>
      {/* Header and Efficiency Score banner row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-150 dark:border-slate-800">
        <div>
          <h3 className="text-base font-black tracking-tight flex items-center gap-2">
            <span className="p-1 px-1.5 rounded-lg bg-indigo-500/10 text-indigo-500 text-sm">📅</span>
            My Daily Study To-Do
          </h3>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
            Set targets, log topics, and build real-time heatmap efficiency score.
          </p>
        </div>

        <div className="flex items-center gap-3 border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/20 p-2.5 rounded-xl shadow-xs">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle 
                cx="24" 
                cy="24" 
                r="20" 
                className="stroke-slate-200 dark:stroke-slate-800 fill-none" 
                strokeWidth="3.5" 
              />
              <circle 
                cx="24" 
                cy="24" 
                r="20" 
                className={`fill-none transition-all duration-300 ${
                  efficiencyScore >= 100 ? "stroke-emerald-500" : "stroke-indigo-500"
                }`}
                strokeWidth="3.5"
                style={{
                  strokeDasharray: 2 * Math.PI * 20,
                  strokeDashoffset: 2 * Math.PI * 20 * (1 - Math.min(100, efficiencyScore) / 100)
                }}
              />
            </svg>
            <span className="absolute text-[10px] font-black text-slate-700 dark:text-slate-300">
              {efficiencyScore}%
            </span>
          </div>
          <div>
            <span 
              className="text-[10px] block font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400"
            >
              Efficiency Score
            </span>
            <span 
              className="text-xs font-black block text-emerald-900 dark:text-emerald-350"
            >
              {completedHrs} / {targetHours} Hours
            </span>
          </div>
        </div>
      </div>

      {/* Dynamic Target Hour Setter & Motivational Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4 pb-4 border-b border-slate-150 dark:border-slate-800">
        <div>
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1.5">
            🎯 Today's Target Study Hours
          </label>
          <div className="flex items-center gap-2">
            <input 
              type="number" 
              min="0.5" 
              max="24" 
              step="0.5"
              value={targetHours}
              onChange={(e) => handleUpdateTarget(parseFloat(e.target.value) || 8)}
              className="w-20 px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-center focus:border-indigo-500 outline-none"
            />
            <span className="text-xs text-slate-400 font-bold">hours target</span>
          </div>
        </div>

        <div className="flex flex-col justify-end">
          <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest flex items-center gap-1 mb-1">
            <Sparkles size={11} className="text-indigo-500" /> Motivational Progress
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-300 leading-snug font-medium italic">
            "{getMotivationalFeedback()}"
          </p>
        </div>
      </div>

      {/* 📋 PRE-BUILT STUDY PLAN TEMPLATES */}
      <div className="mb-4 bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-2xl border border-slate-150 dark:border-slate-800/80">
        <span className="text-[10px] font-extrabold tracking-widest text-[#6366f1] dark:text-indigo-400 uppercase block mb-2">
          ⚡ Apply Preset Study Schedule Template
        </span>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {STUDY_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => handleLoadTemplate(tpl)}
              className="text-left text-[11px] font-bold p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 hover:border-indigo-300 dark:hover:border-indigo-900 transition-all text-slate-800 dark:text-slate-200 cursor-pointer shadow-xs group"
            >
              <div className="flex items-center gap-1.5 mb-1 text-sm">
                <span>{tpl.icon}</span>
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  {tpl.hours} Hrs
                </span>
              </div>
              <div className="line-clamp-1">{tpl.name}</div>
              <div className="text-[9px] font-normal text-slate-450 dark:text-slate-500 mt-0.5 group-hover:text-indigo-500">
                {tpl.tasks.length} core task{tpl.tasks.length > 1 && "s"}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Task input adding form */}
      <form 
        onSubmit={handleAddTodo} 
        className="space-y-3 p-4 rounded-2xl border border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 mb-5 shadow-xs"
      >
        <h4 
          className="text-xs font-extrabold uppercase tracking-wider pb-1 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
        >
          Add Daily study topic
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Topic Name */}
          <div className="md:col-span-5">
            <input 
              type="text"
              placeholder="Topic or specific section..."
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:border-indigo-500 dark:focus:border-indigo-500 outline-none shadow-xs"
              required
            />
          </div>

          {/* Subject Linker */}
          <div className="md:col-span-3">
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 shadow-sm outline-none cursor-pointer"
            >
              {SUBJECT_DEFS.map(s => (
                <option key={s.id} value={s.id} className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900">
                  {s.short} - {s.name.slice(0, 24)}...
                </option>
              ))}
            </select>
          </div>

          {/* Allocation Hours */}
          <div className="md:col-span-2">
            <div className="relative flex items-center">
              <input
                type="number"
                min="0.1"
                max="24"
                step="0.1"
                placeholder="Hours"
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                className="w-full text-xs py-2 pl-3 pr-8 rounded-xl border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 shadow-sm outline-none font-bold"
                title="Type allocation hours for this subject"
                required
              />
              <span className="absolute right-3 text-[10px] text-slate-400 font-bold uppercase pointer-events-none">
                hrs
              </span>
            </div>
          </div>

          {/* Form Action button */}
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1 border-none transition-all active:scale-95 cursor-pointer shadow-sm shadow-indigo-500/10"
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
      </form>

      {/* Task List items render */}
      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
        {tasks.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <BookOpen className="text-slate-300 dark:text-slate-700 mx-auto mb-2" size={28} />
            <p className="text-xs text-slate-400 font-medium">No target tasks added for today.</p>
            <p className="text-[10px] text-slate-400/80">Draft your topics above to track daily coverage efficiency!</p>
          </div>
        ) : (
          tasks.map((task) => {
            const subj = SUBJECT_DEFS.find(s => s.id === task.subjectId) || {
              name: "General",
              color: "#3b82f6",
              short: "GEN"
            };
            return (
              <div 
                key={task.id} 
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  task.done 
                    ? "bg-slate-50/50 dark:bg-slate-850/40 border-slate-150 dark:border-slate-850/60 opacity-70" 
                    : "bg-slate-50 dark:bg-slate-850/80 border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {/* Task Toggle Done Checkbox */}
                  <button
                    type="button"
                    onClick={() => handleToggleDone(task.id)}
                    className="text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors border-none bg-transparent cursor-pointer"
                  >
                    {task.done ? (
                      <CheckCircle2 size={18} className="text-indigo-500 dark:text-indigo-400" />
                    ) : (
                      <Circle size={18} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </button>

                  <div className="min-w-0 pr-1">
                    <span className={`text-xs font-bold block truncate ${
                      task.done ? "line-through text-slate-400 dark:text-slate-500" : ""
                    }`}>
                      {task.text}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      {/* Linked Subject badge */}
                      <span 
                        className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded tracking-wider flex-shrink-0"
                        style={{
                          backgroundColor: `${subj.color}20`,
                          color: subj.color,
                          border: `1px solid ${subj.color}35`
                        }}
                        title={subj.name}
                      >
                        {subj.short}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 flex items-center gap-0.5">
                        <Clock size={10} /> {task.hours} hr{task.hours > 1 && "s"}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteTask(task.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 border-none bg-transparent transition-colors cursor-pointer"
                  title="Delete task"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Summary indicator */}
      {tasks.length > 0 && (
        <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-150 dark:border-slate-800 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
          <span>{tasks.filter(t => t.done).length} of {tasks.length} topics accomplished</span>
          <span>Added weight: {totalHrsAdded} hrs</span>
        </div>
      )}
    </div>
  );
}
