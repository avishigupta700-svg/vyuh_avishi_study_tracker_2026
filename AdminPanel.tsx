import React, { useContext, useState, useEffect } from "react";
import { 
  ShieldAlert, 
  Settings, 
  Sparkles, 
  Flame, 
  Database, 
  Trash2, 
  Clock, 
  RefreshCw, 
  Check, 
  FileText,
  AlertTriangle,
  User,
  Unlock,
  Calendar,
  Layers,
  DollarSign,
  Link2,
  Lock,
  Globe
} from "lucide-react";
import { ThemeContext } from "../App";
import { SUBJECT_DEFS } from "../data/subjects";
import { SupportTicket } from "../types";
import { db } from "../firebase";
import { doc, setDoc, getDoc, collection, getDocs, query } from "firebase/firestore";

const AVAILABLE_FEATURES = [
  { key: "todo" as const, label: "📋 To-do Checklist Manager", desc: "Daily task planner with hour logs & priority flags" },
  { key: "velocity" as const, label: "⚡ Revision Velocity Metrics", desc: "Live progress speeds, completion rates, and statistics" },
  { key: "streak" as const, label: "🔥 Daily Streak Tracker", desc: "Calculates consecutive study goals, triggers retention motivators" },
  { key: "syllabus" as const, label: "📚 Complete Syllabus Checklist", desc: "All 8 subjects with chapter breakdowns, status indicators & notes" },
  { key: "pomodoro" as const, label: "⏱️ Pomodoro Focus Clock", desc: "Custom study interval timers, tick-tock sounds & history log statistics" },
  { key: "analytics" as const, label: "📊 Syllabus Analytics Dashboard", desc: "Interactive D3 progress charts, subject forecasting modules, and analysis tabs" },
  { key: "study-plan" as const, label: "📆 AI Study Repeat Planner", desc: "Spaced study repeat schedule planner and daily milestone calendar" },
  { key: "social" as const, label: "👥 Social Peer Hubs", desc: "Social community channels, peer leaderboard progress sharing & discussion forums" }
];

interface AdminPanelProps {
  currentUser: { uid: string; name: string; username: string } | null;
  subscriptionTier: "free" | "pro" | "elite" | "supreme" | "nov26";
  setSubscriptionTier: (tier: "free" | "pro" | "elite" | "supreme" | "nov26") => void;
  st: any;
  setSt: (updater: any) => void;
  efficiencyMap: Record<string, number>;
  setEfficiencyMap: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  streakActive: number;
  setStreakActive: (streak: number) => void;
  examDate: string;
  setExamDate: (date: string) => void;
  plansConfig: Record<"free" | "pro" | "elite" | "supreme" | "nov26", {
    id: "free" | "pro" | "elite" | "supreme" | "nov26";
    name: string;
    price: number;
    paymentLink: string;
    features: ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[];
    description: string;
  }>;
  onUpdatePlansConfig: (newConfig: any) => void;
  tickets: SupportTicket[];
  onUpdateTickets: (updated: SupportTicket[]) => void;
}

