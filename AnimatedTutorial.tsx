import React, { useContext, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Sparkles, 
  BookOpen, 
  Calendar, 
  BarChart3, 
  LifeBuoy, 
  Clock, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  User, 
  Flame,
  Check,
  ShieldCheck
} from "lucide-react";
import { ThemeContext } from "../App";

interface AnimatedTutorialProps {
  currentUser: { uid: string; name: string; username: string; email?: string } | null;
  onClose: () => void;
}

export function AnimatedTutorial({ currentUser, onClose }: AnimatedTutorialProps) {
  const { darkMode } = useContext(ThemeContext);
  const [currentStep, setCurrentStep] = useState(0);

  // Define the tutorial content steps
  const steps = [
    {
      title: "Welcome to Fintap Edu! 🎓",
      subtitle: "Your Ultimate CA Final Study companion is ready.",
      description: "We are thrilled to accompany you on your path to mastering the CA Final syllabus. This tracker helps you systematically structure, monitor, and master all subjects with confidence.",
      icon: <Sparkles className="w-12 h-12 text-indigo-505" />,
      detail: "Ready to cross the finish line? Let's take a quick 1-minute tour of the smart tools built designed specifically for your premium success.",
      color: "from-indigo-500/20 via-sky-500/10 to-teal-500/5",
      badge: "Step 1 of 5 • Introduction"
    },
    {
      title: "📚 Complete Subject Mappings",
      subtitle: "Dynamic checklists with status trackers and notes integration.",
      description: "Navigate all 8 core subjects down to chapters and subdivisions. Check off completed topics, tag revision counts (R1, R2, R3 indicator tags), and log notes alongside formulas or standards.",
      icon: <BookOpen className="w-12 h-12 text-emerald-505" />,
      detail: "Double tap checklists to quickly cycle statuses: Not Started ➔ In Progress ➔ Mastered. Your syllabus analytics will auto-compile in real time.",
      color: "from-emerald-500/20 via-teal-500/10 to-blue-500/5",
      badge: "Step 2 of 5 • Syllabus Checklists"
    },
    {
      title: "⏳ Multi-Phase Spaced repetition planner",
      subtitle: "Scientifically optimized 1-7-30 days review timelines.",
      description: "Turn simple checklists into a dynamic power study plan. Our planner generates custom study schedules using the Ebbinghaus Forgetting Curve to reinforce memory blocks.",
      icon: <Calendar className="w-12 h-12 text-amber-505" />,
      detail: "Access active milestone dates inside the 'Study Plan' tab. It guides your target revisions so you never forget Ind AS or auditing standards.",
      color: "from-amber-500/20 via-orange-500/10 to-red-500/5",
      badge: "Step 3 of 5 • Memory Repetition"
    },
    {
      title: "📊 Syllabus Analytics & Velocity Tracker",
      subtitle: "Forecast projected syllabus completion dates automatically.",
      description: "Observe completion trends across Group 1 and Group 1 subjects. Watch progress wheels fill up and view custom charts displaying daily logged study hours.",
      icon: <BarChart3 className="w-12 h-12 text-blue-505" />,
      detail: "The algorithms forecast when you're likely to finish the syllabus based on active velocity. Boost daily hours to pull dates closer!",
      color: "from-blue-500/20 via-indigo-500/10 to-purple-500/5",
      badge: "Step 4 of 5 • Insights & Analytics"
    },
    {
      title: "🎟️ 24-Hour Administrative Support Service",
      subtitle: "Verified Student Help Desk directly at your disposal.",
      description: "Encountering technical blocks, missing indicators, or payment queries? Enter your question under the Help Desk tab. Submissions are dispatched immediately to our caretakers.",
      icon: <LifeBuoy className="w-12 h-12 text-rose-505" />,
      detail: "Guaranteed solutions and replies directly from care@fintapedu.com advisors will render live inside your historic inquiries panel within 24 hours.",
      color: "from-rose-500/20 via-pink-500/10 to-purple-500/5",
      badge: "Step 5 of 5 • Dedicated Care Desk"
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleComplete = () => {
    onClose();
  };

  const current = steps[currentStep];

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-stone-900/80 dark:bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        
        {/* Animated Background Blob */}
        <div className={`absolute top-0 inset-x-0 h-48 bg-gradient-to-b ${current.color} blur-xl opacity-80 dark:opacity-60 transition-all duration-700 -z-10`} />

        {/* Top Header Controls */}
        <div className="flex items-center justify-between px-6 pt-5">
          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 dark:bg-indigo-500/20 px-3 py-1 rounded-full">
            {current.badge}
          </span>
          <button 
            onClick={handleComplete}
            aria-label="Skip Tutorial"
            className="p-1 px-3 rounded-full hover:bg-stone-100 dark:hover:bg-zinc-850 text-stone-400 hover:text-stone-700 dark:hover:text-stone-250 text-[10px] font-black uppercase cursor-pointer transition-all border-none"
          >
            Skip ✕
          </button>
        </div>

        {/* Steps Carousel using Framer Motion */}
        <div className="px-6 py-6 min-h-[310px] flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ x: 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -60, opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
              className="space-y-4"
            >
              <div className="flex justify-center py-2">
                <div className="p-4 rounded-3xl bg-white dark:bg-zinc-900 shadow-md ring-4 ring-indigo-500/5 flex items-center justify-center border border-stone-100 dark:border-zinc-850">
                  {current.icon}
                </div>
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-black text-stone-900 dark:text-white tracking-tight">
                  {current.title}
                </h3>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 px-2 leading-relaxed">
                  {current.subtitle}
                </p>
                <p className="text-xs text-stone-550 dark:text-zinc-400 leading-relaxed pt-2 px-1 font-medium">
                  {current.description}
                </p>
              </div>

              {/* Specific Tip Detail box */}
              <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-zinc-900/40 border border-stone-100 dark:border-zinc-900 text-[11px] text-stone-500 dark:text-zinc-500 flex items-start gap-2">
                <Sparkles size={14} className="mt-0.5 text-indigo-500 shrink-0" />
                <span className="leading-normal font-medium italic">
                  <strong>Insider Hint</strong>: {current.detail}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dynamic Nav Controls & Dots Progress Indicator */}
        <div className="px-6 py-5 bg-stone-50/50 dark:bg-zinc-950/40 border-t border-stone-150 dark:border-zinc-900 flex items-center justify-between gap-4">
          
          {/* Stepper Dots */}
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentStep(i)}
                aria-label={`Go to step ${i + 1}`}
                className={`h-2 rounded-full border-none transition-all duration-300 cursor-pointer ${
                  i === currentStep 
                    ? "w-6 bg-indigo-600 dark:bg-indigo-550" 
                    : i < currentStep 
                      ? "w-2 bg-indigo-300 dark:bg-indigo-800" 
                      : "w-2 bg-stone-200 dark:bg-zinc-800"
                }`}
              />
            ))}
          </div>

          {/* Stepper Buttons */}
          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                onClick={handleBack}
                className="px-4 py-2 hover:bg-stone-150 dark:hover:bg-zinc-850 text-[11px] font-black uppercase text-stone-605 dark:text-zinc-450 border-none cursor-pointer rounded-xl flex items-center gap-1 transition-all"
              >
                <ArrowLeft size={12} strokeWidth={2.5} /> Back
              </button>
            )}

            <button
              onClick={handleNext}
              className={`px-5 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all border-none ${
                currentStep === steps.length - 1
                  ? "bg-emerald-600 dark:bg-emerald-750 hover:bg-emerald-700 text-white shadow-md"
                  : "bg-indigo-650 hover:bg-indigo-700 text-white shadow-md"
              }`}
            >
              {currentStep === steps.length - 1 ? (
                <>
                  Let's Begin <Check size={12} strokeWidth={3} />
                </>
              ) : (
                <>
                  Next <ArrowRight size={12} strokeWidth={2.5} />
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
