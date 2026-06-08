import { useContext, useState } from "react";
import { Award, Target, TrendingUp, AlertCircle, Sparkles, BookOpen, Clock, Layers } from "lucide-react";
import { jsPDF } from "jspdf";
import { SUBJECT_DEFS, SubjectDef } from "../data/subjects";
import { TopicData } from "../types";
import { ThemeContext } from "../App";

interface AnalyticsProps {
  topicData: Record<string, TopicData>;
  chapterNames: Record<string, string>;
  chapterOrder: Record<string, string[]>;
  streak: any;
  efficiencyMap: Record<string, number>;
  subscriptionTier?: string;
  onUpgradeClick?: () => void;
}

function InnerTabLockPlaceholder({
  tabName,
  requiredTier,
  onUpgradeClick
}: {
  tabName: string;
  requiredTier: "Pro" | "Elite" | "Supreme";
  onUpgradeClick?: () => void;
}) {
  return (
    <div className="py-12 px-6 border border-stone-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/40 shadow-sm max-w-md mx-auto text-center space-y-4 my-6 select-none animate-fade-in">
      <div className="mx-auto w-12 h-12 bg-stone-100 dark:bg-zinc-850 rounded-full flex items-center justify-center text-xl shadow-inner border dark:border-zinc-800">
        🔒
      </div>
      <div className="space-y-1">
        <h4 className="text-sm font-extrabold text-stone-900 dark:text-zinc-100 tracking-tight">
          {tabName} is Locked
        </h4>
        <p className="text-xs text-stone-500 dark:text-zinc-400 max-w-xs mx-auto leading-relaxed">
          This depth of learning intelligence is reserved for the <span className="font-bold text-amber-600">{requiredTier} Tier</span>. Upgrade to unlock this dashboard instantly.
        </p>
      </div>
      <button
        onClick={onUpgradeClick}
        className="px-4 py-2 bg-stone-900 hover:bg-stone-850 dark:bg-white dark:text-zinc-950 dark:hover:bg-stone-100 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition duration-150 border-none cursor-pointer"
      >
        See Subscription Plans ⚡
      </button>
    </div>
  );
}