export function AdminPanel({
  currentUser,
  subscriptionTier,
  setSubscriptionTier,
  st,
  setSt,
  efficiencyMap,
  setEfficiencyMap,
  streakActive,
  setStreakActive,
  examDate,
  setExamDate,
  plansConfig,
  onUpdatePlansConfig,
  tickets,
  onUpdateTickets
}: AdminPanelProps) {
  const { darkMode } = useContext(ThemeContext);
  const [localStorageKeys, setLocalStorageKeys] = useState<{ key: string; size: number }[]>([]);
  const [customStreak, setCustomStreak] = useState<number>(streakActive);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Dynamic Plans state local copy to allow offline changes before committing
  const [editablePlans, setEditablePlans] = useState(() => plansConfig);
  const [selectedPlanTab, setSelectedPlanTab] = useState<"free" | "pro" | "elite" | "supreme" | "nov26">("pro");

  // Keep editablePlans in sync with parent's plansConfig as it is loaded real-time
  useEffect(() => {
    setEditablePlans(plansConfig);
  }, [plansConfig]);

  // 🎟️ Support Ticket Management States & Actions
  const [ticketFilter, setTicketFilter] = useState<"all" | "pending" | "resolved">("pending");
  const [replyInput, setReplyInput] = useState<Record<string, string>>({});

  // 🛡️ Live Firestore User Subscription Activation system
  const [userSearchUid, setUserSearchUid] = useState<string>("");
  const [userPlanToGrant, setUserPlanToGrant] = useState<"free" | "pro" | "elite" | "supreme" | "nov26">("nov26");
  const [isUpdatingUserPlan, setIsUpdatingUserPlan] = useState<boolean>(false);
  const [allSubscribers, setAllSubscribers] = useState<any[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState<boolean>(false);

  const fetchAllSubscribers = async () => {
    setLoadingSubscribers(true);
    try {
      const q = query(collection(db, "subscriptions"));
      const snapshot = await getDocs(q);
      const list: any[] = [];
      snapshot.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Sort in descending order of updatedAt, or fallback to email collation
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      setAllSubscribers(list);
    } catch (err: any) {
      console.error("Error fetching subscribers:", err);
    } finally {
      setLoadingSubscribers(false);
    }
  };

  useEffect(() => {
    fetchAllSubscribers();
  }, []);

  const handleGrantUserPlan = async () => {
    const uid = userSearchUid.trim();
    if (!uid) {
      alert("Please provide a valid Student User Unique ID (UID)!");
      return;
    }
    
    setIsUpdatingUserPlan(true);
    try {
      // Determine verified tiers to grant based on selected subscription tier
      const verifiedList = ["free"];
      if (userPlanToGrant !== "free" && !verifiedList.includes(userPlanToGrant)) {
        verifiedList.push(userPlanToGrant);
      }
      
      const subRef = doc(db, "subscriptions", uid);
      await setDoc(subRef, {
        uid: uid,
        verifiedTiers: verifiedList,
        subscriptionTier: userPlanToGrant,
        updatedAt: Date.now()
      }, { merge: true });

      showNotice(`Successfully activated ${userPlanToGrant.toUpperCase()} Plan status on Firestore for UID: ${uid}!`);
      // Refresh list to update display
      fetchAllSubscribers();
    } catch (err: any) {
      console.error(err);
      alert(`Firestore Write Failed: ${err.message || err}`);
    } finally {
      setIsUpdatingUserPlan(false);
    }
  };

  const handleQuickGrantPlanForUser = async (uid: string, tier: "free" | "pro" | "elite" | "supreme" | "nov26") => {
    setIsUpdatingUserPlan(true);
    try {
      const verifiedList = ["free"];
      if (tier !== "free" && !verifiedList.includes(tier)) {
        verifiedList.push(tier);
      }
      const subRef = doc(db, "subscriptions", uid);
      await setDoc(subRef, {
        uid: uid,
        verifiedTiers: verifiedList,
        subscriptionTier: tier,
        updatedAt: Date.now()
      }, { merge: true });

      showNotice(`Successfully activated ${tier.toUpperCase()} for UID: ${uid}!`);
      // Refresh list to update display
      fetchAllSubscribers();
    } catch (err: any) {
      console.error(err);
      alert(`Failed to grant plan: ${err.message || err}`);
    } finally {
      setIsUpdatingUserPlan(false);
    }
  };

  const handleLookupUserPlan = async () => {
    const uid = userSearchUid.trim();
    if (!uid) {
      alert("Please provide a valid Student User Unique ID (UID)!");
      return;
    }
    try {
      const subRef = doc(db, "subscriptions", uid);
      const snapshot = await getDoc(subRef);
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data) {
          alert(`🔍 STUDENT FIREBASE SUBSCRIPTION RECORD FOUND!\n\n• UID: ${data.uid}\n• Name: ${data.name || "N/A"}\n• Email: ${data.email || "N/A"}\n• Active Plan: ${(data.subscriptionTier || 'free').toUpperCase()}\n• Verified Tiers: ${JSON.stringify(data.verifiedTiers || [])}\n• Last Synced: ${data.updatedAt ? new Date(data.updatedAt).toLocaleString() : 'Never'}`);
          if (data.subscriptionTier && ["free", "pro", "elite", "supreme", "nov26"].includes(data.subscriptionTier)) {
            setUserPlanToGrant(data.subscriptionTier as any);
          }
        }
      } else {
        alert(`ℹ️ No custom subscription document found on Firestore for UID: ${uid}.\nThey fall back to the Free plan.`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Firestore Read Error: ${err.message || err}`);
    }
  };

  const handleResolveTicket = (ticketId: string) => {
    const replyText = replyInput[ticketId]?.trim();
    if (!replyText) {
      alert("Please enter a reply message before resolving the ticket!");
      return;
    }
    const updated = tickets.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: "resolved" as const,
          adminReply: replyText,
          repliedAt: Date.now()
        };
      }
      return t;
    });
    onUpdateTickets(updated);
    showNotice("Ticket replied & resolved successfully!");
    setReplyInput(prev => ({ ...prev, [ticketId]: "" }));
  };

  const handleDeleteTicket = (ticketId: string) => {
    if (confirm("Are you sure you want to delete this support ticket from database archives?")) {
      const updated = tickets.filter(t => t.id !== ticketId);
      onUpdateTickets(updated);
      showNotice("Ticket successfully deleted.");
    }
  };

  // Keep editablePlans updated if parent plansConfig changes
  useEffect(() => {
    setEditablePlans(plansConfig);
  }, [plansConfig]);

  // Load and refresh keys from local storage
  const refreshStorageInfo = () => {
    try {
      const keys: { key: string; size: number }[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith("ca_") || key.startsWith("cafinal_"))) {
          const value = localStorage.getItem(key) || "";
          keys.push({ key, size: value.length }); // approximate size in bytes
        }
      }
      setLocalStorageKeys(keys.sort((a,b) => b.size - a.size));
    } catch (e) {
      console.error("Error reading localStorage keys", e);
    }
  };

  useEffect(() => {
    refreshStorageInfo();
  }, [st, efficiencyMap, streakActive, examDate, subscriptionTier]);

  const selectTier = (tier: "free" | "pro" | "elite" | "supreme" | "nov26") => {
    setSubscriptionTier(tier);
    showNotice(`Subscription Tier simulated to ${tier.toUpperCase()}`);
  };

  const showNotice = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  // Modify all chapters progress
  const changeAllChaptersStatus = (status: "done" | "inprogress" | "pending") => {
    if (!st || !st.topicData) return;
    const patchedTopicData = { ...st.topicData };
    
    // Cycle through all chapters in order to assign specified status or reset them
    Object.keys(st.chapterNames || {}).forEach(chId => {
      patchedTopicData[chId] = {
        ...(patchedTopicData[chId] || {}),
        status,
        lastStudied: Date.now()
      };
    });

    setSt((prev: any) => ({
      ...prev,
      topicData: patchedTopicData
    }));

    showNotice(`All chapters set to ${status.toUpperCase()} successfully!`);
  };

  // Trigger streak setting manually
  const updateStreakVal = () => {
    const value = Number(customStreak);
    if (isNaN(value) || value < 0) return;
    
    setStreakActive(value);
    if (currentUser) {
      try {
        const todayStr = new Date().toISOString().slice(0, 10);
        const streakObj = {
          current: value,
          longest: Math.max(value, 30),
          lastDate: todayStr,
          activeDays: Array.from({ length: value }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - i);
            return d.toISOString().slice(0, 10);
          })
        };
        localStorage.setItem(`cafinal_streak:${currentUser.username}`, JSON.stringify(streakObj));
      } catch (e) {
        console.error(e);
      }
    }
    showNotice(`Active Studious Streak adjusted to ${value} days!`);
  };

  // Generate complete demo data for student visual presentation
  const mockDemoJourney = () => {
    if (!st || !currentUser) return;
    
    // 1. Mark scattered chapters as Completed/Revising
    const allChapters = Object.keys(st.chapterNames || {});
    const updatedTopicData = { ...st.topicData };
    
    // Distribute various status values across chapters randomly
    allChapters.forEach((chId, idx) => {
      if (idx % 3 === 0) {
        updatedTopicData[chId] = {
          status: "done",
          priority: idx % 5 === 0 ? "high" : "medium",
          note: idx % 6 === 0 ? "Excellent revision of core Ind AS definitions. Formulas verified and key sums highlighted for pre-exam review!" : "",
          lastStudied: Date.now() - (idx * 24 * 3600 * 1000)
        };
      } else if (idx % 7 === 0) {
        updatedTopicData[chId] = {
          status: "inprogress",
          priority: "high",
          note: "Revising tricky adjustments. Marked questions 4 and 12 in study material as high-yielding.",
          lastStudied: Date.now() - (idx * 12 * 3600 * 1000)
        };
      } else {
        updatedTopicData[chId] = {
          status: "notstarted",
          priority: "medium",
          note: ""
        };
      }
    });

    // 2. Load realistic efficiency score maps for last 14 days
    const nextEfficiencyMap = { ...efficiencyMap };
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = d.toISOString().slice(0, 10);
      nextEfficiencyMap[dStr] = Math.floor(Math.random() * (95 - 65 + 1)) + 65; // random between 65% and 95%
    }

    setEfficiencyMap(nextEfficiencyMap);
    try {
      localStorage.setItem(`ca_eff:${currentUser.uid}`, JSON.stringify(nextEfficiencyMap));
    } catch {}

    // 3. Setup nice simulated Study Schedule
    const subjects = SUBJECT_DEFS.map(s => s.id);
    const mockStudyPlan = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const subId = subjects[i % subjects.length];
      const chaptersInSub = st.chapterOrder?.[subId] || [];
      const chId = chaptersInSub[Math.floor(Math.random() * chaptersInSub.length)] || "ch_mock";
      const chName = st.chapterNames?.[chId] || "Simulated Chapter Focus";
      
      mockStudyPlan.push({
        date: d.toISOString().slice(0, 10),
        subjectId: subId,
        chapterId: chId,
        chapterName: chName,
        revisionType: i === 0 ? "Initial" : `R${(i % 3) + 1}`
      });
    }

    setSt((prev: any) => ({
      ...prev,
      topicData: updatedTopicData,
      studyPlan: mockStudyPlan
    }));

    // Adjust streak to 12
    setStreakActive(12);
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      localStorage.setItem(`cafinal_streak:${currentUser.username}`, JSON.stringify({
        current: 12,
        longest: 24,
        lastDate: todayStr,
        activeDays: Array.from({ length: 12 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - i);
          return d.toISOString().slice(0, 10);
        })
      }));
    } catch {}

    // 4. Populate 3 active daily items in to-do checklist
    const todayStr = new Date().toISOString().slice(0, 10);
    const mockTodo = {
      targetHours: 9,
      tasks: [
        {
          id: `task_p1_${Date.now()}`,
          text: "Review high-weightage financial instruments chapter",
          hours: 4,
          priority: "high",
          subjectId: "fr",
          done: true,
          createdAt: Date.now() - 3600000
        },
        {
          id: `task_p2_${Date.now()}`,
          text: "Prise out 3 Direct Tax sum practices",
          hours: 3.5,
          priority: "high",
          subjectId: "dt",
          done: false,
          createdAt: Date.now()
        },
        {
          id: `task_p3_${Date.now()}`,
          text: "Audio note-revision on Professional Ethics (Audit)",
          hours: 1.5,
          priority: "medium",
          subjectId: "auditing",
          done: false,
          createdAt: Date.now() + 100000
        }
      ]
    };
    try {
      localStorage.setItem(`ca_todo:${currentUser.uid}:${todayStr}`, JSON.stringify(mockTodo));
    } catch {}

    showNotice("Pre-populated complete studious mock journey (syllabus, efficiency maps, todo list, and schedules)!");
  };

  // Clear specific local key
  const deleteKey = (key: string) => {
    try {
      localStorage.removeItem(key);
      refreshStorageInfo();
      showNotice(`Successfully deleted stored system item: ${key}`);
      window.location.reload(); // reload to re-read wiped indicators safely
    } catch (e) {}
  };

  // Hard Reset
  const wipeAllLocalProgress = () => {
    if (confirm("Are you absolutely sure you want to hard reset all course syllabus data, schedules, active notes, streaks, and tracked efficiencies? This is irreversible.")) {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.startsWith("ca_") || key.startsWith("cafinal_"))) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
        showNotice("Completely cleared all database registries! Reloading page...");
        setTimeout(() => {
          window.location.reload();
        }, 1200);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Feature Toggling and pricing update handlers
  const handleFeatureToggle = (planId: "free" | "pro" | "elite" | "supreme" | "nov26", featureKey: any) => {
    setEditablePlans(prev => {
      const plan = prev[planId];
      const isCurrentlyEnabled = plan.features.includes(featureKey);
      const newFeatures = isCurrentlyEnabled
        ? plan.features.filter(f => f !== featureKey)
        : [...plan.features, featureKey];

      return {
        ...prev,
        [planId]: {
          ...plan,
          features: newFeatures
        }
      };
    });
  };

  const handlePlanDetailChange = (planId: "free" | "pro" | "elite" | "supreme" | "nov26", field: string, value: any) => {
    setEditablePlans(prev => ({
      ...prev,
      [planId]: {
        ...prev[planId],
        [field]: value
      }
    }));
  };

  const handleSavePlansConfig = () => {
    onUpdatePlansConfig(editablePlans);
    showNotice("💎 Custom subscription prices, payment links & feature gates successfully updated!");
  };

  const handleResetPlansToDefault = () => {
    if (confirm("Are you sure you want to reset all plan details, pricing, and features back to default values?")) {
      const defaults = {
        free: {
          id: "free" as const,
          name: "Free Plan",
          price: 0,
          paymentLink: "",
          features: ["todo", "velocity", "streak", "syllabus"] as any[],
          description: "Basic syllabus checklist & daily streak list only"
        },
        pro: {
          id: "pro" as const,
          name: "Pro Account",
          price: 59,
          paymentLink: "https://rzp.io/rzp/x3KL5GZ",
          features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics"] as any[],
          description: "Unlocks Daily Pomodoro deep-focus interval timer & basic analysis"
        },
        elite: {
          id: "elite" as const,
          name: "Elite Access",
          price: 99,
          paymentLink: "https://rzp.io/rzp/KFtmNAtD",
          features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan"] as any[],
          description: "Unlocks syllabus progress charts, detailed Analytics reviews & planner helper"
        },
        supreme: {
          id: "supreme" as const,
          name: "Supreme Suite",
          price: 199,
          paymentLink: "https://rzp.io/rzp/TWETOmx",
          features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan", "social"] as any[],
          description: "Spaced study repetition planner generator and peer social hubs"
        },
        nov26: {
          id: "nov26" as const,
          name: "Nov '26 Student Plan",
          price: 149,
          paymentLink: "https://rzp.io/rzp/3Wskimfe",
          features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan", "social"] as any[],
          description: "Special package for long-term target preparation"
        }
      };
      setEditablePlans(defaults);
      onUpdatePlansConfig(defaults);
      showNotice("Plans configuration restored to default parameters.");
    }
  };

  const T_text = darkMode ? "text-stone-100" : "text-stone-900";
  const T_subText = darkMode ? "text-stone-400" : "text-stone-600";
  const T_card = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200 shadow-sm";

  return (
    <div id="admin_control_center" className="space-y-6 animate-fade-in text-xs md:text-sm">
      {/* Header Panel banner */}
      <div id="admin_header_banner" className={`p-5 rounded-2xl border ${T_card} bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/15`}>
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-indigo-600 text-white shadow-md">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h3 className={`text-base font-black flex items-center gap-2 ${T_text}`}>
              🛡️ Fintap Edu Admin Command Center
            </h3>
            <p className="text-xs text-stone-500 dark:text-zinc-500 mt-1">
              Welcome, <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{(currentUser?.username || "fintapedu")}</span> (Global Superuser Account). Set custom system prices, toggle individual features on/off per plan, override learning goals and inspect background memory buffers instantly.
            </p>
          </div>
        </div>
      </div>

      {successMsg && (
        <div id="admin_success_bubble" className="p-3 rounded-xl bg-emerald-600 text-white font-extrabold text-xs text-center shadow-lg transform scale-102 transition-all">
          ✨ {successMsg}
        </div>
      )}

      {/* NEW FEATURE: INTERACTIVE PLANS & FEATURE ROAD GATES CONTROLS (User Request #5) */}
      <div id="plans_feature_gates_panel" className={`p-5 rounded-xl border ${T_card} space-y-4`}>
        <div className="pb-3 border-b border-stone-150 dark:border-zinc-800 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Layers className="text-emerald-500" size={18} />
            <div>
              <h4 className={`font-black text-sm ${T_text}`}>
                Plan Price, Links & Feature Gates Manager
              </h4>
              <p className="text-[10px] text-stone-400 dark:text-zinc-500 mt-0.5">
                Grant or restrict access to any module for any plan, alter Razorpay checkout totals, and modify names.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleResetPlansToDefault}
              className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-stone-605 dark:text-zinc-300 font-bold text-[10px] rounded-lg border-none cursor-pointer transition-all"
            >
              Reset to Defaults
            </button>
            <button
              onClick={handleSavePlansConfig}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] rounded-lg border-none flex items-center gap-1 cursor-pointer transition-all shadow-md"
            >
              <Check size={12} /> Save Config
            </button>
          </div>
        </div>

        {/* Selected Plan Horizontal Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-stone-100 dark:border-zinc-800 pb-2">
          {(["free", "pro", "elite", "supreme", "nov26"] as const).map(pId => {
            const isSel = selectedPlanTab === pId;
            const config = editablePlans[pId] || plansConfig[pId];
            return (
              <button
                key={pId}
                onClick={() => setSelectedPlanTab(pId)}
                className={`px-3 py-1.5 text-[11px] font-black uppercase rounded-lg border transition-all cursor-pointer ${
                  isSel
                    ? "bg-indigo-650 text-white border-indigo-650 shadow-sm"
                    : "bg-stone-50 hover:bg-stone-100 dark:bg-zinc-950/40 text-stone-500 dark:text-zinc-400 border-stone-200 dark:border-zinc-800"
                }`}
              >
                {config?.name || pId} (₹{config?.price || 0})
              </button>
            );
          })}
        </div>

        {/* Selected Plan Fields & Checklist Gates */}
        {(() => {
          const plan = editablePlans[selectedPlanTab];
          if (!plan) return <p className="text-stone-400">Loading plan configuration...</p>;
          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-5 space-y-3 border-r border-dashed border-stone-100 dark:border-zinc-800 pr-0 lg:pr-5">
                <h5 className="font-bold text-[11px] uppercase tracking-wider text-stone-400 dark:text-zinc-500">
                  Plan Details
                </h5>
                
                {/* Input Name */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block">Plan Title Display:</label>
                  <input
                    type="text"
                    value={plan.name}
                    onChange={(e) => handlePlanDetailChange(selectedPlanTab, "name", e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none bg-stone-50 dark:bg-zinc-950 dark:border-zinc-800 text-stone-900 dark:text-white"
                  />
                </div>

                {/* Input Price and Link */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block flex items-center gap-1">
                      <DollarSign size={10} /> Price (₹ INR):
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={plan.price}
                      onChange={(e) => handlePlanDetailChange(selectedPlanTab, "price", Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none bg-stone-50 dark:bg-zinc-950 dark:border-zinc-800 text-stone-900 dark:text-white font-black"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block flex items-center gap-1">
                      <Globe size={10} /> Sim Tier Override:
                    </label>
                    <button
                      onClick={() => selectTier(selectedPlanTab)}
                      className="w-full py-1.5 border border-dashed border-indigo-500 hover:bg-indigo-50/10 text-indigo-600 dark:text-indigo-400 font-extrabold text-[10px] uppercase tracking-wider rounded-lg cursor-pointer transition-all"
                    >
                      Use as Active 
                    </button>
                  </div>
                </div>

                {/* Razorpay Link check */}
                {selectedPlanTab !== "free" && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block flex items-center gap-1">
                      <Link2 size={11} className="text-stone-400" /> Razorpay URL:
                    </label>
                    <input
                      type="text"
                      value={plan.paymentLink}
                      placeholder="e.g. https://rzp.io/rzp/x3KL5GZ"
                      onChange={(e) => handlePlanDetailChange(selectedPlanTab, "paymentLink", e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none bg-stone-50 dark:bg-zinc-950 dark:border-zinc-800 text-stone-900 dark:text-white font-mono text-[10px]"
                    />
                  </div>
                )}

                {/* Tagline description text */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block">Brief Subscription Description:</label>
                  <textarea
                    rows={2}
                    value={plan.description}
                    onChange={(e) => handlePlanDetailChange(selectedPlanTab, "description", e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none bg-stone-50 dark:bg-zinc-950 dark:border-zinc-800 text-stone-900 dark:text-white resize-none"
                  />
                </div>
              </div>

              {/* Feature gates checkboxes */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex justify-between items-center">
                  <h5 className="font-bold text-[11px] uppercase tracking-wider text-stone-400 dark:text-zinc-500">
                    Feature & Access Permissions Locks
                  </h5>
                  <span className="font-mono text-[9px] text-stone-400">
                    {plan.features.length} of {AVAILABLE_FEATURES.length} Enabled
                  </span>
                </div>

                {/* List of features with interactive toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {AVAILABLE_FEATURES.map(feat => {
                    const isEnabled = plan.features.includes(feat.key);
                    return (
                      <div
                        key={feat.key}
                        onClick={() => handleFeatureToggle(selectedPlanTab, feat.key)}
                        className={`p-2 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all select-none ${
                          isEnabled
                            ? "bg-emerald-600/10 border-emerald-500/25 dark:border-emerald-500/15"
                            : "bg-stone-50/50 hover:bg-stone-100/60 dark:bg-zinc-950/20 border-stone-200 dark:border-zinc-850 opacity-65"
                        }`}
                      >
                        <div className="pt-0.5">
                          <input
                            type="checkbox"
                            checked={isEnabled}
                            readOnly
                            className="cursor-pointer accent-emerald-600 w-3.5 h-3.5"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className={`text-[11px] font-bold block ${isEnabled ? "text-emerald-705 dark:text-emerald-400" : T_text}`}>
                            {feat.label}
                          </span>
                          <span className="text-[9px] text-stone-400 dark:text-zinc-500 line-clamp-1 block leading-tight mt-0.5">
                            {feat.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-2.5 rounded-lg bg-indigo-50/40 dark:bg-zinc-950/35 border border-dashed border-indigo-200 dark:border-zinc-800 text-[10px] text-stone-500 dark:text-zinc-400 leading-snug flex items-start gap-1">
                  <Sparkles size={11} className="text-indigo-650 shrink-0 mt-0.5" />
                  <span>
                    <strong>Auto Sync</strong>: Once you save the plans config above, it will immediately gate features dynamically key-by-key for all mock and authentic signed-in accounts without server restarts.
                  </span>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* DIRECT USER SUBSCRIPTION ACTIVATION / LOOKUP MANAGER */}
      <div id="direct_activation_manager_panel" className={`p-5 rounded-2xl border ${T_card} space-y-4 animate-fade-in`}>
        <div className="pb-3 border-b border-stone-150 dark:border-zinc-800 flex items-center gap-2">
          <ShieldAlert className="text-indigo-600 dark:text-indigo-400" size={18} />
          <div>
            <h4 className={`font-black text-sm ${T_text}`}>
              🛡️ Direct Student Plan Activation & Subscription Manager
            </h4>
            <p className="text-[10px] text-stone-400 dark:text-zinc-500 mt-0.5">
              Directly query or override any registered student's subscription on the live Firestore realtime database.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Student UID Input */}
          <div className="md:col-span-5 space-y-1">
            <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block flex items-center gap-1">
              <User size={11} /> Target Student UID (Firebase Auth UID):
            </label>
            <input
              type="text"
              placeholder="Enter Firebase Auth UID (28–128 alphanumeric characters)"
              value={userSearchUid}
              onChange={(e) => setUserSearchUid(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border outline-none bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-white"
            />
          </div>

          {/* Subscription Tier Selection */}
          <div className="md:col-span-3 space-y-1">
            <label className="text-[10px] font-bold text-stone-500 dark:text-zinc-400 block flex items-center gap-1">
              <Unlock size={11} /> Select Active Target Plan:
            </label>
            <select
              value={userPlanToGrant}
              onChange={(e: any) => setUserPlanToGrant(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl border outline-none bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-white"
            >
              <option value="free">Free Plan (Free)</option>
              <option value="pro">Pro Account (₹59)</option>
              <option value="elite">Elite Access (₹99)</option>
              <option value="supreme">Supreme Suite (₹199)</option>
              <option value="nov26">Nov '26 Student Plan (₹149)</option>
            </select>
          </div>

          {/* Actions */}
          <div className="md:col-span-4 flex gap-2">
            <button
              onClick={handleLookupUserPlan}
              type="button"
              className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-stone-700 dark:text-zinc-200 font-extrabold text-[10px] uppercase tracking-wider rounded-xl border-none cursor-pointer transition-all flex items-center justify-center gap-1.5"
            >
              <RefreshCw size={11} /> Lookup Record
            </button>
            <button
              onClick={handleGrantUserPlan}
              type="button"
              disabled={isUpdatingUserPlan}
              className={`flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl border-none cursor-pointer transition-[#all] shadow-md flex items-center justify-center gap-1.5 ${
                isUpdatingUserPlan ? "opacity-50 cursor-wait" : ""
              }`}
            >
              {isUpdatingUserPlan ? "Activating..." : "Grant / Activate"}
            </button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-50/20 dark:bg-zinc-950/25 border border-dashed border-indigo-200/50 dark:border-zinc-800 text-[10px] text-stone-400 dark:text-zinc-500 leading-snug flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
          <span>
            <strong>User Sync Key</strong>: When you press <strong>Grant / Activate</strong>, the new authorization triggers instantly. Target student will see their selection unlock immediately upon page load without needing to re-login!
          </span>
        </div>

        {/* Real-time Registered Students Table */}
        <div className="pt-4 border-t border-stone-150 dark:border-zinc-805 space-y-3">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <h5 className={`font-black text-xs uppercase tracking-wider ${T_text}`}>
              👥 Live Student Registrations ({allSubscribers.length})
            </h5>
            <button
              onClick={fetchAllSubscribers}
              disabled={loadingSubscribers}
              type="button"
              className="px-2.5 py-1 text-[10px] font-bold bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-stone-605 dark:text-zinc-300 rounded-lg flex items-center gap-1 cursor-pointer transition-all border-none"
            >
              <RefreshCw size={10} className={loadingSubscribers ? "animate-spin" : ""} />
              {loadingSubscribers ? "Syncing..." : "Sync List from Backend"}
            </button>
          </div>

          {loadingSubscribers && allSubscribers.length === 0 ? (
            <div className="text-center py-6 text-stone-400">
              <span className="inline-block animate-spin mr-2">⏳</span> Loading student database records...
            </div>
          ) : allSubscribers.length === 0 ? (
            <div className="text-center py-6 text-stone-400 bg-stone-50/40 dark:bg-zinc-950/20 rounded-xl border border-dashed border-stone-200 dark:border-zinc-800">
              No registered students retrieved yet. Click <strong>Sync List from Backend</strong> to download from Firestore.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-stone-150 dark:border-zinc-850">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-stone-50 dark:bg-zinc-950 text-stone-550 dark:text-zinc-400 font-extrabold uppercase text-[9px] tracking-wider border-b border-stone-150 dark:border-zinc-850">
                    <th className="p-2.5">Student Details</th>
                    <th className="p-2.5">User UID (Click to Select)</th>
                    <th className="p-2.5 text-center">Active Plan</th>
                    <th className="p-2.5">Last Sync Time</th>
                    <th className="p-2.5 text-right">Quick Access Grant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-zinc-850">
                  {allSubscribers.map((sub) => {
                    // Badge colors matching plan id
                    let tierBadge = "bg-stone-100 text-stone-700 dark:bg-zinc-800 dark:text-zinc-305";
                    if (sub.subscriptionTier === "pro") tierBadge = "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-550/20";
                    else if (sub.subscriptionTier === "elite") tierBadge = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-550/20";
                    else if (sub.subscriptionTier === "supreme") tierBadge = "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-550/20";
                    else if (sub.subscriptionTier === "nov26") tierBadge = "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-550/20";

                    return (
                      <tr key={sub.id} className="hover:bg-stone-50/50 dark:hover:bg-zinc-900/30 transition-colors">
                        <td className="p-2.5">
                          <div className="font-bold text-stone-850 dark:text-zinc-100 max-w-[150px] truncate">
                            {sub.name || "Student"}
                          </div>
                          {(sub.username || sub.email) && (
                            <div className="text-[9px] text-stone-400 dark:text-zinc-500 font-mono truncate max-w-[150px]">
                              {sub.email || sub.username}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 font-mono">
                          <button
                            onClick={() => {
                              setUserSearchUid(sub.uid || sub.id);
                              showNotice(`Selected Student UID: ${sub.uid || sub.id}`);
                            }}
                            type="button"
                            className="bg-stone-100/60 dark:bg-zinc-950 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-stone-200 dark:border-zinc-800 px-1.5 py-0.5 rounded text-[10px] text-indigo-650 dark:text-indigo-400 font-bold block cursor-pointer select-all"
                            title="Click to copy UID to target input"
                          >
                            {sub.uid || sub.id}
                          </button>
                        </td>
                        <td className="p-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase inline-block border ${tierBadge}`}>
                            {(sub.subscriptionTier || "free").toUpperCase()}
                          </span>
                        </td>
                        <td className="p-2.5 text-stone-450 dark:text-zinc-500 font-mono text-[10px]">
                          {sub.updatedAt ? new Date(sub.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " " + new Date(sub.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : "Prior Record"}
                        </td>
                        <td className="p-2.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <select
                              value={sub.subscriptionTier || "free"}
                              onChange={(e) => handleQuickGrantPlanForUser(sub.uid || sub.id, e.target.value as any)}
                              className="px-2 py-1 text-[10px] font-bold rounded-lg border outline-none bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-white cursor-pointer"
                            >
                              <option value="free">Free</option>
                              <option value="pro">Pro</option>
                              <option value="elite">Elite</option>
                              <option value="supreme">Supreme</option>
                              <option value="nov26">Nov'26</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Grid panels */}
      <div id="admin_action_grid" className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Panel 1: Subscription Tier Simulation */}
        <div id="admin_sim_tier_panel" className={`p-4 rounded-xl border ${T_card} space-y-4`}>
          <div className="pb-2 border-b border-stone-150 dark:border-zinc-800 flex items-center gap-2">
            <Sparkles className="text-amber-500" size={16} />
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-550 dark:text-zinc-400">
              1. Sim Tier Switcher
            </h4>
          </div>
          <p className="text-[11px] text-stone-400 dark:text-zinc-500 leading-relaxed">
            Instantly set or override your active subscription. Watch menus, unlock indicators, and specific tab screens unlock immediately in real time.
          </p>

          <div className="space-y-1.5 pt-1">
            {[
              { id: "free", label: editablePlans.free.name, price: editablePlans.free.price, color: "bg-stone-500" },
              { id: "pro", label: editablePlans.pro.name, price: editablePlans.pro.price, color: "bg-indigo-650" },
              { id: "elite", label: editablePlans.elite.name, price: editablePlans.elite.price, color: "bg-amber-600" },
              { id: "supreme", label: editablePlans.supreme.name, price: editablePlans.supreme.price, color: "bg-purple-650" },
              { id: "nov26", label: editablePlans.nov26.name, price: editablePlans.nov26.price, color: "bg-rose-600" }
            ].map(tier => {
              const isActive = subscriptionTier === tier.id;
              return (
                <button
                  key={tier.id}
                  onClick={() => selectTier(tier.id as any)}
                  className={`w-full p-2 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-2.5 ${
                    isActive 
                      ? "border-indigo-650 bg-indigo-50/20 dark:bg-indigo-950/25 ring-2 ring-indigo-500/10" 
                      : "border-stone-150 dark:border-zinc-800 bg-stone-50/40 dark:bg-zinc-950/20 hover:bg-stone-100"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full mt-1.5 ${tier.color}`} />
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <span className={`font-bold text-xs ${T_text}`}>{tier.label}</span>
                      <div className="flex gap-1 items-center">
                        <span className="text-[9px] font-bold text-stone-400">₹{tier.price}</span>
                        {isActive && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white font-black text-[7px] uppercase tracking-wider scale-[0.95]">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel 2: Quick Progress & Intensity Manipulator */}
        <div id="admin_progress_panel" className={`p-4 rounded-xl border ${T_card} space-y-4`}>
          <div className="pb-2 border-b border-stone-150 dark:border-zinc-800 flex items-center gap-2">
            <Settings className="text-indigo-500" size={16} />
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-550 dark:text-zinc-400">
              2. Fast Progress Override
            </h4>
          </div>
          
          <div className="space-y-4">
            {/* Subject-Syllabus Fast set */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase text-stone-500 tracking-wider block">Syllabus Completion Quick Master:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  onClick={() => changeAllChaptersStatus("done")}
                  className="p-2 text-[10px] font-extrabold uppercase bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg border-none cursor-pointer"
                >
                  Set 100% Done
                </button>
                <button
                  onClick={() => changeAllChaptersStatus("inprogress")}
                  className="p-2 text-[10px] font-extrabold uppercase bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg border-none cursor-pointer"
                >
                  Set In Progress
                </button>
                <button
                  onClick={() => changeAllChaptersStatus("pending")}
                  className="p-2 text-[10px] font-extrabold uppercase bg-red-600 hover:bg-red-700 text-white rounded-lg border-none cursor-pointer"
                >
                  Reset Checklist
                </button>
              </div>
            </div>

            {/* Streak Adjuster */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase text-stone-500 tracking-wider block">Adjust Studious Streak Counter:</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Flame className="absolute left-2.5 top-2 text-orange-500" size={14} />
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter streak e.g. 15"
                    value={customStreak}
                    onChange={(e) => setCustomStreak(Number(e.target.value))}
                    className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border outline-none bg-stone-50 dark:bg-zinc-800 dark:border-zinc-750 text-stone-900 dark:text-white"
                  />
                </div>
                <button
                  onClick={updateStreakVal}
                  className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold uppercase text-[10px] rounded-lg border-none cursor-pointer"
                >
                  Set Streak
                </button>
              </div>
            </div>

            {/* Target Exam Date sync visual info */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase text-stone-500 tracking-wider block">Configure Exam Deadline Window:</label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-2.5 text-stone-400" size={14} />
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => {
                    setExamDate(e.target.value);
                    showNotice("Exam Goal boundary deadline adjusted!");
                  }}
                  className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border outline-none bg-stone-50 dark:bg-zinc-800 dark:border-zinc-750 text-stone-900 dark:text-white font-mono font-bold"
                />
              </div>
            </div>

            {/* Populate Mock demo pipeline */}
            <div className="space-y-2 pt-2 border-t border-dashed dark:border-zinc-800">
              <span className="text-[10px] text-stone-400 dark:text-zinc-500 block leading-tight mb-2">
                Running mock presentations using newly registered profiles can feel empty. Inject sample milestones, historical efficiency logs, active Pomodoro intervals, and schedules.
              </span>
              <button
                onClick={mockDemoJourney}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-black uppercase text-[10px] flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95 border-none"
              >
                ⚡ Populate Full Studious Journey Demo Data
              </button>
            </div>
          </div>
        </div>

        {/* Panel 3: Dynamic Memory Diagnostics & Hard Wipes */}
        <div id="admin_memory_panel" className={`p-4 rounded-xl border ${T_card} space-y-4`}>
          <div className="pb-2 border-b border-stone-150 dark:border-zinc-800 flex items-center gap-2">
            <Database className="text-purple-500" size={16} />
            <h4 className="font-bold text-xs uppercase tracking-wider text-stone-550 dark:text-zinc-400">
              3. Local Storage Diagnostics
            </h4>
          </div>

          <p className="text-[11px] text-stone-400 dark:text-zinc-500 leading-relaxed">
            See the exact database values currently utilized by this application. You can selectively delete registries or perform a complete, clean wipe to test first-turn runs.
          </p>

          <div className="max-h-[175px] overflow-y-auto border border-stone-200 dark:border-zinc-800 rounded-lg divide-y divide-stone-105 dark:divide-zinc-800">
            {localStorageKeys.length === 0 ? (
              <div className="p-4 text-center text-stone-400 dark:text-zinc-500 italic">
                No custom registries detected.
              </div>
            ) : (
              localStorageKeys.map(item => (
                <div key={item.key} className="p-2 flex justify-between items-center gap-3 hover:bg-stone-50 dark:hover:bg-zinc-850">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[9.5px] font-bold text-stone-800 dark:text-zinc-200 block truncate">{item.key}</span>
                    <span className="text-[9px] text-stone-400 dark:text-zinc-500 font-bold">{item.size} bytes stored</span>
                  </div>
                  <button
                    onClick={() => deleteKey(item.key)}
                    className="p-1 hover:bg-red-100 dark:hover:bg-red-950/30 text-red-650 hover:text-red-500 rounded border-none cursor-pointer transition-all"
                    title="Delete selective database record"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-dashed dark:border-zinc-800">
            <button
              onClick={wipeAllLocalProgress}
              className="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-extrabold uppercase text-[10px] rounded-xl border-none flex justify-center items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95"
            >
              <Trash2 size={13} /> Danger Zone: Complete Force Reset
            </button>
          </div>
        </div>

      </div>

      {/* 🎟️ TICKET MANAGER SECTION (User Request #6) */}
      <div id="admin_support_tickets_manager" className={`p-5 rounded-2xl border ${T_card} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-stone-150 dark:border-zinc-800 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
              <Globe size={18} />
            </div>
            <div>
              <h4 className={`font-black text-sm ${T_text}`}>
                🎟️ Fintap Edu Support Helpdesk (<span className="text-indigo-600 dark:text-indigo-400">care@fintapedu.com</span>)
              </h4>
              <p className="text-[10px] text-stone-400 dark:text-zinc-500 mt-0.5">
                Inspect raised study tickets and provide custom responses here. Students get notified client-side.
              </p>
            </div>
          </div>
          
          <div className="flex bg-stone-100 dark:bg-zinc-850 p-1 rounded-xl self-start sm:self-center">
            {(["pending", "resolved", "all"] as const).map(f => (
              <button
                key={f}
                onClick={() => setTicketFilter(f)}
                className={`px-3 py-1 text-[10px] font-black uppercase rounded-lg cursor-pointer border-none transition-all ${
                  ticketFilter === f
                    ? "bg-indigo-650 text-white shadow-xs"
                    : "text-stone-500 bg-transparent hover:text-stone-850 dark:text-zinc-400"
                }`}
              >
                {f} ({
                  f === "all" 
                    ? tickets.length 
                    : tickets.filter(t => t.status === f).length
                })
              </button>
            ))}
          </div>
        </div>

        {/* Tickets grid */}
        {(() => {
          const filtered = tickets.filter(t => ticketFilter === "all" || t.status === ticketFilter);
          if (filtered.length === 0) {
            return (
              <div className="p-8 text-center text-stone-400 dark:text-zinc-500 italic bg-stone-50/50 dark:bg-zinc-950/20 rounded-xl border border-dashed border-stone-200 dark:border-zinc-850">
                🎉 No active support tickets matching overall filter "{ticketFilter}". Students are studying hard!
              </div>
            );
          }

          return (
            <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
              {filtered.map(ticket => {
                const isPending = ticket.status === "pending";
                return (
                  <div 
                    key={ticket.id} 
                    className={`p-4 rounded-xl border transition-all ${
                      isPending 
                        ? "bg-red-500/5 border-red-200 dark:border-red-950/30" 
                        : "bg-stone-50/30 dark:bg-zinc-950/20 border-stone-200 dark:border-zinc-850"
                    }`}
                  >
                    {/* Header bar metadata */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-150 dark:border-zinc-800/80 pb-2.5 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                          isPending 
                            ? "bg-rose-600 text-white" 
                            : "bg-emerald-600 text-white"
                        }`}>
                          {ticket.status}
                        </span>
                        <span className={`font-mono text-xs font-black ${T_text}`}>
                          #{ticket.id}
                        </span>
                        <span className="text-[10px] text-stone-400 dark:text-zinc-500 font-semibold">
                          • Sent {new Date(ticket.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-stone-500 dark:text-zinc-400">
                        <span className="text-indigo-600 dark:text-indigo-400 font-black">@{ticket.username}</span> 
                        <span className="text-stone-300 dark:text-zinc-700">|</span> 
                        <span className="underline select-all text-stone-600 dark:text-zinc-300 font-normal">{ticket.userEmail}</span>
                      </div>
                    </div>

                    {/* Subject and Message */}
                    <div className="space-y-1.5">
                      <h5 className={`font-black text-xs ${T_text}`}>
                        Subject: {ticket.subject}
                      </h5>
                      <p className={`text-stone-700 dark:text-zinc-300 text-xs leading-relaxed bg-white/70 dark:bg-zinc-900/60 p-3 rounded-xl border border-stone-150 dark:border-zinc-800 font-medium`}>
                        {ticket.message}
                      </p>
                    </div>

                    {/* Reply system */}
                    {!isPending ? (
                      <div className="mt-4 p-3 rounded-xl bg-emerald-500/5 dark:bg-emerald-950/15 border border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-400 space-y-1">
                        <div className="flex justify-between items-center font-bold text-[9px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                          <span>✅ Replied by care@fintapedu.com within 24 hrs limit</span>
                          <span>Resolved at: {ticket.repliedAt ? new Date(ticket.repliedAt).toLocaleString() : ""}</span>
                        </div>
                        <p className="leading-snug italic font-semibold">"{ticket.adminReply}"</p>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-2">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] font-black uppercase text-stone-500 dark:text-zinc-400 tracking-wider">
                            ✍️ Formulate admin solution reply (Guaranteed within 24 Hrs):
                          </label>
                          <span className="text-[9px] text-[#e11d48] font-bold">Pending Resolve</span>
                        </div>
                        <div className="flex gap-2">
                          <textarea
                            rows={2}
                            placeholder="Type precise help instructions context or link instructions..."
                            value={replyInput[ticket.id] || ""}
                            onChange={(e) => setReplyInput(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                            className={`flex-1 text-xs px-3 py-2 rounded-xl border outline-none bg-white dark:bg-zinc-900 border-stone-200 dark:border-zinc-800 text-stone-850 dark:text-white`}
                          />
                          <div className="flex flex-col justify-end">
                            <button
                              onClick={() => handleResolveTicket(ticket.id)}
                              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-[10px] rounded-xl border-none cursor-pointer tracking-wider shadow-md transition-all active:scale-95"
                            >
                              Send & Resolve
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Delete entry */}
                    <div className="mt-2 text-right">
                      <button
                        onClick={() => handleDeleteTicket(ticket.id)}
                        className="text-[9px] text-red-650 hover:text-red-500 bg-transparent hover:bg-red-500/10 px-2 py-0.5 rounded-lg cursor-pointer border-none transition-all"
                      >
                        Delete Ticket Record
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* MED-05 FIX: Raw session state debug panel removed from production build.
           The previous panel rendered the entire application state as a JSON blob,
           which exposed all chapter data, session logs, and study plans to anyone
           with an admin session — including via screen share or screenshots.
           For debugging, use browser devtools or add a local-only debug flag. */}
      <div id="admin_summary_panel" className={`p-4 rounded-xl border ${T_card} space-y-3`}>
        <div className="flex justify-between items-center pb-2 border-b border-stone-150 dark:border-zinc-800">
          <h4 className={`font-bold text-xs uppercase tracking-wider text-stone-550 dark:text-zinc-400 flex items-center gap-1.5 ${T_text}`}>
            ⚙️ Session Summary
          </h4>
          <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 font-mono text-[9px] font-bold">
            Live
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-lg bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
            <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">
              {Object.keys(st?.topicData || {}).filter(k => st?.topicData[k]?.status === "done").length}
            </div>
            <div className="text-[10px] text-stone-400 font-bold uppercase mt-0.5">Done</div>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
            <div className="text-lg font-black text-amber-500">
              {Object.keys(st?.topicData || {}).filter(k => st?.topicData[k]?.status === "inprogress").length}
            </div>
            <div className="text-[10px] text-stone-400 font-bold uppercase mt-0.5">In Progress</div>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
            <div className="text-lg font-black text-stone-500">
              {Object.keys(st?.chapterNames || {}).length}
            </div>
            <div className="text-[10px] text-stone-400 font-bold uppercase mt-0.5">Total Chapters</div>
          </div>
          <div className="p-3 rounded-lg bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
            <div className="text-lg font-black text-emerald-500">
              {st?.studyPlan?.length || 0}
            </div>
            <div className="text-[10px] text-stone-400 font-bold uppercase mt-0.5">Plan Items</div>
          </div>
        </div>
        <p className="text-[10px] text-stone-400 dark:text-zinc-500 leading-snug">
          Raw session state is not displayed in production. Use browser DevTools to inspect React state if debugging is needed.
        </p>
      </div>
    </div>
  );
}