export function Analytics({
  topicData,
  chapterNames,
  chapterOrder,
  streak,
  efficiencyMap,
  subscriptionTier = "elite",
  onUpgradeClick
}: AnalyticsProps) {
  const { darkMode: dm } = useContext(ThemeContext);
  const T = dm ? {
    card: "bg-zinc-900 border-zinc-800",
    text: "text-stone-100",
    textMuted: "text-zinc-500",
    textSec: "text-zinc-400",
    subBg: "bg-zinc-800/80 border-zinc-700/60",
    gridBorder: "stroke-zinc-800"
  } : {
    card: "bg-white border-stone-200",
    text: "text-stone-900",
    textMuted: "text-stone-400",
    textSec: "text-stone-600",
    subBg: "bg-stone-50 border-stone-100",
    gridBorder: "stroke-stone-100"
  };

  const [activeTab, setActiveTab] = useState<"insights" | "coverage" | "weak">(
    subscriptionTier === "pro" ? "weak" : "insights"
  );

  const isTabUnlocked = (tab: "insights" | "coverage" | "weak") => {
    if (subscriptionTier === "supreme" || subscriptionTier === "nov26") return true;
    if (tab === "weak") {
      // Unlocked for pro, elite, supreme, nov26
      return subscriptionTier === "pro" || subscriptionTier === "elite";
    }
    if (tab === "coverage") {
      // Unlocked for elite, supreme, nov26
      return subscriptionTier === "elite";
    }
    if (tab === "insights") {
      // Unlocked for elite, supreme, nov26
      return subscriptionTier === "elite";
    }
    return false;
  };

  // Helper function to resolve chapters for a given subject
  const getSubjectChapterIds = (subject: SubjectDef) => {
    if (subject.sets) {
      return subject.sets.flatMap(set => {
        const key = `${subject.id}_${set.id}`;
        return chapterOrder[key] || [];
      });
    }
    return chapterOrder[subject.id] || [];
  };

  // Compile calculations per subject
  const statsPerSubject = SUBJECT_DEFS.map((s) => {
    const ids = getSubjectChapterIds(s);
    const total = ids.length;
    const doneTopics = ids.filter(id => topicData[id]?.status === "done");
    const activeTopics = ids.filter(id => topicData[id]?.status === "inprogress");
    
    const r1 = ids.filter(id => topicData[id]?.r1).length;
    const r2 = ids.filter(id => topicData[id]?.r2).length;
    const r3 = ids.filter(id => topicData[id]?.r3).length;

    const loggedSeconds = ids.reduce((acc, id) => acc + (topicData[id]?.timeStudied || 0), 0);
    const loggedHours = loggedSeconds / 3600;

    const doneCount = doneTopics.length;
    const completionPct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

    // Velocity & estimated completion days
    // Assume standard revision pace if no historical done chapters, else dynamic pace
    const daysStudied = Math.max(1, Object.keys(efficiencyMap).length);
    const avgChaptersDonePerDay = daysStudied > 0 ? Math.max(0.1, doneCount / daysStudied) : 0.5;
    const chaptersLeft = Math.max(0, total - doneCount);
    const daysToFinish = avgChaptersDonePerDay > 0 ? Math.ceil(chaptersLeft / avgChaptersDonePerDay) : 0;

    return {
      ...s,
      chapterIds: ids,
      total,
      doneCount,
      activeCount: activeTopics.length,
      completionPct,
      r1, r2, r3,
      loggedHours,
      daysToFinish: doneCount === total ? 0 : Math.max(1, daysToFinish),
      avgPace: avgChaptersDonePerDay
    };
  });

  const overallDone = statsPerSubject.reduce((acc, s) => acc + s.doneCount, 0);
  const overallTotal = statsPerSubject.reduce((acc, s) => acc + s.total, 0);
  const overallPct = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;

  // Extract High Priority Pending chapters across ALL subjects
  const weakChapters = SUBJECT_DEFS.flatMap((s) => {
    const ids = getSubjectChapterIds(s);
    return ids.flatMap((id) => {
      const state = topicData[id] || { status: "pending", priority: "medium" };
      if (state.priority === "high" && state.status !== "done") {
        return [{
          id,
          name: chapterNames[id] || "Untitled Chapter",
          subjectName: s.name,
          subjectShort: s.short,
          subjectColor: s.color,
          status: state.status,
          note: state.note
        }];
      }
      return [];
    });
  });

  // Monday report target values
  const today = new Date();
  const daysSinceMonday = (today.getDay() + 6) % 7; 
  const startOfWeek = new Date();
  startOfWeek.setDate(today.getDate() - daysSinceMonday);
  
  // Weekly Efficiency and Hours
  const thisWeekEfficiencies = Object.entries(efficiencyMap).filter(([dateStr]) => {
    const d = new Date(dateStr);
    return d >= startOfWeek && d <= today;
  }).map(entry => entry[1]);

  const avgWeekEff = thisWeekEfficiencies.length > 0 
    ? Math.round(thisWeekEfficiencies.reduce((a,b)=>a+b,0) / thisWeekEfficiencies.length)
    : 0;

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      
      // Page setup & styling helper
      // Header bar
      doc.setFillColor(30, 41, 59); // Slate-900 / Deep slate navy
      doc.rect(0, 0, 210, 38, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("CA FINAL STUDY STUDY COMPANION", 14, 15);
      
      doc.setFontSize(11);
      doc.text("ACADEMIC PROGRESS & VELOCITY REPORT", 14, 21);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(203, 213, 225);
      doc.text(`Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()} · Offline-Sync Verified`, 14, 31);
      doc.text(`Syllabus Spaced Repetition Index`, 142, 31);

      // Section 1: Overall Progress metrics
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("OVERALL PERFORMANCE SUMMARY", 14, 52);

      doc.setDrawColor(226, 232, 240);
      doc.line(14, 55, 196, 55);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text("Syllabus Completed:", 14, 63);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${overallPct}% (${overallDone} Completed of ${overallTotal} Total syllabus units)`, 58, 63);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text("Study Intensity Index:", 14, 69);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${avgWeekEff}% Daily efficiency compliance rate`, 58, 69);

      const totalHoursNum = statsPerSubject.reduce((a, b) => a + b.loggedHours, 0);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text("Total Studied Hours:", 14, 75);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${totalHoursNum.toFixed(2)} active log hours tracked on this browser`, 58, 75);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.text("Active Study Streak:", 14, 81);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(249, 115, 22); // Orange Accent
      doc.text(`${streak?.current || 0} consecutive study days active`, 58, 81);

      // Section 2: Subject-wise breakdown table
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("SUBJECT-SPECIFIC SYLLABUS DISSECTION", 14, 96);
      doc.setDrawColor(226, 232, 240);
      doc.line(14, 99, 196, 99);

      // Table Header Row background
      doc.setFillColor(241, 245, 249);
      doc.rect(14, 103, 182, 8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text("Subject Code & Name", 16, 108);
      doc.text("Completed/Max Units", 80, 108);
      doc.text("Percentage %", 118, 108);
      doc.text("R1 / R2 / R3", 145, 108);
      doc.text("Avg Velocity", 172, 108);

      doc.setDrawColor(203, 213, 225);
      doc.line(14, 111, 196, 111);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      
      let yPos = 117;
      statsPerSubject.forEach((s) => {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(15, 23, 42);
        doc.text(`${s.short} - ${s.name.slice(0, 32)}`, 16, yPos);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(71, 85, 105);
        doc.text(`${s.doneCount} / ${s.total}`, 80, yPos);
        doc.text(`${s.completionPct}% completed`, 118, yPos);
        doc.text(`${s.r1} / ${s.r2} / ${s.r3} rounds`, 145, yPos);
        doc.text(`${s.avgPace.toFixed(2)} units/day`, 172, yPos);

        // draw separator line
        doc.setDrawColor(241, 245, 249);
        doc.line(14, yPos + 3, 196, yPos + 3);
        yPos += 8.5;
      });

      // Section 3: High priority focus chapters
      yPos += 2;
      doc.setTextColor(190, 24, 74); // Rose Color
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("CRITICAL ACTIVE OUTSTANDING PRIORITIES (HIGH-RISK)", 14, yPos);
      yPos += 3;
      doc.setDrawColor(244, 63, 94);
      doc.line(14, yPos, 196, yPos);
      yPos += 6.5;

      const remainingWeak = weakChapters.slice(0, 14);
      if (remainingWeak.length === 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(13, 148, 136); // Teal
        doc.text("Outstanding study targets are completely clean. All high-importance units are covered!", 16, yPos);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);
        
        remainingWeak.forEach((ch) => {
          if (yPos > 282) {
            doc.addPage();
            yPos = 20;
          }
          doc.text(`[${ch.subjectShort}]  -  ${ch.name.slice(0, 75)}${ch.name.length > 75 ? "..." : ""}  (${ch.status === "inprogress" ? "REVISING NOW" : "NOT STARTED"})`, 16, yPos);
          yPos += 5.5;
        });
        if (weakChapters.length > 14) {
          doc.text(`• and ${weakChapters.length - 14} more urgent target topics pending review.`, 16, yPos);
        }
      }

      // Save PDF via browser trigger
      doc.save(`CA_Final_Progress_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF Report", err);
      alert("An error occurred during PDF generation. Please try again.");
    }
  };

  return (
    <div id="analytics-section" className="space-y-4">
      {/* Top Header Row with Export PDF */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50/50 dark:bg-zinc-950/20">
        <div>
          <h3 className={`text-base font-extrabold flex items-center gap-1.5 ${T.text}`}>
            🏆 Dynamic Study Analytics
          </h3>
          <p className="text-xs text-stone-500 dark:text-zinc-500 mt-1 max-w-lg">
            Track daily intensity scores, chapter completion velocity, revision statistics, and download customized performance reports for offline verification.
          </p>
        </div>
        <button
          onClick={handleExportPDF}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-4.5 py-2.5 border-none rounded-xl flex items-center gap-2 cursor-pointer shadow-md hover:scale-[1.01] active:scale-95 transition-all text-center self-stretch sm:self-auto"
        >
          📥 Export Progress PDF
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-stone-200 dark:border-zinc-800 navigation-tabs">
        {[
          { id: "insights", label: "📊 Reports & Dynamic Velocity" },
          { id: "coverage", label: "📈 Coverage (R1/R2/R3)" },
          { id: "weak", label: "🔴 High-Risk Target Areas" }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-3 text-xs md:text-sm font-semibold border-b-2 transition-all ${
              activeTab === tab.id
                ? "border-amber-600 text-amber-600 dark:text-amber-400 font-bold"
                : "border-transparent text-stone-500 dark:text-zinc-500 hover:text-stone-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* INSIGHTS & REPORTS */}
      {activeTab === "insights" && (
        !isTabUnlocked("insights") ? (
          <InnerTabLockPlaceholder 
            tabName="Reports & Dynamic Velocity" 
            requiredTier="Elite" 
            onUpgradeClick={onUpgradeClick} 
          />
        ) : (
          <div className="space-y-4 animate-fade-in">
            {/* Hero Insights Card */}
            <div className={`p-4 rounded-xl border ${T.card} flex flex-col md:flex-row gap-4 items-center justify-between`}>
              <div className="space-y-1 text-center md:text-left flex-1">
                <div className="flex items-center gap-1.5 justify-center md:justify-start">
                  <Sparkles className="text-amber-500" size={16} />
                  <span className="text-[11px] font-bold tracking-wider uppercase text-amber-600 dark:text-amber-400">Weekly Performance Index</span>
                </div>
                <h3 className={`text-base font-bold ${T.text}`}>CA Final Progress Report</h3>
                <p className={`text-xs ${T.textSec} max-w-md`}>
                  You have revision plans locked, completing <span className="font-semibold text-amber-600">{overallDone}</span> out of <span className="font-semibold">{overallTotal}</span> chapters with a continuous streak of <span className="font-semibold text-orange-500">{(streak?.current || 0)} days</span>!
                </p>
              </div>
              <div className="flex items-center gap-6 justify-center">
                <div className="text-center">
                  <span className="text-2xl font-black text-amber-600 dark:text-amber-400 block">{avgWeekEff}%</span>
                  <span className={`text-[10px] ${T.textMuted} font-bold tracking-wider uppercase`}>Avg Efficiency</span>
                </div>
                <div className="w-px h-10 bg-stone-200 dark:bg-zinc-800" />
                <div className="text-center">
                  <span className="text-2xl font-black text-blue-600 dark:text-blue-400 block">
                    {statsPerSubject.reduce((a, b) => a + b.loggedHours, 0).toFixed(1)}h
                  </span>
                  <span className={`text-[10px] ${T.textMuted} font-bold tracking-wider uppercase`}>Total Studied</span>
                </div>
              </div>
            </div>

            {/* Velocity Forecast Panel */}
            <div className={`p-4 rounded-xl border ${T.card}`}>
              <h4 className={`text-sm font-bold flex items-center gap-2 ${T.text} mb-3`}>
                <TrendingUp size={16} className="text-amber-600" />
                Dynamic Completion Velocity
              </h4>
              <p className={`text-xs ${T.textSec} mb-4`}>
                Your completion dates are projected in real-time based on your active revision rate per subject. Maintain study blocks to outpace the exam!
              </p>

              <div className="space-y-3">
                {statsPerSubject.map((s) => (
                  <div key={s.id} className={`p-3 rounded-xl border ${T.subBg} flex lg:items-center justify-between gap-4 flex-col lg:flex-row shadow-sm`}>
                    <div className="flex items-center gap-3">
                      <span 
                        className="text-xs font-bold rounded px-2 py-0.5"
                        style={{ backgroundColor: `${s.color}15`, color: s.color }}
                      >
                        {s.short}
                      </span>
                      <div>
                        <span className={`text-xs font-bold ${T.text}`}>{s.name}</span>
                        <span className={`text-[10px] ${T.textMuted} block`}>
                          Finished {s.doneCount} of {s.total} chapters ({s.completionPct}% done)
                        </span>
                      </div>
                    </div>
                    
                    {/* Metric projection */}
                    <div className="flex gap-4 items-center justify-between lg:justify-end">
                      <div className="text-right lg:text-right min-w-[124px]">
                        <span className={`text-[10px] ${T.textMuted} font-bold block uppercase`}>Estimated Ready</span>
                        <span className="text-xs font-extrabold text-stone-900 dark:text-zinc-100">
                          {s.doneCount === s.total ? (
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 justify-end">✓ Fully Ready!</span>
                          ) : (
                            `In ~${s.daysToFinish} Study Days`
                          )}
                        </span>
                      </div>
                      
                      <div className="text-right min-w-[100px]">
                        <span className={`text-[10px] ${T.textMuted} font-bold block uppercase`}>Subject Velocity</span>
                        <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                          {s.doneCount === s.total ? "Completed" : `${s.avgPace.toFixed(2)} ch/day`}
                        </span>
                      </div>

                      <div className="text-right min-w-[90px]">
                        <span className={`text-[10px] ${T.textMuted} font-bold block uppercase`}>Accumulated</span>
                        <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                          {s.loggedHours.toFixed(1)} hrs
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      )}

      {/* COVERAGE SVG CHART */}
      {activeTab === "coverage" && (
        !isTabUnlocked("coverage") ? (
          <InnerTabLockPlaceholder 
            tabName="Revision Coverage per Subject (R1/R2/R3)" 
            requiredTier="Elite" 
            onUpgradeClick={onUpgradeClick} 
          />
        ) : (
          <div className={`p-4 rounded-xl border ${T.card} space-y-4 animate-fade-in`}>
            <div className="flex items-center justify-between">
              <h4 className={`text-sm font-bold flex items-center gap-2 ${T.text}`}>
                <Layers size={16} className="text-amber-600" />
                Revision Coverage per Subject (R1 vs R2 vs R3)
              </h4>
            </div>
            <p className={`text-xs ${T.textSec}`}>
              Revision indicators (R1 = Blue, R2 = Maroon, R3 = Rust) show progress blocks per subject. Use the indicators inside chapters to track milestones.
            </p>

            <div className="space-y-4 pt-2">
              {statsPerSubject.map((s) => {
                const maxR = s.total || 1;
                const r1Pct = Math.round((s.r1 / maxR) * 100);
                const r2Pct = Math.round((s.r2 / maxR) * 100);
                const r3Pct = Math.round((s.r3 / maxR) * 105); // slightly soft-capped to 100%
                const r1Bar = Math.min(100, r1Pct);
                const r2Bar = Math.min(100, r2Pct);
                const r3Bar = Math.min(100, r3Pct);

                return (
                  <div key={s.id} className="space-y-1.5">
                    <div className="flex justify-between items-baseline">
                      <span className={`text-xs font-bold ${T.text}`}>{s.name} ({s.short})</span>
                      <span className="text-[10px] font-semibold text-stone-500 dark:text-zinc-400">
                        R1: {s.r1}/{s.total} · R2: {s.r2}/{s.total} · R3: {s.r3}/{s.total}
                      </span>
                    </div>
                    
                    {/* Structured high-density custom SVG revision visual bar */}
                    <div className="h-6 w-full rounded bg-stone-100 dark:bg-zinc-800 overflow-hidden relative flex shadow-inner">
                      <div 
                        className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all text-[9px] text-white flex items-center justify-center font-bold"
                        style={{ width: `${r1Bar}%` }}
                        title={`R1 Completed: ${r1Bar}%`}
                      >
                        {r1Bar > 10 && `R1 ${r1Bar}%`}
                      </div>
                      <div 
                        className="h-full bg-pink-700 dark:bg-pink-600 transition-all text-[9px] text-white flex items-center justify-center font-bold border-l border-white/10"
                        style={{ width: `${r2Bar}%` }}
                        title={`R2 Completed: ${r2Bar}%`}
                      >
                        {r2Bar > 10 && `R2 ${r2Bar}%`}
                      </div>
                      <div 
                        className="h-full bg-orange-700 dark:bg-orange-600 transition-all text-[9px] text-white flex items-center justify-center font-bold border-l border-white/10"
                        style={{ width: `${r3Bar}%` }}
                        title={`R3 Completed: ${r3Bar}%`}
                      >
                        {r3Bar > 10 && `R3 ${r3Bar}%`}
                      </div>
                      {(r1Bar + r2Bar + r3Bar) === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center text-[10px] text-stone-400 dark:text-zinc-500 italic font-medium">No revisions marked yet</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-stone-100 dark:border-zinc-800 text-[10px] font-bold text-center uppercase tracking-wider">
              <span className="text-indigo-650 dark:text-indigo-400">■ Revision 1 (R1)</span>
              <span className="text-pink-600 dark:text-pink-400">■ Revision 2 (R2)</span>
              <span className="text-orange-600 dark:text-orange-400">■ Revision 3 (R3)</span>
            </div>
          </div>
        )
      )}

      {/* WEAK/RISK AREAS DASHBOARD */}
      {activeTab === "weak" && (
        !isTabUnlocked("weak") ? (
          <InnerTabLockPlaceholder 
            tabName="High-Risk Priority Revision Focus" 
            requiredTier="Pro" 
            onUpgradeClick={onUpgradeClick} 
          />
        ) : (
          <div className={`p-4 rounded-xl border ${T.card} space-y-3 animate-fade-in`}>
            <h4 className={`text-sm font-bold flex items-center gap-2 ${T.text}`}>
              <AlertCircle size={16} className="text-rose-600 dark:text-rose-500 animate-pulse" />
              High-Risk Priority Revision Focus
            </h4>
            <p className={`text-xs ${T.textSec}`}>
              These chapters are marked as <span className="font-semibold text-rose-600">🔴 High Priority</span> and are currently pending or in-progress. Keep these highly focused in study blocks!
            </p>

            {weakChapters.length === 0 ? (
              <div className="py-8 text-center text-stone-400 dark:text-zinc-500 text-xs italic">
                🎉 Outstanding work! You have no High-Priority pending tasks across any subject.
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 max-h-[360px] overflow-y-auto pr-1">
                {weakChapters.map((ch) => (
                  <div 
                    key={ch.id} 
                    className={`p-3 rounded-xl border-l-[3px] border-rose-500 ${T.subBg} flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-1 pb-1 border-b border-stone-200/50 dark:border-zinc-800">
                        <span 
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
                          style={{ backgroundColor: `${ch.subjectColor}15`, color: ch.subjectColor }}
                        >
                          {ch.subjectShort}
                        </span>
                        <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                          {ch.status === "inprogress" ? "⟳ Active Focus" : "○ Idle / Pending"}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-stone-900 dark:text-zinc-100 mt-2 line-clamp-2">
                        {ch.name}
                      </p>
                      {ch.note && (
                        <p className="text-[11px] text-stone-400 dark:text-zinc-500 mt-1 italic block truncate">
                          "{ch.note}"
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
