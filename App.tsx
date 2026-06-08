import { useState, useEffect, useCallback, useRef, useMemo, createContext, useContext } from "react";
import { 
  Play, 
  Flame, 
  BookOpen, 
  Layers, 
  Search, 
  LogOut, 
  ChevronLeft, 
  Calendar, 
  Trophy, 
  TrendingUp, 
  User, 
  Clock, 
  Sparkles, 
  Plus, 
  ArrowUp, 
  ArrowDown, 
  Eye, 
  HelpCircle, 
  Check, 
  Maximize2, 
  FileText,
  BadgeAlert,
  ChevronRight,
  Sparkle,
  ShieldAlert,
  Menu,
  X,
  ExternalLink,
  Home
} from "lucide-react";

import { SUBJECT_DEFS, SubjectDef } from "./data/subjects";
import { TopicData, DayTodo, StudyPlanItem, SupportTicket } from "./types";
import { Pomodoro } from "./components/Pomodoro";
import { Analytics } from "./components/Analytics";
import { SocialHub } from "./components/SocialHub";
import { NotesEditor, GlobalNotesSearch } from "./components/NotesEditor";
import { DailyTodoList } from "./components/DailyTodoList";
import { AdminPanel } from "./components/AdminPanel";
import { HelpDesk } from "./components/HelpDesk";
import { AnimatedTutorial } from "./components/AnimatedTutorial";
import { LinksPortal } from "./components/LinksPortal";
import { IbsExplainer } from "./components/IbsExplainer";
import { MyProfile } from "./components/MyProfile";
import { motion, AnimatePresence } from "motion/react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  updateProfile,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updatePassword
} from "firebase/auth";
import { auth, db } from "./firebase";
import { doc, setDoc, deleteDoc, collection, query, where, onSnapshot } from "firebase/firestore";

// ── APP CONSTANTS & SETTING DEFAULTS ─────────────────────
export const ThemeContext = createContext({ 
  darkMode: false, 
  toggleDark: () => {}, 
  themeColor: "slate", 
  setThemeColor: (color: string) => {} 
});

const EXAM_OPTIONS = [
  { label: "Nov 2026", date: "2026-11-01", display: "1 November 2026" },
  { label: "May 2027", date: "2027-05-01", display: "1 May 2027" },
  { label: "Nov 2027", date: "2027-11-01", display: "1 November 2027" },
  { label: "May 2028", date: "2028-05-01", display: "1 May 2028" },
  { label: "Nov 2028", date: "2028-11-01", display: "1 November 2028" }
];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];
const DAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const STATUS_SEQ: ("pending" | "inprogress" | "done")[] = ["pending", "inprogress", "done"];
const PRI_SEQ: ("high" | "medium" | "low")[] = ["high", "medium", "low"];

const STATUS_STYLE = {
  pending: { c: "#64748b", bg: "bg-slate-100 dark:bg-slate-800", border: "border-slate-200 dark:border-slate-700", label: "○ Pending" },
  inprogress: { c: "#d97706", bg: "bg-amber-500/10 dark:bg-amber-500/10", border: "border-amber-200 dark:border-amber-500/30", label: "⟳ In Progress" },
  done: { c: "#10b981", bg: "bg-emerald-500/10 dark:bg-emerald-500/10", border: "border-emerald-200 dark:border-emerald-500/30", label: "✓ Done" }
};

const PRI_STYLE = {
  high: { c: "#ef4444", bg: "bg-red-500/10 dark:bg-red-500/20", border: "border-red-200 dark:border-red-500/30", label: "🔴 High" },
  medium: { c: "#f59e0b", bg: "bg-amber-500/10 dark:bg-amber-500/20", border: "border-amber-200 dark:border-amber-500/30", label: "🟡 Med" },
  low: { c: "#3b82f6", bg: "bg-blue-500/10 dark:bg-blue-500/20", border: "border-blue-200 dark:border-blue-500/30", label: "🔵 Low" }
};

const REVISION_COLORS = [
  { on: "#4f46e5", onBg: "bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30" },
  { on: "#ec4899", onBg: "bg-pink-500/20 text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-500/30" },
  { on: "#f97316", onBg: "bg-orange-500/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-500/30" }
];

// Helper to define days until exam
function getDaysTo(d: string) {
  return Math.max(0, Math.ceil((new Date(d).getTime() - new Date().getTime()) / 86400000));
}

// Helper to format days beautifully
function fmtDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${parseInt(d)} ${MONTH_NAMES[parseInt(m) - 1]} ${y}`;
}

const todayStr = () => new Date().toISOString().slice(0, 10);
const uid = () => {
  if (typeof window !== "undefined" && window.crypto) {
    if (typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    }
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0].toString(36).slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
};

// Default initial state compiler
function buildInit() {
  const chapterOrder: Record<string, string[]> = {};
  const chapterNames: Record<string, string> = {};
  
  for (const s of SUBJECT_DEFS) {
    if (s.sets) {
      for (const set of s.sets) {
        const k = `${s.id}_${set.id}`;
        chapterOrder[k] = set.chapters.map(ch => {
          const id = uid();
          chapterNames[id] = ch;
          return id;
        });
      }
    } else if (s.chapters) {
      chapterOrder[s.id] = s.chapters.map(ch => {
        const id = uid();
        chapterNames[id] = ch;
        return id;
      });
    }
  }
  return { topicData: {}, chapterOrder, chapterNames, sessionLogs: [], studyPlan: [] };
}

// ── CUSTOM LIGHTWEIGHT CSS CONFETTI ──────────────────────
const ConfettiRain = () => {
  const particles = Array.from({ length: 80 });
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 4;
        const duration = 2.5 + Math.random() * 3;
        const colors = ["#b45309", "#d4a853", "#10b981", "#3b82f6", "#ef4444", "#ec4899", "#8b5cf6"];
        const randColor = colors[Math.floor(Math.random() * colors.length)];
        return (
          <div
            key={i}
            className="absolute rounded-sm animate-fall"
            style={{
              left: `${left}%`,
              top: "-5%",
              width: `${6 + Math.random() * 8}px`,
              height: `${12 + Math.random() * 12}px`,
              backgroundColor: randColor,
              opacity: 0.75,
              transform: `rotate(${Math.random() * 360}deg)`,
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`
            }}
          />
        );
      })}
      <style>{`
        .animate-fall {
          animation-name: fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes fall {
          0% { top: -5%; transform: translateY(0) rotate(0deg); }
          100% { top: 105%; transform: translateY(100vh) rotate(540deg); }
        }
      `}</style>
    </div>
  );
};

// ── MAIN CORE APPLICATION ────────────────────────────────
export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("cafinal_dark") === "true";
    } catch {
      return false;
    }
  });

  const [themeColor, setThemeColorState] = useState(() => {
    try {
      return localStorage.getItem("cafinal_theme_color") || "slate";
    } catch {
      return "slate";
    }
  });

  const toggleDark = () => setDarkMode(d => !d);

  const setThemeColor = (color: string) => {
    setThemeColorState(color);
    try {
      localStorage.setItem("cafinal_theme_color", color);
    } catch {}
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("cafinal_dark", String(darkMode));
    } catch {}
  }, [darkMode]);

  const getThemeProps = (color: string, isDark: boolean) => {
    if (color === "aurora") {
      return isDark ? {
        page: "bg-zinc-950 text-emerald-50",
        header: "bg-zinc-900 border-zinc-800/80",
        card: "bg-zinc-900 border-zinc-800/80 shadow-sm",
        card2: "bg-zinc-800",
        input: "bg-zinc-800 border-zinc-700 text-emerald-100 placeholder-emerald-600/50",
        btn: "bg-zinc-800 hover:bg-zinc-700 text-emerald-200 border-zinc-700",
        border: "border-zinc-800/80",
        borderBtn: "border-zinc-700",
        textSec: "text-emerald-400",
        textMuted: "text-emerald-500/70",
        primary: "#34d399",
        cta: "bg-emerald-600 hover:bg-emerald-500 text-white",
        subBg: "bg-zinc-900/60",
        text: "text-emerald-100"
      } : {
        page: "bg-emerald-50/40 text-emerald-950",
        header: "bg-white border-emerald-100",
        card: "bg-white border-emerald-100 shadow-sm",
        card2: "bg-emerald-50/10",
        input: "bg-white border-emerald-200 text-emerald-950 placeholder-emerald-600/40",
        btn: "bg-emerald-50/40 hover:bg-emerald-100 text-emerald-800 border-emerald-100",
        border: "border-emerald-100",
        borderBtn: "border-emerald-250",
        textSec: "text-emerald-800",
        textMuted: "text-emerald-600/50",
        primary: "#059669",
        cta: "bg-emerald-600 hover:bg-emerald-700 text-white",
        subBg: "bg-white",
        text: "text-emerald-950"
      };
    }

    if (color === "amethyst") {
      return isDark ? {
        page: "bg-zinc-950 text-purple-50",
        header: "bg-zinc-900 border-zinc-800/80",
        card: "bg-zinc-900 border-zinc-800/80 shadow-sm",
        card2: "bg-zinc-800",
        input: "bg-zinc-800 border-zinc-700 text-purple-100 placeholder-purple-600/50",
        btn: "bg-zinc-800 hover:bg-zinc-700 text-purple-200 border-zinc-700",
        border: "border-zinc-800/80",
        borderBtn: "border-zinc-700",
        textSec: "text-purple-300",
        textMuted: "text-purple-400",
        primary: "#c084fc",
        cta: "bg-purple-600 hover:bg-purple-500 text-white",
        subBg: "bg-zinc-900/60",
        text: "text-purple-100"
      } : {
        page: "bg-purple-50/30 text-purple-950",
        header: "bg-white border-purple-100",
        card: "bg-white border-purple-100 shadow-sm",
        card2: "bg-purple-50/10",
        input: "bg-white border-purple-200 text-purple-950 placeholder-purple-600/40",
        btn: "bg-purple-50/40 hover:bg-purple-100 text-purple-800 border-purple-100",
        border: "border-purple-100",
        borderBtn: "border-purple-200",
        textSec: "text-purple-800",
        textMuted: "text-purple-600/50",
        primary: "#7c3aed",
        cta: "bg-purple-600 hover:bg-purple-700 text-white",
        subBg: "bg-white",
        text: "text-purple-950"
      };
    }

    if (color === "rose") {
      return isDark ? {
        page: "bg-zinc-950 text-rose-50",
        header: "bg-zinc-900 border-zinc-800/80",
        card: "bg-zinc-900 border-zinc-800/80 shadow-sm",
        card2: "bg-zinc-800",
        input: "bg-zinc-800 border-zinc-700 text-rose-100 placeholder-rose-600/50",
        btn: "bg-zinc-800 hover:bg-zinc-700 text-rose-200 border-zinc-700",
        border: "border-zinc-800/80",
        borderBtn: "border-zinc-700",
        textSec: "text-rose-300",
        textMuted: "text-rose-400",
        primary: "#f472b6",
        cta: "bg-rose-600 hover:bg-rose-500 text-white",
        subBg: "bg-zinc-900/60",
        text: "text-rose-100"
      } : {
        page: "bg-rose-50/30 text-rose-950",
        header: "bg-white border-rose-100",
        card: "bg-white border-rose-100 shadow-sm",
        card2: "bg-rose-50/10",
        input: "bg-white border-rose-200 text-rose-950 placeholder-rose-600/40",
        btn: "bg-rose-50/45 hover:bg-rose-100 text-rose-800 border-rose-100",
        border: "border-rose-100",
        borderBtn: "border-rose-200",
        textSec: "text-rose-800",
        textMuted: "text-rose-600/50",
        primary: "#db2777",
        cta: "bg-rose-600 hover:bg-rose-700 text-white",
        subBg: "bg-white",
        text: "text-rose-950"
      };
    }

    if (color === "amber") {
      return isDark ? {
        page: "bg-zinc-950 text-amber-50",
        header: "bg-zinc-900 border-zinc-800/80",
        card: "bg-zinc-900 border-zinc-800/80 shadow-sm",
        card2: "bg-zinc-800",
        input: "bg-zinc-800 border-zinc-700 text-amber-100 placeholder-amber-600/50",
        btn: "bg-zinc-800 hover:bg-zinc-700 text-amber-200 border-zinc-700",
        border: "border-zinc-800/80",
        borderBtn: "border-zinc-700",
        textSec: "text-amber-300",
        textMuted: "text-amber-400",
        primary: "#f59e0b",
        cta: "bg-amber-600 hover:bg-amber-500 text-white",
        subBg: "bg-zinc-900/60",
        text: "text-amber-100"
      } : {
        page: "bg-amber-50/20 text-stone-900",
        header: "bg-white border-amber-100",
        card: "bg-white border-amber-100 shadow-sm",
        card2: "bg-amber-50/10",
        input: "bg-white border-amber-200 text-stone-900 placeholder-amber-605/40",
        btn: "bg-amber-50/40 hover:bg-amber-100 text-stone-700 border-amber-200",
        border: "border-amber-100",
        borderBtn: "border-amber-200",
        textSec: "text-amber-800",
        textMuted: "text-amber-600/50",
        primary: "#d97706",
        cta: "bg-amber-600 hover:bg-amber-700 text-white",
        subBg: "bg-white",
        text: "text-stone-900"
      };
    }

    // Default: 'slate'
    return isDark ? {
      page: "bg-slate-950 text-slate-100",
      header: "bg-slate-900 border-slate-800",
      card: "bg-slate-900 border-slate-800 shadow-sm",
      card2: "bg-slate-800",
      input: "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500/50",
      btn: "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700",
      border: "border-slate-800",
      borderBtn: "border-slate-700",
      textSec: "text-slate-400",
      textMuted: "text-slate-500",
      primary: "#818cf8",
      cta: "bg-indigo-600 hover:bg-indigo-500 text-white",
      subBg: "bg-slate-900/60",
      text: "text-slate-100"
    } : {
      page: "bg-slate-50 text-slate-900",
      header: "bg-white border-slate-200",
      card: "bg-white border-slate-200 shadow-sm",
      card2: "bg-slate-50",
      input: "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400/85",
      btn: "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200",
      border: "border-slate-200",
      borderBtn: "border-slate-200",
      textSec: "text-slate-600",
      textMuted: "text-slate-400",
      primary: "#4f46e5",
      cta: "bg-indigo-600 hover:bg-indigo-700 text-white",
      subBg: "bg-white",
      text: "text-slate-900"
    };
  };

  const T = getThemeProps(themeColor, darkMode);

  // ── CORE STATE VARIABLES ───────────────────────────────
  const [currentUser, setCurrentUser] = useState<{ uid: string; name: string; username: string; email?: string; photoURL?: string } | null>(null);
  const [authState, setAuthState] = useState<"checking" | "auth" | "app">("checking");
  const [isAdmin, setIsAdmin] = useState(false);

  // ── SECURE CUSTOM CLAIMS VERIFICATION (Finding 1) ───────
  useEffect(() => {
    let active = true;
    const verifyAdminClaims = async () => {
      if (!currentUser) {
        if (active) setIsAdmin(false);
        return;
      }
      
      try {
        const firebaseUser = auth.currentUser;
        if (!firebaseUser) return;

        // Force-refresh the token to get the latest custom claims from the server.
        let idTokenResult = await firebaseUser.getIdTokenResult(true);

        // HIGH-04 FIX: If the admin claim hasn't been set yet on this device/session,
        // ask the server to issue it. The server verifies identity via
        // auth.verify_id_token() before setting the claim — no fallback path.
        if (!idTokenResult.claims.admin) {
          const token = await firebaseUser.getIdToken();
          const response = await fetch("/api/admin/claim", {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` }
          });
          if (response.ok) {
            // Refresh token to pick up the newly issued claim
            idTokenResult = await firebaseUser.getIdTokenResult(true);
          }
        }

        if (active) {
          // HIGH-04 FIX: isAdmin is determined SOLELY by the server-issued custom claim.
          // We no longer fall back to checking the email string on the client, which
          // could be spoofed via the username field or a compromised session.
          setIsAdmin(!!idTokenResult.claims.admin && firebaseUser.emailVerified === true);
        }
      } catch (err: any) {
        console.error("Failed to verify admin custom claims:", err);
        if (active) setIsAdmin(false);
      }
    };

    verifyAdminClaims();
    return () => { active = false; };
  }, [currentUser]);
  
  // Auth Form details
  const [un, setUn] = useState("");
  const [pw, setPw] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [authError, setAuthError] = useState("");
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"overview" | "subjects" | "study-plan" | "analytics" | "social" | "admin" | "support" | "links" | "profile">("overview");
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [compactView, setCompactView] = useState(false);
  const [reorderMode, setReorderMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Tracking database state variables
  const [st, setSt] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [mockSync, setMockSync] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [streakActive, setStreakActive] = useState<number>(0);

  // Keyboard cheat-sheet popup
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  // Reminders and alerts state
  const [inAppAlerts, setInAppAlerts] = useState<string[]>([
    "Ch 1 Financial Valuation has revision R1 suggested today!",
    "Keep studying to lock down your Nov attempt."
  ]);

  // Pomodoro dynamic injection
  const [activePomId, setActivePomId] = useState<string | null>(null);
  const [showDashboardPomodoro, setShowDashboardPomodoro] = useState(false);

  // Rich Notebook state
  const [noteChapterId, setNoteChapterId] = useState<string | null>(null);

  // Global search drawer
  const [showSearchDrawer, setShowSearchDrawer] = useState(false);

  // AI Planner generation helper state
  const [aiGenerating, setAiGenerating] = useState(false);
  const [plannerCustomPrefs, setPlannerCustomPrefs] = useState("");
  const [plannerStyle, setPlannerStyle] = useState("balanced");
  const [plannerSubjects, setPlannerSubjects] = useState<string[]>([]);
  const [filterCompletion, setFilterCompletion] = useState<"all" | "notstarted" | "inprogress" | "done">("all");
  const [filterClassAttended, setFilterClassAttended] = useState<"all" | "attended" | "not_attended">("all");

  // Exam goal state
  const [examDate, setExamDate] = useState(() => {
    try {
      return localStorage.getItem("cafinal_examdate") || "2026-11-01";
    } catch {
      return "2026-11-01";
    }
  });

  const [efficiencyMap, setEfficiencyMap] = useState<Record<string, number>>({});

  // ── FIREBASE ERROR HANDLING UTILITIES ────────────────────
  enum OperationType {
    CREATE = 'create',
    UPDATE = 'update',
    DELETE = 'delete',
    LIST = 'list',
    GET = 'get',
    WRITE = 'write',
  }

  interface FirestoreErrorInfo {
    error: string;
    operationType: OperationType;
    path: string | null;
    authInfo: {
      userId?: string | null;
      email?: string | null;
      emailVerified?: boolean | null;
      isAnonymous?: boolean | null;
      tenantId?: string | null;
      providerInfo?: {
        providerId?: string | null;
        email?: string | null;
      }[];
    }
  }

  const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
        tenantId: auth.currentUser?.tenantId,
        providerInfo: auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || []
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  };

  const DEFAULT_PLANS_CONFIG = {
    free: {
      id: "free" as const,
      name: "Free Plan",
      price: 0,
      paymentLink: "",
      features: ["todo", "velocity", "streak", "syllabus"] as ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[],
      description: "Basic syllabus checklist & daily streak list only"
    },
    pro: {
      id: "pro" as const,
      name: "Pro Account",
      price: 59,
      paymentLink: "https://rzp.io/rzp/x3KL5GZ",
      features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics"] as ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[],
      description: "Unlocks Daily Pomodoro deep-focus interval timer & basic analysis"
    },
    elite: {
      id: "elite" as const,
      name: "Elite Access",
      price: 99,
      paymentLink: "https://rzp.io/rzp/KFtmNAtD",
      features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan"] as ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[],
      description: "Unlocks syllabus progress charts, detailed Analytics reviews & planner helper"
    },
    supreme: {
      id: "supreme" as const,
      name: "Supreme Suite",
      price: 199,
      paymentLink: "https://rzp.io/rzp/TWETOmx",
      features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan", "social"] as ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[],
      description: "Spaced study repetition planner generator and peer social hubs"
    },
    nov26: {
      id: "nov26" as const,
      name: "Nov '26 Student Plan",
      price: 149,
      paymentLink: "https://rzp.io/rzp/3Wskimfe",
      features: ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan", "social"] as ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[],
      description: "Special package for long-term target preparation"
    }
  };

  // 🌟 CUSTOMIZABLE SUBSCRIPTION PLANS CONFIGURATION
  const [plansConfig, setPlansConfig] = useState<Record<"free" | "pro" | "elite" | "supreme" | "nov26", {
    id: "free" | "pro" | "elite" | "supreme" | "nov26";
    name: string;
    price: number;
    paymentLink: string;
    features: ("todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social")[];
    description: string;
  }>>(() => {
    try {
      const saved = localStorage.getItem("ca_plans_config_v2");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_PLANS_CONFIG;
  });

  const handleUpdatePlansConfig = async (newConfig: any) => {
    setPlansConfig(newConfig);
    try {
      localStorage.setItem("ca_plans_config_v2", JSON.stringify(newConfig));
    } catch {}
    try {
      const plansRef = doc(db, "settings", "plansConfig");
      await setDoc(plansRef, { plansConfig: newConfig }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "settings/plansConfig");
    }
  };

  const handleUpdateExamDate = async (newDate: string) => {
    setExamDate(newDate);
    try {
      localStorage.setItem("cafinal_examdate", newDate);
    } catch {}
    if (isAdmin) {
      try {
        const plansRef = doc(db, "settings", "plansConfig");
        await setDoc(plansRef, { examDate: newDate }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "settings/plansConfig");
      }
    }
  };

  // 🎟️ SUPPORT TICKETS DATA STORE
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const handleUpdateTickets = async (updated: SupportTicket[]) => {
    setTickets(updated);
    try {
      localStorage.setItem("cafinal_support_tickets_v2", JSON.stringify(updated));
    } catch {}

    try {
      for (const ticket of updated) {
        const existingTicket = tickets.find(t => t.id === ticket.id);
        if (!existingTicket || JSON.stringify(existingTicket) !== JSON.stringify(ticket)) {
          const ticketRef = doc(db, "tickets", ticket.id);
          await setDoc(ticketRef, ticket);
        }
      }
      for (const existingTicket of tickets) {
        if (!updated.some(t => t.id === existingTicket.id)) {
          const ticketRef = doc(db, "tickets", existingTicket.id);
          await deleteDoc(ticketRef);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "tickets");
    }
  };

  // Set up Firebase Real-Time Synchronization Effects
  useEffect(() => {
    try {
      const plansRef = doc(db, "settings", "plansConfig");
      const unsub = onSnapshot(plansRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data) {
            if (data.plansConfig) {
              setPlansConfig(data.plansConfig);
              try {
                localStorage.setItem("ca_plans_config_v2", JSON.stringify(data.plansConfig));
              } catch {}
            }
            if (data.examDate) {
              setExamDate(data.examDate);
              try {
                localStorage.setItem("cafinal_examdate", data.examDate);
              } catch {}
            }
          }
        } else {
          // If the global settings do not exist on Firestore on boot, seed them with the current defaults if the logged in user is admin
          if (isAdmin) {
            setDoc(plansRef, {
              plansConfig: DEFAULT_PLANS_CONFIG,
              examDate: examDate || "2026-11-01"
            }).then(() => {
              console.log("Seeded default settings to Firestore successfully.");
            }).catch((err) => {
              console.error("Failed to seed default settings to Firestore:", err);
            });
          }
        }
      }, (err) => {
        console.error("Firestore listening to plansConfig failed:", err);
      });
      return () => unsub();
    } catch (e) {
      console.error("Error setting up plansConfig firestore listener:", e);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!currentUser) {
      setTickets([]);
      return;
    }

    const cleanEmail = (currentUser.email || "").toLowerCase();
    // HIGH-04 FIX: Admin is determined by the isAdmin state variable, which is
    // set exclusively from the server-issued custom claim. We no longer fall back
    // to checking the username field (user-controlled) as an admin signal.

    try {
      let q;
      if (isAdmin) {
        q = query(collection(db, "tickets"));
      } else {
        q = query(collection(db, "tickets"), where("userEmail", "==", cleanEmail));
      }

      const unsub = onSnapshot(q, (snapshot) => {
        const fetchedTickets: SupportTicket[] = [];
        snapshot.forEach((doc) => {
          fetchedTickets.push(doc.data() as SupportTicket);
        });
        fetchedTickets.sort((a, b) => b.createdAt - a.createdAt);
        setTickets(fetchedTickets);
      }, (err) => {
        console.error("Error listing tickets snapshot:", err);
      });

      return () => unsub();
    } catch (err) {
      console.error("Failed to set up real-time helpdesk notifications:", err);
    }
  }, [currentUser]);

  const PLAN_PAYMENT_LINKS = {
    pro: plansConfig.pro.paymentLink,
    elite: plansConfig.elite.paymentLink,
    supreme: plansConfig.supreme.paymentLink,
    nov26: plansConfig.nov26.paymentLink
  };

  // Verified Tiers List (persisted)
  const [rawVerifiedTiers, setVerifiedTiers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("ca_verified_tiers");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          if (!parsed.includes("free")) parsed.push("free");
          return parsed;
        }
      }
    } catch {}
    return ["free"];
  });

  // Subscription States
  const [rawSubscriptionTier, setSubscriptionTier] = useState<"free" | "pro" | "elite" | "supreme" | "nov26">(() => {
    try {
      const savedTier = localStorage.getItem("ca_subscription_tier") as "free" | "pro" | "elite" | "supreme" | "nov26";
      if (savedTier && ["free", "pro", "elite", "supreme", "nov26"].includes(savedTier)) {
        return savedTier;
      }
      return "free";
    } catch {
      return "free";
    }
  });

  // MED-01 FIX: Hardcoded UIDs removed. Subscription state is derived solely
  // from the Firestore subscription document written by the server.
  // Use the raw values directly — no client-side UID overrides.
  const verifiedTiers = rawVerifiedTiers;
  const subscriptionTier = rawSubscriptionTier;

  const [showSubscriptionLockModal, setShowSubscriptionLockModal] = useState<string | null>(null);
  const [showPlansModal, setShowPlansModal] = useState(false);

  // States to handle manual / automated verification steps
  const [verifyingTier, setVerifyingTier] = useState<string | null>(null);
  const [razorpayIdInputs, setRazorpayIdInputs] = useState<Record<string, string>>({
    pro: "",
    elite: "",
    supreme: "",
    nov26: ""
  });
  const [verificationError, setVerificationError] = useState<Record<string, string>>({});
  const [verificationSuccess, setVerificationSuccess] = useState<string | null>(null);

  const handleSetSubscriptionTier = (tier: "free" | "pro" | "elite" | "supreme" | "nov26") => {
    if (tier !== "free" && !verifiedTiers.includes(tier)) {
      setShowPlansModal(true);
      alert(`🔒 ${tier.toUpperCase()} is a Premium tier. Please check/verify your payment or input your Razorpay ID to unlock!`);
      return;
    }
    setSubscriptionTier(tier);
    try {
      localStorage.setItem("ca_subscription_tier", tier);
    } catch {}

    // Synchronize to Firestore if currentUser exists
    if (currentUser) {
      const subRef = doc(db, "subscriptions", currentUser.uid);
      setDoc(subRef, {
        uid: currentUser.uid,
        verifiedTiers,
        subscriptionTier: tier,
        updatedAt: Date.now()
      }, { merge: true }).catch(err => {
        console.error("Failed to update active subscription tier on Firestore:", err);
      });
    }
  };

  const [plannerGoals, setPlannerGoals] = useState<{ topic: string; subjectId: string; hours: number }[]>([]);
  const [syncSuccess, setSyncSuccess] = useState(false);

  const handleAddGoalToPlannerList = () => {
    const topicInput = document.getElementById("planner-goal-topic") as HTMLInputElement;
    const subjectSelect = document.getElementById("planner-goal-subject") as HTMLSelectElement;
    const hoursInput = document.getElementById("planner-goal-hours") as HTMLInputElement;
    
    if (!topicInput || !topicInput.value.trim()) return;
    
    const nextGoal = {
      topic: topicInput.value.trim(),
      subjectId: subjectSelect?.value || "fr",
      hours: parseFloat(hoursInput?.value) || 2
    };
    
    setPlannerGoals(prev => [...prev, nextGoal]);
    setSyncSuccess(false);
    topicInput.value = "";
  };

  const togglePlannerSubject = (subId: string) => {
    setPlannerSubjects(prev => 
      prev.includes(subId) ? prev.filter(id => id !== subId) : [...prev, subId]
    );
  };

  const handleSyncPlannerToGoals = () => {
    if (!currentUser || plannerGoals.length === 0) return;
    
    const today = new Date().toISOString().slice(0, 10);
    const key = `ca_todo:${currentUser.uid}:${today}`;
    
    let existingTargetHours = 8;
    let existingTasks = [];
    
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored);
        existingTargetHours = parsed.targetHours || 8;
        existingTasks = parsed.tasks || [];
      }
    } catch (e) {
      console.error(e);
    }
    
    const newTasks = plannerGoals.map((g, idx) => ({
      id: `task_planner_${idx}_${Date.now()}`,
      text: g.topic,
      hours: g.hours,
      priority: "medium" as const,
      subjectId: g.subjectId,
      done: false,
      createdAt: Date.now() + idx
    }));
    
    const mergedTasks = [...existingTasks, ...newTasks];
    const totalGoalsHours = plannerGoals.reduce((sum, g) => sum + g.hours, 0);
    const updatedTargetHours = Math.max(existingTargetHours, totalGoalsHours);
    
    const updatedData = {
      targetHours: updatedTargetHours,
      tasks: mergedTasks
    };
    
    localStorage.setItem(key, JSON.stringify(updatedData));
    
    const completedHours = mergedTasks
      .filter((t: any) => t.done)
      .reduce((sum: number, t: any) => sum + (Number(t.hours) || 0), 0);
    const score = updatedTargetHours > 0 ? Math.round((completedHours / updatedTargetHours) * 100) : 0;
    
    handleUpdateEfficiency(today, score);
    
    setSyncSuccess(true);
    setPlannerGoals([]);
    
    setTimeout(() => {
      setSyncSuccess(false);
    }, 4500);
  };

  // ── SECURE SUBSCRIPTION REALTIME STATE SYNCHRONIZER (Finding 2) ──
  useEffect(() => {
    if (!currentUser) return;

    console.log(`[SUBSCRIPTION SYNC] Attaching secure Firestore listener for user: ${currentUser.uid}`);
    
    // Set up standard secure real-time listener
    const subDocRef = doc(db, "subscriptions", currentUser.uid);
    const unsubscribe = onSnapshot(subDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        console.log("[SUBSCRIPTION SYNC] Secure subscription update received from server:", data);
        
        let tiers = ["free"];
        if (Array.isArray(data.verifiedTiers)) {
          tiers = data.verifiedTiers;
          if (!tiers.includes("free")) tiers.push("free");
        }
        
        setVerifiedTiers(tiers);
        
        const tier = data.subscriptionTier || "free";
        setSubscriptionTier(tier);
        
        try {
          localStorage.setItem("ca_verified_tiers", JSON.stringify(tiers));
          localStorage.setItem("ca_subscription_tier", tier);
        } catch {}
      } else {
        console.log("[SUBSCRIPTION SYNC] No custom subscription document found; falling back to Free plan");
        setVerifiedTiers(["free"]);
        setSubscriptionTier("free");
        try {
          localStorage.setItem("ca_verified_tiers", JSON.stringify(["free"]));
          localStorage.setItem("ca_subscription_tier", "free");
        } catch {}
      }
    }, (error) => {
      // Catch "Missing or insufficient permissions" error and throw detailed info conform to Skill specifications!
      enum OperationType {
        GET = 'get',
      }
      const errInfo = {
        error: error.message,
        authInfo: {
          userId: auth.currentUser?.uid,
          email: auth.currentUser?.email,
          emailVerified: auth.currentUser?.emailVerified,
        },
        operationType: OperationType.GET,
        path: `subscriptions/${currentUser.uid}`
      };
      console.error('Firestore Error in Subscription snap: ', JSON.stringify(errInfo));
    });

    return () => unsubscribe();
  }, [currentUser]);

  const handleVerifyPayment = async (tier: "pro" | "elite" | "supreme" | "nov26") => {
    const paymentId = razorpayIdInputs[tier]?.trim();
    if (!paymentId) {
      setVerificationError(prev => ({ ...prev, [tier]: "Please enter a valid Razorpay Payment ID" }));
      return;
    }

    // Razorpay payment IDs are formatted as "pay_" followed by 10+ alphanumeric characters
    const cleanId = paymentId.trim();
    const isValidFormat = cleanId.toLowerCase().startsWith("pay_") && cleanId.length >= 10;

    if (!isValidFormat) {
      setVerificationError(prev => ({ 
        ...prev, 
        [tier]: "Invalid format. Razorpay IDs start with 'pay_' (e.g., pay_P1A2b3C4d5E6fG)" 
      }));
      return;
    }

    setVerificationError(prev => ({ ...prev, [tier]: "" }));
    setVerifyingTier(tier);

    try {
      const token = await auth.currentUser?.getIdToken();
      // Secure handshake handshake API call to backend verification proxy
      const response = await fetch("/api/verify-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ paymentId: cleanId, tier })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Verification failed from server. Verify payment ID or wait 1 min.");
      }

      // Update verified list and activate tier locally, which will also be synced in real-time
      const updatedVerified = [...verifiedTiers];
      if (!updatedVerified.includes(tier)) {
        updatedVerified.push(tier);
      }
      setVerifiedTiers(updatedVerified);
      setSubscriptionTier(tier);
      try {
        localStorage.setItem("ca_verified_tiers", JSON.stringify(updatedVerified));
        localStorage.setItem("ca_subscription_tier", tier);
      } catch {}

      // Synchronize to Firestore securely using client-side SDK authenticated context
      if (currentUser) {
        const subRef = doc(db, "subscriptions", currentUser.uid);
        setDoc(subRef, {
          uid: currentUser.uid,
          verifiedTiers: updatedVerified,
          subscriptionTier: tier,
          updatedAt: Date.now()
        }, { merge: true }).catch(err => {
          console.error("Failed to update subscription in Firestore:", err);
        });
      }

      setVerifyingTier(null);
      setVerificationSuccess(tier);

      // Dynamic alert with amount for user feedback
      alert(`🎉 Success! Razorpay Payment Reference verified.\nUnlocking ${tier.toUpperCase()} plan for your account.\nAmount Verified: ₹${data.amount} ${data.currency}`);

      setTimeout(() => {
        setVerificationSuccess(null);
        setShowPlansModal(false);
      }, 2000);

    } catch (err: any) {
      console.error("Payment Handshake Error:", err);
      setVerificationError(prev => ({ 
        ...prev, 
        [tier]: err.message || "Could not complete secure handshake with Razorpay." 
      }));
      setVerifyingTier(null);
    }
  };

  const handleResetVerifiedTiers = () => {
    setVerifiedTiers(["free"]);
    setSubscriptionTier("free");
    try {
      localStorage.removeItem("ca_verified_tiers");
      localStorage.setItem("ca_subscription_tier", "free");
    } catch {}

    // Reset subscription in Firestore securely using client-side SDK authenticated context
    if (currentUser) {
      const subRef = doc(db, "subscriptions", currentUser.uid);
      setDoc(subRef, {
        uid: currentUser.uid,
        verifiedTiers: ["free"],
        subscriptionTier: "free",
        updatedAt: Date.now()
      }, { merge: true }).catch(err => {
        console.error("Failed to reset subscription on Firestore:", err);
      });
    }

    alert("🔐 Verification Cache Reset! All premium plans are now locked. You can now test the Pay & Verify widgets on any card!");
  };

  // Enforce security: If active subscription tier is not verified, fall back to free
  useEffect(() => {
    if (subscriptionTier !== "free" && !verifiedTiers.includes(subscriptionTier)) {
      setSubscriptionTier("free");
      try {
        localStorage.setItem("ca_subscription_tier", "free");
      } catch {}
    }
  }, [subscriptionTier, verifiedTiers]);

  // Automated detection of Razorpay Redirect parameters on load
  useEffect(() => {
    const checkRedirectPayment = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const paymentId = urlParams.get("razorpay_payment_id") || urlParams.get("payment_id");
        if (paymentId && paymentId.toLowerCase().startsWith("pay_")) {
          const paymentLinkId = urlParams.get("razorpay_payment_link_id") || "";
          let autoTier: "pro" | "elite" | "supreme" | "nov26" | null = null;
          
          if (paymentLinkId) {
            if (paymentLinkId.includes("x3KL5GZ") || paymentLinkId.includes("pro")) autoTier = "pro";
            else if (paymentLinkId.includes("KFtmNAtD") || paymentLinkId.includes("elite")) autoTier = "elite";
            else if (paymentLinkId.includes("TWETOmx") || paymentLinkId.includes("supreme")) autoTier = "supreme";
            else if (paymentLinkId.includes("3Wskimfe") || paymentLinkId.includes("nov26")) autoTier = "nov26";
          }
          
          if (!autoTier) {
            const utmCampaign = urlParams.get("utm_campaign") || "";
            if (utmCampaign.includes("pro")) autoTier = "pro";
            else if (utmCampaign.includes("elite")) autoTier = "elite";
            else if (utmCampaign.includes("supreme")) autoTier = "supreme";
            else if (utmCampaign.includes("nov26")) autoTier = "nov26";
          }

          const tierToUnlock = autoTier || "pro"; 
          
          setRazorpayIdInputs(prev => ({ ...prev, [tierToUnlock]: paymentId }));
          setVerifyingTier(tierToUnlock);

          try {
            const token = await auth.currentUser?.getIdToken();
            // Hit server-side validation endpoint
            const response = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
              },
              body: JSON.stringify({ paymentId: paymentId.trim(), tier: tierToUnlock })
            });
            const data = await response.json();
            if (!response.ok) {
              throw new Error(data.error || "Redirect payment failed key verification.");
            }

            // Set verified tier and activate
            const updatedVerified = [...verifiedTiers];
            if (!updatedVerified.includes(tierToUnlock)) {
              updatedVerified.push(tierToUnlock);
            }
            setVerifiedTiers(updatedVerified);
            setSubscriptionTier(tierToUnlock);
            try {
              localStorage.setItem("ca_verified_tiers", JSON.stringify(updatedVerified));
              localStorage.setItem("ca_subscription_tier", tierToUnlock);
            } catch {}

            // Synchronize to Firestore securely using client-side SDK authenticated context
            if (currentUser) {
              const subRef = doc(db, "subscriptions", currentUser.uid);
              setDoc(subRef, {
                uid: currentUser.uid,
                verifiedTiers: updatedVerified,
                subscriptionTier: tierToUnlock,
                updatedAt: Date.now()
              }, { merge: true }).catch(err => {
                console.error("Failed to update redirect subscription in Firestore:", err);
              });
            }

            setVerifyingTier(null);
            
            try {
              const cleanUrl = window.location.pathname;
              window.history.replaceState({}, document.title, cleanUrl);
            } catch {}
            
            alert(`🎉 Payment Verified! Automatically unlocked the ${tierToUnlock.toUpperCase()} subscription tier.\nPayment ID: ${paymentId}\nVerified Amount: ₹${data.amount}`);

          } catch (verifyErr: any) {
            console.error("Automated backend verification failed for redirect:", verifyErr);
            setVerifyingTier(null);
            alert(`⚠️ Warning: Automatically detected Payment ID (${paymentId}) could not be verified by Razorpay secure handshake.\nError: ${verifyErr.message}`);
          }
        }
      } catch (err) {
        console.error("Error auto-verifying payment redirect:", err);
      }
    };
    checkRedirectPayment();
  }, []);

  const isFeatureUnlocked = (feature: "todo" | "velocity" | "streak" | "syllabus" | "pomodoro" | "analytics" | "study-plan" | "social") => {
    if (isAdmin) return true; // Super users and administrators bypass feature locks for full testing
    
    // Ensure the active tier is fully verified, otherwise fall back to the basic Free plan
    const effectiveTier = (subscriptionTier === "free" || verifiedTiers.includes(subscriptionTier)) 
      ? subscriptionTier 
      : "free";

    const activeConfig = plansConfig[effectiveTier];
    if (activeConfig) {
      return activeConfig.features.includes(feature);
    }
    // Fallback if not configured
    if (effectiveTier === "supreme" || effectiveTier === "nov26") return true;
    if (effectiveTier === "free") {
      return ["todo", "velocity", "streak", "syllabus"].includes(feature);
    }
    if (effectiveTier === "pro") {
      return ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics"].includes(feature);
    }
    if (effectiveTier === "elite") {
      return ["todo", "velocity", "streak", "syllabus", "pomodoro", "analytics", "study-plan"].includes(feature);
    }
    return false;
  };

  // ── INITIAL AUTH SETUP ─────────────────────────────────
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const isGoogleUser = firebaseUser.providerData.some(p => p.providerId === "google.com");
        if (!firebaseUser.emailVerified && !isGoogleUser) {
          const email = firebaseUser.email || "";
          signOut(auth).then(() => {
            setVerificationEmail(email);
            setCurrentUser(null);
            setAuthState("auth");
          }).catch((err) => {
            console.error("SignOut error for unverified user:", err);
            setVerificationEmail(email);
            setCurrentUser(null);
            setAuthState("auth");
          });
        } else {
          const usernameSol = firebaseUser.email ? firebaseUser.email.split("@")[0] : "user";
          
          let cachedProfile: { name?: string; photoURL?: string } | null = null;
          try {
            const cached = localStorage.getItem(`ca_user_profile:${firebaseUser.uid}`);
            if (cached) {
              cachedProfile = JSON.parse(cached);
            }
          } catch {}

          const finalName = cachedProfile?.name || firebaseUser.displayName || firebaseUser.email || "Student";
          const finalPhotoURL = cachedProfile?.photoURL !== undefined ? cachedProfile.photoURL : (firebaseUser.photoURL || "");

          // MED-01 FIX: Removed hardcoded UID pre-activation.
          // All subscription states are loaded from Firestore by the
          // subscription listener below — no client-side UID overrides.

          setCurrentUser({
            uid: firebaseUser.uid,
            name: finalName,
            username: usernameSol,
            email: firebaseUser.email || "",
            photoURL: finalPhotoURL
          });
          setAuthState("app");
        }
      } else {
        setCurrentUser(null);
        setAuthState("auth");
        // Clear cached/memory subscription states on logout to avoid leakage or cross-account pollution
        setVerifiedTiers(["free"]);
        setSubscriptionTier("free");
        try {
          localStorage.removeItem("ca_verified_tiers");
          localStorage.setItem("ca_subscription_tier", "free");
        } catch {}
      }
    });
    return () => unsubscribe();
  }, []);

  // Set default state or load from storage
  useEffect(() => {
    if (!currentUser) return;

    // Default the active tab to the home page (overview dashboard) for all users upon login
    setActiveTab("overview");

    try {
      const localData = localStorage.getItem(`ca_tracker:${currentUser.uid}`);
      if (localData) {
        const parsed = JSON.parse(localData);
        const fresh = buildInit();
        const mergedOrder = { ...fresh.chapterOrder, ...parsed.chapterOrder };
        const mergedNames = { ...fresh.chapterNames, ...parsed.chapterNames };
        setSt({
          ...parsed,
          chapterOrder: mergedOrder,
          chapterNames: mergedNames,
          topicData: parsed.topicData || {}
        });
      } else {
        setSt(buildInit());
      }

      // Load streaks
      const savedStreak = localStorage.getItem(`cafinal_streak:${currentUser.username}`);
      if (savedStreak) {
        const parsed = JSON.parse(savedStreak);
        setStreakActive(parsed.current || 0);
      } else {
        setStreakActive(0);
      }

      // Load custom efficiency map
      const savedEff = localStorage.getItem(`ca_eff:${currentUser.uid}`);
      if (savedEff) {
        setEfficiencyMap(JSON.parse(savedEff));
      }

      // Check first-time tutorial status
      const tutorialShown = localStorage.getItem(`cafinal_tutorial_shown:${currentUser.uid}`);
      if (!tutorialShown) {
        setShowTutorial(true);
      }
    } catch {
      setSt(buildInit());
    }
  }, [currentUser]);

  // Real-time synchronization of subscription status
  useEffect(() => {
    if (!currentUser) return;

    const subRef = doc(db, "subscriptions", currentUser.uid);
    const unsub = onSnapshot(subRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data) {
          if (Array.isArray(data.verifiedTiers)) {
            setVerifiedTiers(data.verifiedTiers);
            try {
              localStorage.setItem("ca_verified_tiers", JSON.stringify(data.verifiedTiers));
            } catch {}
          }
          if (data.subscriptionTier && ["free", "pro", "elite", "supreme", "nov26"].includes(data.subscriptionTier)) {
            setSubscriptionTier(data.subscriptionTier);
            try {
              localStorage.setItem("ca_subscription_tier", data.subscriptionTier);
            } catch {}
          }
        }
      } else {
        // Fall back to clean default subscription states in local cache
        setVerifiedTiers(["free"]);
        setSubscriptionTier("free");
      }
    }, (err) => {
      console.error("Firestore listening to user subscription failed:", err);
    });

    return () => unsub();
  }, [currentUser]);

  // MED-01 / HIGH-04 FIX:
  // The client-side seeding useEffect that wrote subscription documents
  // directly to Firestore (using hardcoded UIDs and an email-string admin check)
  // has been removed. Plan seeding is now done exclusively through the
  // server-side /api/admin/seed-target-plans endpoint, which:
  //   - Requires a valid admin token (custom claim verified)
  //   - Accepts target UIDs via the request body (not hardcoded)
  //   - Uses the Firebase Admin SDK (bypasses client Firestore rules safely)

  const handleUpdateEfficiency = useCallback((dateStr: string, score: number) => {
    setEfficiencyMap((prev) => {
      const next = { ...prev, [dateStr]: score };
      if (currentUser) {
        try {
          localStorage.setItem(`ca_eff:${currentUser.uid}`, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  }, [currentUser]);

  // Debounced auto-save triggers
  const saveTimer = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (!st || !currentUser) return;
    setSaving(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);

    saveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(`ca_tracker:${currentUser.uid}`, JSON.stringify(st));
        setSaving(false);
      } catch {}
    }, 1000);

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [st, currentUser]);

  // Handle active streak counting on progression edits
  const triggerStreakVerification = useCallback(() => {
    if (!currentUser) return;
    if (!isFeatureUnlocked("streak")) return;
    const today = todayStr();
    try {
      const entry = localStorage.getItem(`cafinal_streak:${currentUser.username}`) || "{}";
      const parsed = JSON.parse(entry);
      if (parsed.lastDate === today) return;

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = yesterday.toISOString().slice(0, 10);

      const newStreak = parsed.lastDate === yStr ? (parsed.current || 0) + 1 : 1;
      const longest = Math.max(newStreak, parsed.longest || 0);
      const updated = { current: newStreak, longest, lastDate: today, activeDays: [...(parsed.activeDays || []), today] };
      
      localStorage.setItem(`cafinal_streak:${currentUser.username}`, JSON.stringify(updated));
      setStreakActive(newStreak);
    } catch {}
  }, [currentUser, isFeatureUnlocked]);

  // ── CORE UTILS ─────────────────────────────────────────
  const getTopic = (id: string) => {
    return st?.topicData?.[id] || { status: "pending", priority: "medium", note: "" };
  };

  const setTopic = (id: string, patch: any) => {
    setSt((prev: any) => {
      const original = prev?.topicData?.[id] || { status: "pending", priority: "medium", note: "" };
      const updatedTopic = { ...original, ...patch, lastStudied: Date.now() };
      
      // trigger streak recording
      triggerStreakVerification();

      return {
        ...prev,
        topicData: {
          ...prev.topicData,
          [id]: updatedTopic
        }
      };
    });
  };

  const getOrder = (sKey: string) => {
    return st?.chapterOrder?.[sKey] || [];
  };

  const addChapter = (sKey: string, name: string) => {
    if (!name.trim()) return;
    const chId = uid();
    setSt((prev: any) => {
      const order = prev.chapterOrder[sKey] || [];
      return {
        ...prev,
        chapterNames: { ...prev.chapterNames, [chId]: name.trim() },
        chapterOrder: { ...prev.chapterOrder, [sKey]: [...order, chId] }
      };
    });
  };

  const deleteChapter = (sKey: string, id: string) => {
    setSt((prev: any) => {
      const updatedOrder = (prev.chapterOrder[sKey] || []).filter((x: string) => x !== id);
      const updatedNames = { ...prev.chapterNames };
      delete updatedNames[id];
      const updatedTopics = { ...prev.topicData };
      delete updatedTopics[id];

      return {
        ...prev,
        chapterNames: updatedNames,
        chapterOrder: { ...prev.chapterOrder, [sKey]: updatedOrder },
        topicData: updatedTopics
      };
    });
  };

  const moveChapter = (sKey: string, index: number, direction: number) => {
    setSt((prev: any) => {
      const order = [...(prev.chapterOrder[sKey] || [])];
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= order.length) return prev;
      
      // Swap chapters
      [order[index], order[nextIdx]] = [order[nextIdx], order[index]];

      return {
        ...prev,
        chapterOrder: {
          ...prev.chapterOrder,
          [sKey]: order
        }
      };
    });
  };

  // Compute calculated metrics per subject
  const getSubjectMetrics = (subject: SubjectDef) => {
    const ids = subject.sets 
      ? subject.sets.flatMap(set => getOrder(`${subject.id}_${set.id}`))
      : getOrder(subject.id);

    const total = ids.length;
    const done = ids.filter(id => getTopic(id).status === "done").length;
    const progress = ids.filter(id => getTopic(id).status === "inprogress").length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    return { total, done, progress, percent, ids };
  };

  const allActiveChapterIds = useMemo(() => {
    if (!st) return [];
    return SUBJECT_DEFS.flatMap(s => {
      return s.sets 
        ? s.sets.flatMap(set => getOrder(`${s.id}_${set.id}`))
        : getOrder(s.id);
    });
  }, [st]);

  const overallProgress = useMemo(() => {
    if (allActiveChapterIds.length === 0) return { percent: 0, done: 0, total: 0 };
    const done = allActiveChapterIds.filter(id => getTopic(id).status === "done").length;
    const progress = allActiveChapterIds.filter(id => getTopic(id).status === "inprogress").length;
    const percent = Math.round((done / allActiveChapterIds.length) * 100);
    return { percent, done, total: allActiveChapterIds.length, progress };
  }, [allActiveChapterIds, st]);

  const totalHoursStudied = useMemo(() => {
    let seconds = 0;
    allActiveChapterIds.forEach(id => {
      seconds += (st?.topicData?.[id]?.timeStudied || 0);
    });
    return Math.round((seconds / 3600) * 10) / 10;
  }, [allActiveChapterIds, st]);

  // Confetti on milestoner trigger
  useEffect(() => {
    if (overallProgress.percent === 100 && overallProgress.total > 0) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 8000);
      return () => clearTimeout(timer);
    }
  }, [overallProgress.percent]);

  // Double check keyboard triggers
  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const k = e.key.toLowerCase();
      if (k === "h") {
        setShowShortcuts(prev => !prev);
      } else if (k === "c") {
        setCompactView(prev => !prev);
      } else if (k === "f") {
        setShowSearchDrawer(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, []);

  // ── CORE LOG STUDY TIME INCREMENTER ──────────────────────
  const handleStudyTimeLogged = (chapterId: string, secondsSeconds: number) => {
    const original = getTopic(chapterId);
    const existing = original.timeStudied || 0;
    setTopic(chapterId, { timeStudied: existing + secondsSeconds });

    // increment current day's real study hours
    const today = todayStr();
    try {
      const stored = localStorage.getItem(`ca_todo:${currentUser?.uid}:${today}`);
      const parsed = stored ? JSON.parse(stored) : { targetHours: 0, tasks: [] };
      // append studied hours dynamically to dashboard indicators or current tasks
      if (parsed.tasks && parsed.tasks.length > 0) {
        parsed.tasks[0].hours = (parsed.tasks[0].hours || 0) + (secondsSeconds / 3600);
        localStorage.setItem(`ca_todo:${currentUser?.uid}:${today}`, JSON.stringify(parsed));
      }
    } catch {}
  };

  // ── AI PLAN DISTRIBUTOR ──────────────────────────────────
  const triggerAIScheduler = async () => {
    if (!currentUser) return;
    setAiGenerating(true);

    let pending = allActiveChapterIds.map(id => {
      const state = getTopic(id);
      const subjectId = id.includes("_") ? id.split("_")[0] : "fr";
      return {
        id,
        name: st.chapterNames[id] || "Untitled",
        status: state.status,
        priority: state.priority || "medium",
        subjectId
      };
    }).filter(c => c.status !== "done");

    // Filter pending based on selected planner subjects (if selection is customized)
    if (plannerSubjects.length > 0) {
      pending = pending.filter(ch => plannerSubjects.includes(ch.subjectId));
    }

    try {
      const res = await fetch("/api/generate-study-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examDate,
          remainingChapters: pending,
          customPreferences: plannerCustomPrefs,
          selectedSubjectIds: plannerSubjects,
          studyStyle: plannerStyle
        })
      });

      if (!res.ok) throw new Error("Gemini AI API scheduler error");
      const data = await res.json();
      
      if (data.studyPlan && Array.isArray(data.studyPlan)) {
        setSt((prev: any) => ({
          ...prev,
          studyPlan: data.studyPlan
        }));
        
        // Show celebrate confetti splash on smart plan load!
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
      }
    } catch (e) {
      console.warn("Generating Plan via server failed. Initializing manual high-fidelity spacing optimizer.", e);
      // Fallback manual high-fidelity scheduler
      const manualPlan: StudyPlanItem[] = [];
      const today = new Date();
      
      pending.forEach((ch, idx) => {
        const delta = Math.floor(idx / 2); // 2 chapters per day
        const slotDate = new Date();
        slotDate.setDate(today.getDate() + delta);
        const slotStr = slotDate.toISOString().slice(0, 10);
        
        manualPlan.push({
          date: slotStr,
          subjectId: ch.subjectId,
          chapterId: ch.id,
          chapterName: ch.name,
          revisionType: "Initial"
        });
      });

      setSt((prev: any) => ({
        ...prev,
        studyPlan: manualPlan
      }));
    } finally {
      setAiGenerating(false);
    }
  };

  // ── ACCOUNTING LOGIN ─────────────────────────────────────
  const authGo = async (type: "login" | "register") => {
    if (!un.trim() || !pw.trim()) {
      setAuthError("Please fill in credentials.");
      return;
    }
    setAuthError("");
    setSaving(true);

    try {
      if (type === "register") {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, un.trim().toLowerCase(), pw.trim());
          const firebaseUser = userCredential.user;
          
          if (displayName.trim()) {
            await updateProfile(firebaseUser, {
              displayName: displayName.trim()
            });
          }
          
          // Send verification email
          await sendEmailVerification(firebaseUser);
          
          // Force sign out immediately to avoid automatic sign-in
          await signOut(auth);
          
          // Display verification screen
          setVerificationEmail(un.trim().toLowerCase());
        } catch (error: any) {
          console.error("Signup error:", error);
          const errorMsg = error.message || "";
          if (error.code === "auth/email-already-in-use" || errorMsg.includes("email-already-in-use")) {
            setAuthError("Firebase: Error (auth/email-already-in-use).");
          } else if (error.code === "auth/invalid-email" || errorMsg.includes("invalid-email")) {
            setAuthError("Firebase: Error (auth/invalid-email).");
          } else if (error.code === "auth/weak-password" || errorMsg.includes("weak-password")) {
            setAuthError("Firebase: Error (auth/weak-password).");
          } else {
            setAuthError(error.message || "Registration failed.");
          }
        }
      } else {
        try {
          await signInWithEmailAndPassword(auth, un.trim().toLowerCase(), pw.trim());
        } catch (error: any) {
          console.error("Signin error:", error);
          const errorMsg = error.message || "";
          if (error.code === "auth/invalid-email" || errorMsg.includes("invalid-email")) {
            setAuthError("Firebase: Error (auth/invalid-email).");
          } else {
            // Show specifically the requested user-friendly incorrect error for invalid credentials
            setAuthError("Email or password is incorrect");
          }
        }
      }
    } catch (err: any) {
      setAuthError("An error occurred during authentication.");
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setSaving(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Google sign-in error:", error);
      if (error.code === "auth/popup-closed-by-user") {
        setAuthError("Google Sign-In popup closed before completion.");
      } else if (error.code === "auth/unauthorized-domain") {
        const domain = window.location.hostname;
        setAuthError(`Domain unauthorized! Please add '${domain}' to your Authorized Domains in the Firebase Console (Authentication > Settings).`);
      } else if (error.code === "auth/operation-not-allowed") {
        setAuthError("Google Sign-In provider is not enabled in your Firebase project. Please enable Google under Authentication > Sign-in method in the Firebase Console.");
      } else {
        setAuthError(error.message || "Google Sign-In failed. Ensure Google is enabled in your Firebase console.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUn("");
      setPw("");
    } catch (error) {
      console.error("Signout error:", error);
    }
  };

  if (authState === "checking") {
    return (
      <ThemeContext.Provider value={{ darkMode, toggleDark, themeColor, setThemeColor }}>
        <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 text-stone-900 dark:bg-zinc-950 dark:text-stone-50 transition-colors">
          <div className="text-3xl animate-bounce mb-3">📚</div>
          <div className="w-6 h-6 border-2 border-amber-600 border-t-transparent rounded-full animate-spin mb-2" />
          <span className="text-xs font-bold font-mono tracking-wider text-stone-400">Loading Tracker...</span>
        </div>
      </ThemeContext.Provider>
    );
  }

  if (verificationEmail) {
    return (
      <ThemeContext.Provider value={{ darkMode, toggleDark, themeColor, setThemeColor }}>
        <div className="min-h-screen flex flex-col items-center justify-center bg-stone-100 dark:bg-zinc-950 p-4 transition-colors">
          <div className="absolute top-4 right-4"><DarkToggle /></div>
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xl transition-all">
            <div className="text-center space-y-4 mb-6">
              <span className="text-4xl text-center block">✉️</span>
              <h2 className="text-xl font-extrabold text-stone-900 dark:text-amber-400 font-sans tracking-tight">Verify Your Email</h2>
              <p className="text-xs text-stone-600 dark:text-zinc-300 leading-relaxed px-1">
                We have sent you a verification email to <span className="font-bold text-amber-600 dark:text-amber-400">{verificationEmail}</span>. Please verify it and log in.
              </p>
            </div>

            <button
              onClick={() => {
                setVerificationEmail(null);
                setAuthState("auth");
              }}
              className="w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl bg-amber-600 hover:bg-amber-700 text-stone-50 border-none flex justify-center items-center gap-1.5 shadow-lg shadow-amber-500/10 cursor-pointer"
            >
              Login
            </button>
          </div>
        </div>
      </ThemeContext.Provider>
    );
  }

  // ── AUTH PANEL UI ──────────────────────────────────────
  if (authState === "auth") {
    return (
      <ThemeContext.Provider value={{ darkMode, toggleDark, themeColor, setThemeColor }}>
        <div className="min-h-screen flex flex-col items-center justify-center bg-stone-100 dark:bg-zinc-950 p-4 transition-colors">
          <div className="absolute top-4 right-4"><DarkToggle /></div>
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xl transition-all">
          <div className="text-center space-y-2 mb-6">
            <span className="text-4xl">🎓</span>
            <h2 className="text-xl font-extrabold text-stone-900 dark:text-amber-400 font-sans tracking-tight">VYUH Study Tracker for CA students</h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 max-w-xs mx-auto">
              Prepared by <span className="font-semibold text-amber-600">CA Avishi Gupta</span>. Dynamic spacing algorithms, Pomodoro logs, and global coverage metrics.
            </p>
          </div>

          <div className="flex bg-stone-100 dark:bg-zinc-800 p-0.5 rounded-xl text-xs font-bold uppercase overflow-hidden mb-4 border dark:border-zinc-700">
            <button 
              onClick={() => setIsRegister(false)} 
              className={`flex-1 py-1.5 rounded transition ${!isRegister ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-zinc-900" : "text-stone-550 dark:text-zinc-500"}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => setIsRegister(true)} 
              className={`flex-1 py-1.5 rounded transition ${isRegister ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-zinc-900" : "text-stone-550 dark:text-zinc-500"}`}
            >
              Create
            </button>
          </div>

          <div className="space-y-3">
            {isRegister && (
              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-stone-400 block mb-1">Your Display Name</label>
                <input 
                  value={displayName} 
                  onChange={(e) => setDisplayName(e.target.value)} 
                  placeholder="e.g. Priya Sharma" 
                  className="w-full text-xs px-3 py-2 border rounded-xl bg-stone-50 dark:bg-zinc-800 dark:border-zinc-750 outline-none text-black dark:text-white placeholder-stone-400 dark:placeholder-zinc-500" 
                />
              </div>
            )}
            <div>
              <label className="text-[10px] uppercase font-bold tracking-wider text-stone-400 block mb-1">Email Address</label>
              <input 
                type="email"
                value={un} 
                onChange={(e) => setUn(e.target.value)} 
                placeholder="e.g. priya@example.com" 
                className="w-full text-xs px-3 py-2 border rounded-xl bg-stone-50 dark:bg-zinc-800 dark:border-zinc-750 outline-none text-black dark:text-white placeholder-stone-400 dark:placeholder-zinc-500" 
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold tracking-wider text-stone-400 block mb-1">Password</label>
              <input 
                type="password"
                value={pw} 
                onChange={(e) => setPw(e.target.value)} 
                placeholder="Enter password" 
                className="w-full text-xs px-3 py-2 border rounded-xl bg-stone-50 dark:bg-zinc-800 dark:border-zinc-750 outline-none text-stone-900 dark:text-stone-50 placeholder-stone-400 dark:placeholder-zinc-500" 
              />
            </div>

            {authError && <p className="text-[11px] text-red-650 bg-red-100/30 p-2 rounded-xl text-center font-semibold">{authError}</p>}

            <button 
              onClick={() => authGo(isRegister ? "register" : "login")}
              className="w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl bg-amber-600 hover:bg-amber-700 text-stone-50 border-none flex justify-center items-center gap-1.5 shadow-lg shadow-amber-500/10 cursor-pointer mt-2"
            >
              {isRegister ? "Start Customizing" : "Log In"}
            </button>

            <div className="relative my-3 flex py-1 items-center">
              <div className="flex-grow border-t border-stone-200 dark:border-zinc-800"></div>
              <span className="flex-shrink mx-3 text-[10px] text-stone-400 dark:text-zinc-500 font-bold uppercase">or</span>
              <div className="flex-grow border-t border-stone-200 dark:border-zinc-800"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 font-bold text-xs rounded-xl flex items-center justify-center gap-2 border border-stone-200 dark:border-zinc-800 hover:bg-stone-50 dark:hover:bg-zinc-850 text-stone-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 cursor-pointer shadow-xs transition"
            >
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  style={{ fill: "#4285F4" }}
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  style={{ fill: "#34A853" }}
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  style={{ fill: "#FBBC05" }}
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  style={{ fill: "#EA4335" }}
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
      </ThemeContext.Provider>
    );
  }

  // ── DYNAMIC CALCULATIONS ───────────────────────────────
  const selectedSubject = selectedSubjectId ? SUBJECT_DEFS.find(s => s.id === selectedSubjectId) : null;
  const daysLeft = getDaysTo(examDate);

  // Filter components inside subject view
  const filteredChaptersInSelectedSubject = (() => {
    if (!selectedSubject) return [];
    
    // Resolve chapters
    const list: { id: string; name: string; setKey: string }[] = [];
    if (selectedSubject.sets) {
      selectedSubject.sets.forEach(set => {
        const key = `${selectedSubject.id}_${set.id}`;
        getOrder(key).forEach(id => {
          list.push({ id, name: st?.chapterNames?.[id] || "", setKey: key });
        });
      });
    } else {
      getOrder(selectedSubject.id).forEach(id => {
        list.push({ id, name: st?.chapterNames?.[id] || "", setKey: selectedSubject.id });
      });
    }

    return list.filter(ch => {
      const matchesSearch = ch.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      const topicState = getTopic(ch.id);

      // Completion filter
      if (filterCompletion !== "all") {
        const currentStatus = topicState.status || "notstarted";
        if (currentStatus !== filterCompletion) return false;
      }

      // Class attended filter
      if (filterClassAttended !== "all") {
        const attendedValue = !!topicState.classAttended;
        if (filterClassAttended === "attended" && !attendedValue) return false;
        if (filterClassAttended === "not_attended" && attendedValue) return false;
      }

      return true;
    });
  })();

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDark, themeColor, setThemeColor }}>
      <div className={`min-h-screen ${T.page} transition-colors pb-10`}>
      {showConfetti && <ConfettiRain />}

      {/* ── LEFT SIDE NAVIGATION PANEL (DRAWER) ──────────── */}
      <AnimatePresence>
        {isSideMenuOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs cursor-pointer"
              onClick={() => setIsSideMenuOpen(false)}
            />

            {/* Sidebar drawer content */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-zinc-900 border-r border-stone-200 dark:border-zinc-800 shadow-2xl flex flex-col justify-between overflow-hidden"
            >
              <div className="flex-1 flex flex-col overflow-y-auto">
                {/* Header of Drawer */}
                <div className="p-4 border-b border-stone-200 dark:border-zinc-800 flex justify-between items-center bg-stone-50 dark:bg-zinc-950/20">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🎓</span>
                    <div>
                      <h2 className="text-sm font-extrabold text-[#818cf8] tracking-tight">VYUH Study Tracker</h2>
                      <p className="text-[9px] text-stone-400 font-medium">CA Exam Companion</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsSideMenuOpen(false)}
                    className="p-1.5 hover:bg-stone-200 dark:hover:bg-zinc-800 rounded-lg text-stone-500 dark:text-zinc-400 cursor-pointer border border-stone-200/50 dark:border-zinc-700/50 transition-all active:scale-95 flex items-center justify-center bg-transparent"
                    title="Close menu"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Vertical Tabs stack */}
                <div className="p-4 space-y-2 flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-stone-400 dark:text-zinc-500 font-bold mb-2 px-1">
                    Study Modules & Navigation
                  </div>
                  {[
                    { id: "overview", label: "🏠 Overview" },
                    { id: "subjects", label: "📚 Syllabus" },
                    { id: "study-plan", label: "📅 Spaced planner" },
                    { id: "analytics", label: "📊 Analytics" },
                    { id: "links", label: "🔗 Links" },
                    { id: "social", label: "👥 Social Hub" },
                    ...(isAdmin
                      ? [{ id: "admin", label: "🛡️ Admin Panel" }]
                      : [{ id: "support", label: "💬 Help Desk" }]),
                    { id: "profile", label: "🎓 Student Profile" }
                  ].map((tab) => {
                    const isSelected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id as any);
                          setSelectedSubjectId(null);
                          setIsSideMenuOpen(false); // Close drawer after selection
                        }}
                        className={`w-full text-left py-2.5 px-3.5 rounded-xl flex items-center justify-between font-bold text-xs uppercase tracking-normal transition-all duration-150 border cursor-pointer active:scale-98 ${
                          isSelected
                            ? "bg-indigo-650/10 text-indigo-650 border-indigo-500/20 dark:bg-zinc-800 dark:text-indigo-400 dark:border-zinc-750 font-extrabold"
                            : "bg-transparent text-stone-600 dark:text-zinc-400 border-transparent hover:text-stone-850 dark:hover:text-zinc-200 hover:bg-stone-100/50 dark:hover:bg-zinc-850/50"
                        }`}
                      >
                        <span>{tab.label}</span>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-650 dark:bg-indigo-400" />}
                      </button>
                    );
                  })}
                  
                  {/* Upgrade Plans drawer button integration */}
                  <div className="pt-3.5 mt-2.5 border-t border-stone-200 dark:border-zinc-800">
                    <button
                      onClick={() => {
                        setShowPlansModal(true);
                        setIsSideMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-indigo-650 hover:from-amber-600 hover:to-indigo-700 text-stone-50 rounded-xl transition-all font-black text-xs uppercase tracking-wider cursor-pointer shadow-md active:scale-95 border-none"
                    >
                      <Sparkles size={12} className="text-amber-300 animate-pulse shrink-0" />
                      <span>Upgrade / See Plans</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sidebar Footer containing Streak, Target Date countdown or Profile */}
              {currentUser && (
                <div className="p-4 border-t border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950/20 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center bg-stone-200 dark:bg-zinc-800 text-base select-none overflow-hidden">
                      {currentUser.photoURL && currentUser.photoURL.startsWith("http") ? (
                        <img
                          src={currentUser.photoURL}
                          alt="profile"
                          className="w-full h-full object-cover rounded-full"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        currentUser.photoURL || "🎓"
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-stone-800 dark:text-neutral-50 truncate max-w-[160px]">
                        @{currentUser.username || "student"}
                      </div>
                      <div className="text-[10px] text-[#818cf8] font-bold">
                        🔥 {streakActive} Days Streak
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-stone-400 dark:text-zinc-500 font-bold bg-white dark:bg-zinc-900 border border-stone-100 dark:border-zinc-800/80 p-2 rounded-lg flex flex-col gap-1">
                    <div className="flex justify-between">
                      <span>Exam Target:</span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">{fmtDate(examDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Days Remaining:</span>
                      <span className="text-rose-500 font-extrabold">{getDaysTo(examDate)} Days</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── GLOBAL STICKY HEADER ───────────────────────────── */}
      <nav className={`border-b ${T.header} sticky top-0 z-40 px-4 py-2.5 transition-all`}>
        <div className="max-w-full mx-auto px-2 sm:px-6 md:px-10 lg:px-12 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2">
            {currentUser && (
              <button
                onClick={() => setIsSideMenuOpen(true)}
                className="p-1.5 hover:bg-stone-100 dark:hover:bg-zinc-850 rounded-lg text-stone-600 dark:text-zinc-300 border border-stone-200 dark:border-zinc-800 transition-all cursor-pointer flex items-center justify-center relative active:scale-95 bg-white dark:bg-zinc-900"
                title="Open Navigation Menu"
              >
                <Menu size={16} />
              </button>
            )}
            <span className="text-xl">📚</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold font-sans tracking-tight">VYUH Study Tracker for CA students</h1>
                {saving ? (
                  <span className="text-[9px] text-amber-600 font-bold tracking-wider uppercase animate-pulse">Saving...</span>
                ) : (
                  <span className="text-[9px] text-emerald-600 font-bold tracking-wider uppercase">Saved</span>
                )}
              </div>
              <p className="text-[10px] text-stone-400 dark:text-zinc-500 font-medium">Prepared by CA Avishi Gupta</p>
            </div>
          </div>

          <div className="flex items-center gap-2 select-none flex-wrap justify-center sm:justify-end">
            {currentUser && (
              <button 
                onClick={() => { setActiveTab("overview"); setSelectedSubjectId(null); }}
                className={`p-1.5 border hover:bg-stone-100 dark:hover:bg-zinc-850 rounded-lg cursor-pointer transition-all active:scale-95 flex items-center justify-center bg-transparent ${
                  activeTab === "overview"
                    ? "text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-zinc-700 bg-indigo-500/5 dark:bg-zinc-800/40"
                    : "text-stone-500 dark:text-zinc-400 border-stone-200 dark:border-zinc-800"
                }`}
                title="Go to Home Overview"
              >
                <Home size={16} />
              </button>
            )}
            <span 
              onClick={() => { setShowTutorial(true); }}
              className="p-1.5 border hover:bg-stone-100 dark:hover:bg-zinc-850 rounded-lg cursor-pointer text-stone-400 dark:text-zinc-400"
              title="Review Interactive Tutorial & Tour"
            >
              <HelpCircle size={16} />
            </span>
            <span 
              onClick={() => { setShowSearchDrawer(true); }}
              className="p-1.5 border hover:bg-stone-100 dark:hover:bg-zinc-850 rounded-lg cursor-pointer text-stone-400 dark:text-zinc-400"
              title="Global search across all notes files"
            >
              <Search size={16} />
            </span>
            {isAdmin && (
              <button
                onClick={() => { setActiveTab("admin"); setSelectedSubjectId(null); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all font-black text-[10px] uppercase tracking-wider cursor-pointer shadow-xs active:scale-95 whitespace-nowrap border ${
                  activeTab === "admin"
                    ? "bg-indigo-600 text-white border-indigo-700"
                    : "bg-red-500/10 dark:bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 dark:border-red-400/30 hover:bg-red-500/25"
                }`}
              >
                <ShieldAlert size={11} className={activeTab === "admin" ? "" : "animate-pulse"} />
                <span>Admin Panel</span>
              </button>
            )}
            <DarkToggle />
            {/* Clickable Profile Avatar Icon */}
            {currentUser && (
              <button
                onClick={() => { setActiveTab("profile"); setSelectedSubjectId(null); }}
                className={`p-0.5 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-all overflow-hidden border ${
                  activeTab === "profile"
                    ? "border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-500/20 dark:ring-indigo-400/20 scale-105"
                    : "border-stone-250 dark:border-zinc-800 hover:border-stone-400 dark:hover:border-zinc-650 bg-stone-50 dark:bg-zinc-950/40"
                }`}
                title="My Student Profile & Badges"
              >
                {currentUser.photoURL && currentUser.photoURL.startsWith("http") ? (
                  <img
                    src={currentUser.photoURL}
                    alt="profile"
                    className="w-full h-full object-cover rounded-full"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-base select-none">
                    {currentUser.photoURL || "🎓"}
                  </span>
                )}
              </button>
            )}
            <button 
              onClick={handleSignOut}
              className="flex items-center gap-1 bg-transparent border-none text-red-500 hover:text-red-400 cursor-pointer font-bold text-xs"
            >
              <LogOut size={14} /> Exit
            </button>
          </div>
        </div>
      </nav>

      {/* ── CORE RESPONSIVE INNER WORKSPACE ───────────────── */}
      <main className="max-w-full mx-auto px-4 sm:px-8 md:px-12 lg:px-16 py-6 space-y-6">
        
        {/* 👋 Welcome Banner with @username tag and premium tier switcher */}
        <div className={`p-5 rounded-2xl border ${T.card} flex flex-col md:flex-row gap-5 justify-between items-start md:items-center bg-gradient-to-r from-amber-500/5 via-indigo-500/5 to-purple-500/5 border-stone-200 dark:border-zinc-800`}>
          <div className="space-y-1.5 md:max-w-lg w-full">
            {isEditingName ? (
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!tempName.trim()) return;
                  try {
                    const cleanName = tempName.trim();
                    if (auth.currentUser) {
                      await updateProfile(auth.currentUser, {
                        displayName: cleanName
                      });
                    }
                    if (currentUser) {
                      const cached = localStorage.getItem(`ca_user_profile:${currentUser.uid}`) || "{}";
                      const parsed = JSON.parse(cached);
                      localStorage.setItem(`ca_user_profile:${currentUser.uid}`, JSON.stringify({
                        ...parsed,
                        name: cleanName
                      }));
                    }
                    setCurrentUser((prev) => prev ? { ...prev, name: cleanName } : null);
                    setIsEditingName(false);
                  } catch (err) {
                    console.error("Failed to update display name", err);
                  }
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  className="px-2.5 py-1 text-xs outline-none border rounded-lg bg-white dark:bg-zinc-800 border-stone-200 dark:border-zinc-750 text-stone-900 dark:text-white font-medium"
                  placeholder="Enter display name"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-stone-700 dark:text-zinc-300 rounded-lg text-xs cursor-pointer border border-stone-200 dark:border-zinc-700"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <h3 className="text-sm md:text-base font-extrabold text-stone-900 dark:text-neutral-50 flex items-center gap-2 flex-wrap">
                <span>👋 Welcome back,</span>
                <span className="font-extrabold text-stone-900 dark:text-white underline decoration-dashed decoration-indigo-400 decoration-2 underline-offset-4">
                  {currentUser?.name || "Student"}
                </span>
                <span className="text-indigo-600 dark:text-indigo-400 font-extrabold px-2.5 py-0.5 bg-indigo-500/10 dark:bg-zinc-800/80 rounded-xl tracking-tight text-[10px] border border-indigo-500/20 dark:border-zinc-700/50">
                  @{currentUser?.username || "student"}
                </span>
                <button
                  onClick={() => {
                    setTempName(currentUser?.name || "");
                    setIsEditingName(true);
                  }}
                  className="text-[10px] hover:underline text-indigo-600 dark:text-indigo-400 font-extrabold cursor-pointer ml-1.5 inline-flex items-center gap-1 hover:opacity-85"
                >
                  ✏️ Edit Name
                </button>
              </h3>
            )}
            <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
              Track your syllabus with high focus. Complete your daily targets and study sessions.
            </p>
            {isAdmin && (
              <div className="flex gap-2 items-center text-[10px] mt-1 pt-0.5">
                <span className="text-stone-400 dark:text-zinc-500">Want to test lock/verification screens?</span>
                <button 
                  onClick={handleResetVerifiedTiers}
                  className="text-stone-500 hover:text-stone-600 dark:text-zinc-400 dark:hover:text-zinc-300 font-extrabold underline cursor-pointer bg-transparent border-none p-0 text-[10px]"
                  style={{ color: "#b26d6d" }}
                >
                  Reset Locked State & Cache
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-2 items-center flex-wrap shrink-0">
            <span className="text-[10px] uppercase font-black tracking-wider text-stone-400 dark:text-zinc-500">Active Tier:</span>
            <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 dark:border-zinc-700/50 shadow-xs">
              {subscriptionTier.toUpperCase()}
            </span>
          </div>
        </div>

        {/* 🏆 HERO METRICS BANNER ─────────────────────────── */}
        <div 
          className="border border-indigo-950/20 text-white rounded-2xl p-5 relative overflow-hidden flex flex-col md:flex-row gap-4 justify-between items-stretch shadow-md bg-[#00004c] dark:bg-slate-900 border-slate-200 dark:border-slate-800"
        >
          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold tracking-widest text-[#818cf8] uppercase block">Nov '26 Target Countdown</span>
              <h2 className="text-xl md:text-2xl font-black tracking-tight leading-none">
                Exam target date: <span className="text-[#818cf8]">{fmtDate(examDate)}</span>
              </h2>
              <div className="flex items-center gap-2 select-all pt-1">
                <span className="text-xs text-slate-400">Change attempt calendar date:</span>
                <select 
                  value={examDate} 
                  onChange={(e) => { handleUpdateExamDate(e.target.value); }}
                  className="bg-slate-800 border-none text-xs text-[#818cf8] font-bold rounded-lg px-2 py-1 outline-none"
                >
                  {EXAM_OPTIONS.map(opt => <option key={opt.date} value={opt.date}>{opt.label}</option>)}
                </select>
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-rose-500">{daysLeft}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Days remaining</span>
            </div>
          </div>

          <div className="flex gap-4 items-center self-center md:self-end pr-2 flex-wrap">
            {/* Active Streaker */}
            <div className={`bg-slate-800/80 border border-slate-750 rounded-2xl p-3 text-center min-w-[100px] relative transition-all ${!isFeatureUnlocked("streak") ? "opacity-75 hover:opacity-100 cursor-pointer" : ""}`} onClick={() => {!isFeatureUnlocked("streak") && setShowPlansModal(true)}}>
              {!isFeatureUnlocked("streak") ? (
                <>
                  <span className="text-xl">🔒</span>
                  <span className="text-xs font-bold text-slate-400 block mt-1 leading-none">Locked</span>
                  <span className="text-[9px] tracking-wider text-slate-500 font-bold uppercase mt-1 block">Streaks</span>
                </>
              ) : (
                <>
                  <span className="text-2xl">🔥</span>
                  <span className="text-xl font-bold text-orange-400 block leading-none mt-1">{streakActive} Days</span>
                  <span className="text-[9px] tracking-wider text-slate-500 font-bold uppercase mt-1">Streaks</span>
                </>
              )}
            </div>

            {/* Circular milestone ring */}
            <div className="flex items-center gap-3 bg-slate-800/80 p-3 rounded-2xl border border-slate-750">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="28" cy="28" r="23" className="stroke-slate-800 fill-none" strokeWidth="4" />
                  <circle 
                    cx="28" 
                    cy="28" 
                    r="23" 
                    className="stroke-[#818cf8] fill-none transition-all" 
                    strokeWidth="4"
                    style={{
                      strokeDasharray: 2 * Math.PI * 23,
                      strokeDashoffset: (2 * Math.PI * 23) - (overallProgress.percent / 100) * (2 * Math.PI * 23)
                    }}
                  />
                </svg>
                <span className="absolute text-xs font-extrabold text-[#818cf8]">{overallProgress.percent}%</span>
              </div>
              <div>
                <span className="text-xs font-bold block">Overall Plan</span>
                <span className="text-[10px] text-slate-400 block">{overallProgress.done} of {overallProgress.total} Done</span>
              </div>
            </div>
          </div>
        </div>

        {/* 📋 ALERTS Reminders banner */}
        {inAppAlerts.length > 0 && (
          <div 
            className="flex items-start gap-2 border p-3 rounded-xl shadow-xs bg-amber-500/10 border-amber-500/25 dark:bg-amber-500/5 text-amber-900 dark:text-amber-400"
          >
            <BadgeAlert className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" size={16} />
            <div 
              className="flex-1 text-xs leading-normal font-bold"
            >
              <strong>Revision reminder tags due: </strong> {inAppAlerts[0]}
            </div>
            <button 
              onClick={() => setInAppAlerts(prev => prev.slice(1))}
              className="text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-200 text-xs font-semibold px-1.5 py-0.5 rounded hover:bg-amber-500/10 border-none cursor-pointer"
            >
              Skip
            </button>
          </div>
        )}

        {/* ⏱️ FLOATING DOCK FOR ACTIVE POMODORO */}
        {(activePomId || showDashboardPomodoro) && (
          <div className="p-5 rounded-2xl border bg-white dark:bg-zinc-900 border-indigo-500/30 dark:border-indigo-400/20 shadow-2xl relative max-w-md mx-auto mb-6">
            {(() => {
              const chId = activePomId || "dashboard_standalone";
              const chName = activePomId ? (st?.chapterNames?.[activePomId] || "Undefined Chapter") : "General Study Session";
              let subj = SUBJECT_DEFS[0];
              if (activePomId) {
                for (const s of SUBJECT_DEFS) {
                  const ids = s.sets ? s.sets.flatMap(set => getOrder(`${s.id}_${set.id}`)) : getOrder(s.id);
                  if (ids.includes(activePomId)) {
                    subj = s;
                    break;
                  }
                }
              } else {
                // Default style for standalone/dashboard pomodoro
                subj = {
                  id: "general_pom",
                  name: "Focus block",
                  color: "#6366f1"
                } as any;
              }
              return (
                <Pomodoro 
                  chapterId={chId}
                  chapterName={chName}
                  subjectId={subj.id}
                  subjectName={subj.name}
                  subjectColor={subj.color}
                  onLogStudyTime={handleStudyTimeLogged}
                  onClose={() => {
                    setActivePomId(null);
                    setShowDashboardPomodoro(false);
                  }}
                />
              );
            })()}
          </div>
        )}

        {/* TAB 1: OVERVIEW & HEATMAP */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-fade-in">
            {/* Daily Motivational Quote */}
            {(() => {
              const quotes = [
                "The pain you feel today will be the strength you feel tomorrow. Keep pushing, CA is worth it!",
                "Do not match your pace with others, match it with your dreams. One chapter at a time.",
                "Every tiny bit of study and revision counts. Discipline is the bridge between goals and accomplishment.",
                "Keep your eyes on the goal. Real excellence is built during the silent, long hours of study.",
                "The secret of passing CA Final is simple: consistency, resilience, and the courage to revise again.",
                "You are closer than you think. Keep your velocity high and trust the process.",
                "Doubt kills more dreams than effort ever will. Believe in your preparation!"
              ];
              const dateObj = new Date();
              const start = new Date(dateObj.getFullYear(), 0, 0);
              const diff = dateObj.getTime() - start.getTime();
              const oneDay = 1000 * 60 * 60 * 24;
              const dayOfYear = Math.floor(diff / oneDay);
              const quoteIndex = dayOfYear % quotes.length;
              const dailyQuote = quotes[quoteIndex];
              
              return (
                <div className={`p-4 rounded-2xl border ${T.card} bg-linear-to-r from-amber-500/5 to-orange-500/5 border-amber-500/20 dark:border-amber-400/10 dark:bg-zinc-900/40 relative overflow-hidden flex items-start gap-3.5 shadow-xs`}>
                  <div className="p-2.5 bg-amber-500/10 dark:bg-amber-400/10 rounded-xl text-amber-600 dark:text-amber-400 shrink-0 select-none text-xl">
                    💡
                  </div>
                  <div className="flex-1 pr-6">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-650 dark:text-amber-400 block mb-1">Daily Study Inspiration</span>
                    <p className="text-xs font-semibold italic text-stone-655 dark:text-zinc-300 leading-relaxed">
                      "{dailyQuote}"
                    </p>
                  </div>
                  <div className="absolute top-1.5 right-3 text-stone-200 dark:text-zinc-800 pointer-events-none select-none font-serif text-5xl">
                    ”
                  </div>
                </div>
              );
            })()}

            {/* 2-Column Dashboard Cards: Syllabus Tracker & Important Links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
              {/* Card 1: Syllabus Tracker */}
              <div className={`p-5 rounded-2xl border ${T.card} shadow-sm flex flex-col justify-between`}>
                <div>
                  <div className="flex justify-between items-center pb-3 border-b border-stone-100 dark:border-zinc-800 mb-3.5">
                    <h4 className={`text-sm font-bold flex items-center gap-2 ${T.text}`}>
                      📊 Syllabus Tracker
                    </h4>
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-lg font-black uppercase tracking-wider">
                      {overallProgress.percent}% Completed
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 leading-normal mb-4">
                    Monitor progress across all subjects. Tap any subject tag to view chapters.
                  </p>
                  
                  {/* Subject progress grids */}
                  <div className="grid grid-cols-2 gap-3.5 mb-4">
                    {SUBJECT_DEFS.map((s) => {
                      const m = getSubjectMetrics(s);
                      return (
                        <button
                          key={s.id}
                          onClick={() => {
                            setActiveTab("subjects");
                            setSelectedSubjectId(s.id);
                          }}
                          className="p-2 rounded-xl border border-stone-100 dark:border-zinc-800 bg-stone-50/50 dark:bg-zinc-950/20 hover:border-indigo-500/30 dark:hover:border-indigo-400/30 text-left transition-all group cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: s.color }}>{s.short}</span>
                            <span className="text-[10px] font-bold text-stone-600 dark:text-zinc-400">{m.percent}%</span>
                          </div>
                          <div className="w-full bg-stone-200 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full transition-all duration-500" 
                              style={{ width: `${m.percent}%`, backgroundColor: s.color }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveTab("subjects");
                    setSelectedSubjectId(null);
                  }}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer border-none"
                >
                  Explore Subject Details <ChevronRight size={13} />
                </button>
              </div>

              {/* Card 2: Important Links */}
              <div className={`p-5 rounded-2xl border ${T.card} shadow-sm flex flex-col justify-between`}>
                <div className="flex flex-col h-full justify-between">
                  <div>
                    <div className="flex justify-between items-center pb-3 border-b border-stone-100 dark:border-zinc-800 mb-3.5">
                      <h4 className={`text-sm font-bold flex items-center gap-2 ${T.text}`}>
                        🔗 Important Links
                      </h4>
                      <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-lg font-black uppercase tracking-wider">
                        10 Live Resources
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 leading-normal mb-3">
                      Access all Board of Studies portals, Mock & Revision papers, self-paced modules, and the main peer group:
                    </p>

                    {/* Scrollable Container keeping height uniform with left card */}
                    <div className="space-y-2 max-h-[305px] overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-stone-200 dark:scrollbar-thumb-zinc-800 scrollbar-track-transparent">
                      {[
                        {
                          title: "BOS Portal (ICAI) 🌐",
                          desc: "Official Board of Studies (BOS) Knowledge Portal live learning portal.",
                          url: "https://boslive.icai.org/index.php",
                          badge: "Official",
                          badgeStyle: "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400"
                        },
                        {
                          title: "Revision Test Papers (RTP) 📄",
                          desc: "Revision Test Papers for assessment of current CA Final preparation.",
                          url: "https://boslive.icai.org/education_content_rtp.php?c=Final",
                          badge: "Crucial",
                          badgeStyle: "bg-rose-100 dark:bg-rose-950/50 text-rose-750 dark:text-rose-400"
                        },
                        {
                          title: "Suggested Answers 🔑",
                          desc: "Solutions compiled by ICAI for latest CA Final exam attempts.",
                          url: "https://www.icai.org/post/suggested-answer-final-course",
                          badge: "Latest Answers",
                          badgeStyle: "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-750 dark:text-emerald-400"
                        },
                        {
                          title: "Historical Suggested Answers 📂",
                          desc: "Archive of previous years' official suggested answer keys.",
                          url: "https://boslive.icai.org/education_content.php?p=Previous%20Year%20Suggested%2520Answers&c=final",
                          badge: "Archive",
                          badgeStyle: "bg-stone-100 dark:bg-zinc-800 text-stone-605 dark:text-zinc-400"
                        },
                        {
                          title: "Mock Test Papers (MTP) 📝",
                          desc: "Practice examination papers mirroring the live actual test layouts.",
                          url: "https://boslive.icai.org/education_content.php?p=Mock%2520Test%2520Papers",
                          badge: "Practice",
                          badgeStyle: "bg-amber-100 dark:bg-amber-950/50 text-amber-705 dark:text-amber-400"
                        },
                        {
                          title: "Model Test Papers 📋",
                          desc: "Additional model test drills compiled by the Board of Studies.",
                          url: "https://boslive.icai.org/education_content_modelTestPapers.php?c=Final",
                          badge: "Drills",
                          badgeStyle: "bg-cyan-100 dark:bg-cyan-950/50 text-cyan-705 dark:text-cyan-400"
                        },
                        {
                          title: "Self-Paced Modules (SPOM) ⚙️",
                          desc: "Guidelines for mandatory SPOM (NSET) module assessments.",
                          url: "https://www.icai.org/post/self-paced-online-modules-nset",
                          badge: "Mandatory",
                          badgeStyle: "bg-purple-100 dark:bg-purple-950/50 text-purple-750 dark:text-purple-400"
                        },
                        {
                          title: "ICAI Saransh Referencers ⭐",
                          desc: "Handy chapter summary sheets & standards quick booklets.",
                          url: "https://boslive.icai.org/education_content_saransh.php",
                          badge: "Summaries",
                          badgeStyle: "bg-pink-100 dark:bg-pink-950/50 text-pink-705 dark:text-pink-400"
                        },
                        {
                          title: "IBS Case Study Digest (Paper 6) 📚",
                          desc: "Official Case Study Digest compilation for Integrated Business Solutions.",
                          url: "https://www.icai.org/post/19442",
                          badge: "Paper 6 IBS",
                          badgeStyle: "bg-sky-100 dark:bg-sky-950/50 text-sky-705 dark:text-sky-400"
                        },
                        {
                          title: "Avishi Gupta's Study Group 💬",
                          desc: "Main Telegram discussions forum for candidate study cohorts.",
                          url: "https://t.me/scmpespomsetb",
                          badge: "Main Cohort",
                          badgeStyle: "bg-blue-100 dark:bg-blue-950/50 text-blue-705 dark:text-blue-400",
                          highlight: true
                        }
                      ].map((link, idx) => (
                        <a
                          key={idx}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className={`p-2.5 rounded-xl border ${
                            link.highlight 
                            ? "border-amber-400 bg-amber-500/5 dark:bg-amber-400/5 hover:bg-amber-500/10" 
                            : "border-stone-100 dark:border-zinc-800 bg-stone-50/50 dark:bg-zinc-950/20 hover:bg-stone-100 dark:hover:bg-zinc-900"
                          } flex flex-col justify-between gap-1 transition-all group select-none text-left`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <h5 className="text-xs font-bold text-stone-850 dark:text-zinc-200 group-hover:text-indigo-650 dark:group-hover:text-indigo-400 transition-colors flex items-center gap-1">
                                {link.title}
                              </h5>
                              <p className="text-[10px] text-stone-450 dark:text-zinc-500 font-medium leading-relaxed">
                                {link.desc}
                              </p>
                            </div>
                            <ExternalLink size={12} className="text-stone-400 dark:text-zinc-600 shrink-0 mt-0.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                          </div>

                          {link.badge && (
                            <div className="mt-1">
                              <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${link.badgeStyle}`}>
                                {link.badge}
                              </span>
                            </div>
                          )}
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 dark:border-zinc-800 mt-3 text-[10px] text-stone-450 dark:text-zinc-500 text-center leading-tight">
                    For full categorizations, check the dedicated <strong>🔗 Links Tab</strong> in the sidebar.
                  </div>
                </div>
              </div>
            </div>

            {/* Efficiency Overview Module - Revision Velocity Heatmap */}
            <div className={`p-5 rounded-2xl border ${T.card} shadow-xs`}>
              <div className="flex justify-between items-center pb-3 border-b border-stone-100 dark:border-zinc-800 mb-4">
                <div>
                  <h4 className={`text-sm font-bold flex items-center gap-1.5 ${T.text}`}>
                    <Sparkle size={16} className="text-amber-500 animate-pulse" />
                    <span>Revision Velocity Heatmap</span>
                    <button
                      onClick={() => setShowDashboardPomodoro(true)}
                      className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-650 dark:text-indigo-400 border border-indigo-500/20 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
                      title="Open Pomodoro Focus Clock"
                    >
                      <Clock size={11} className="text-indigo-600 dark:text-indigo-400" />
                      <span>Pomodoro Clock</span>
                    </button>
                  </h4>
                  <span className="text-[10px] text-stone-400 dark:text-zinc-500 block font-medium">Visualizing study blocks over the last 12 weeks</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">Average Study Day Quality</span>
                  <span 
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400"
                  >
                    Streak multipliers active
                  </span>
                </div>
              </div>

              {/* Grid Heap Tracker */}
              {!isFeatureUnlocked("velocity") ? (
                <div className="py-8 text-center space-y-3">
                  <div className="text-2xl">🔒</div>
                  <h5 className="text-sm font-black text-stone-900 dark:text-white">Revision Velocity Metrics Locked</h5>
                  <p className="text-xs text-stone-550 dark:text-zinc-500 max-w-sm mx-auto leading-relaxed">
                    The 12-week Revision Velocity Map is disabled on your current plan. Upgrade your plan to view complete daily study efficiency arrays and Consistency Multipliers.
                  </p>
                  <button
                    onClick={() => setShowPlansModal(true)}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-750 text-stone-50 text-xs font-bold rounded-xl scroll-smooth transition-all"
                  >
                    Unlock Velocity Metrics
                  </button>
                </div>
              ) : (
                (() => {
                  const dates = Array.from({ length: 84 }, (_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() - (83 - i));
                    return d.toISOString().slice(0, 10);
                  });
                  
                  // Group into 12 columns/weeks
                  const columns: string[][] = [];
                  for (let c = 0; c < 12; c++) {
                    columns.push(dates.slice(c * 7, (c + 1) * 7));
                  }

                  const heatColor = (sc: number | undefined) => {
                    if (sc === undefined || sc === 0) return darkMode ? "rgba(255,255,255,0.05)" : "#f1f5f9";
                    if (sc < 35) return darkMode ? "rgba(99,102,241,0.25)" : "rgba(99,102,241,0.15)";   // soft elegant indigo
                    if (sc < 70) return darkMode ? "rgba(99,102,241,0.55)" : "rgba(99,102,241,0.45)";   // medium indigo
                    if (sc < 100) return darkMode ? "rgba(99,102,241,0.8)" : "rgba(99,102,241,0.7)";     // rich indigo
                    return darkMode ? "rgba(16,185,129,0.85)" : "rgba(16,185,129,0.8)";                   // beautiful emerald representing daily target achieved (100%+)
                  };

                  return (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        {/* Day indicator column */}
                        <div className="flex flex-col gap-2 justify-between pt-5 text-[9px] text-stone-450 dark:text-zinc-500 font-bold uppercase">
                          {["M", "W", "F", "S"].map((d, i) => (
                            <div key={i} className="h-2 outline-none">{d}</div>
                          ))}
                        </div>
                        
                        {/* Outer block horizontal scroll */}
                        <div className="flex-1 flex gap-2.5 overflow-x-auto pb-1">
                          {columns.map((week, wi) => (
                            <div key={wi} className="flex flex-col gap-2 relative">
                              {/* Week generic indicator label */}
                              <div className="h-3 text-[8px] font-bold text-stone-400 dark:text-zinc-600 text-center uppercase tracking-tighter">
                                {week.some(d => d.endsWith("-01")) 
                                  ? new Date(week.find(d => d.endsWith("-01"))!).toLocaleString("default", { month: "short" }) 
                                  : ""}
                              </div>
                              {week.map((dateStr) => {
                                const score = efficiencyMap[dateStr] || 0;
                                return (
                                  <div 
                                    key={dateStr}
                                    className="w-4 h-4 rounded border flex-shrink-0 transition-colors"
                                    style={{ 
                                      backgroundColor: heatColor(score),
                                      borderColor: dateStr === todayStr() ? "#6366f1" : "transparent"
                                    }}
                                    title={`${fmtDate(dateStr)}: Daily target efficiency score: ${score}%`}
                                  />
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between items-center gap-4 text-[10px] text-stone-450 dark:text-zinc-555 flex-wrap">
                        <span className="italic font-medium text-slate-400">Hover cells to inspect daily efficiency percentage values</span>
                        <div className="flex items-center gap-1.5">
                          <span>No study</span>
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: heatColor(undefined) }} />
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: darkMode ? "rgba(99,102,241,0.25)" : "rgba(99,102,241,0.15)" }} title="Initiated (<35%)" />
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: darkMode ? "rgba(99,102,241,0.55)" : "rgba(99,102,241,0.45)" }} title="Mid Block (<70%)" />
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: darkMode ? "rgba(99,102,241,0.8)" : "rgba(99,102,241,0.7)" }} title="High pace (<100%)" />
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: "rgba(16,185,129,0.85)" }} title="Goal Met (100%+)" />
                          <span>Completed (100%+) 🏆</span>
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>

            {/* Daily To-Dos Focus Workspace - Beautiful Full Width Component */}
            <div className="animate-fade-in">
              {!isFeatureUnlocked("todo") ? (
                <div className={`p-6 rounded-2xl border ${T.card} text-center space-y-3`}>
                  <div className="text-2xl">🔒</div>
                  <h4 className="text-sm font-black text-stone-900 dark:text-white">Daily To-Do Checklist Manager is Locked</h4>
                  <p className="text-xs text-stone-550 dark:text-zinc-500 max-w-sm mx-auto leading-relaxed">
                    Personalized list items, target focus scores, and prioritize flags require to-do manager permission. Upgrade to continue managing your targets.
                  </p>
                  <button
                    onClick={() => setShowPlansModal(true)}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-750 text-stone-50 text-xs font-bold rounded-xl scroll-smooth transition-all"
                  >
                    Unlock To-Do Manager
                  </button>
                </div>
              ) : (
                <DailyTodoList 
                  currentUser={currentUser}
                  efficiencyMap={efficiencyMap}
                  onUpdateEfficiency={handleUpdateEfficiency}
                  todayStr={todayStr}
                />
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SUBJECT SYLLABUS LISTS */}
        {activeTab === "subjects" && (
          <div className="space-y-6 animate-fade-in text-xs md:text-sm">
            {/* Horizontal Subject Quick-Switch Navigation Tabs */}
            <div className={`p-4 rounded-2xl border ${T.card} space-y-2.5 shadow-xs`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-stone-500 dark:text-zinc-400 tracking-wider">📚 Syllabus Subject Navigator</span>
                {selectedSubjectId ? (
                  <button 
                    onClick={() => { setSelectedSubjectId(null); setReorderMode(false); }}
                    className="text-[10px] text-amber-600 dark:text-amber-400 font-extrabold hover:underline bg-transparent border-none cursor-pointer"
                  >
                    ← Back to Cards Grid
                  </button>
                ) : (
                  <span className="text-[10px] font-extrabold text-stone-400 dark:text-zinc-500 uppercase tracking-widest">Select to Analyze chapters</span>
                )}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-2 px-2 scrollbar-none flex-nowrap">
                <button
                  onClick={() => { setSelectedSubjectId(null); setReorderMode(false); }}
                  className={`px-3.5 py-2 rounded-xl font-extrabold text-[11px] uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer flex items-center gap-1 border ${
                    !selectedSubjectId 
                      ? "bg-indigo-650 border-indigo-650 text-white shadow-md shadow-indigo-500/10" 
                      : "bg-stone-50/50 dark:bg-zinc-850 hover:bg-stone-100 dark:hover:bg-zinc-800 border-stone-200 dark:border-zinc-800 text-stone-605 dark:text-zinc-400"
                  }`}
                >
                  🌐 All 7 Subjects
                </button>
                {SUBJECT_DEFS.map((s) => {
                  const isActive = selectedSubjectId === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => { setSelectedSubjectId(s.id); }}
                      style={
                        isActive 
                          ? { backgroundColor: s.color, borderColor: s.color, color: "#fff" } 
                          : { color: s.color, backgroundColor: `${s.color}12`, borderColor: `${s.color}25` }
                      }
                      className={`px-3.5 py-2 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 border hover:scale-[1.025] hover:shadow-sm`}
                    >
                      <span className="font-extrabold">{s.short}</span>
                      <span className="text-[9px] opacity-80 hidden lg:inline">{s.name.slice(0, 18)}...</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subject selector dashboard context */}
            {!selectedSubjectId ? (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {SUBJECT_DEFS.map((s) => {
                  const met = getSubjectMetrics(s);
                  return (
                    <div 
                      key={s.id}
                      onClick={() => { setSelectedSubjectId(s.id); }}
                      className={`p-4 rounded-xl border hover:scale-102 cursor-pointer relative flex flex-col justify-between hover:shadow-lg transition-all ${T.card}`}
                    >
                      <div className="space-y-3">
                        <div className="flex justify-between items-baseline">
                          <span 
                            className="text-[9px] font-bold px-2 py-0.5 rounded tracking-wide uppercase"
                            style={{ backgroundColor: `${s.color}15`, color: s.color }}
                          >
                            {s.short}
                          </span>
                          <span className="text-xs font-extrabold text-[#4f46e5] dark:text-[#818cf8]">{met.percent}%</span>
                        </div>
                        <h4 className="font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {s.name}
                        </h4>
                      </div>

                      <div className="space-y-2 pt-3 border-t dark:border-zinc-800 mt-4">
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300" style={{ width: `${met.percent}%` }} />
                        </div>
                        <div className="flex justify-between text-[10px] text-stone-400 dark:text-zinc-500 font-semibold uppercase tracking-wider">
                          <span>{met.done}/{met.total} Chapters</span>
                          <span>In progress: {met.progress}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // Selected subject sub-views
              (() => {
                const s = selectedSubject!;
                const met = getSubjectMetrics(s);
                return (
                  <div className="space-y-4">
                    {/* Header bar controls navigation back */}
                    <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
                      <button 
                        onClick={() => { setSelectedSubjectId(null); setReorderMode(false); }}
                        className="flex items-center gap-1.5 bg-transparent border-none font-bold text-xs text-amber-600 dark:text-amber-400 cursor-pointer"
                      >
                        <ChevronLeft size={16} /> Back to Subjects View
                      </button>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button 
                          onClick={() => setCompactView(prev => !prev)}
                          className={`text-slate-20 bg-transparent border rounded px-3 py-1 text-xs select-none cursor-pointer hover:bg-stone-100 dark:hover:bg-zinc-850 transition`}
                        >
                          {compactView ? "👁️ Detailed Rows" : "📱 Compact List"}
                        </button>
                        <button 
                          onClick={() => { setReorderMode(prev => !prev); }}
                          className={`text-slate-20 bg-transparent border rounded px-3 py-1 text-xs select-none cursor-pointer hover:bg-stone-100 ${reorderMode ? "border-amber-600 text-amber-600 bg-amber-200/10" : ""}`}
                        >
                          {reorderMode ? "✓ Lock Order" : "⇅ Reorder Lists"}
                        </button>
                      </div>
                    </div>

                    {/* Subject info summaries */}
                    <div className={`p-4 rounded-xl border ${T.card} space-y-2`}>
                      <div className="flex justify-between items-baseline flex-wrap gap-2">
                        <h3 className={`text-base font-bold ${T.text}`}>{s.name} Syllabus</h3>
                        <span className="text-xs font-black text-indigo-650 dark:text-[#818cf8]">{met.percent}% completed overall</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 dark:bg-indigo-500" style={{ width: `${met.percent}%` }} />
                      </div>

                      {/* Subject Search inside subjects syllabus level */}
                      <div className="relative pt-2">
                        <input 
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search chapter, unit, case law keyword inside this subject..."
                          className="w-full text-xs py-1.5 px-3 pl-8 rounded-xl outline-none border focus:border-indigo-500 bg-slate-50/50 dark:bg-zinc-850 dark:text-stone-100"
                        />
                        <Search size={14} className="absolute left-2.5 top-[16px] text-stone-400" />
                      </div>

                      {/* Sub-filters block */}
                      <div className="pt-3 border-t border-stone-105 dark:border-zinc-850/50 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between text-xs">
                        {/* Completion sub-filters */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-black text-stone-500 dark:text-zinc-400 uppercase tracking-wider block">Completion Status:</span>
                          <div className="flex flex-wrap gap-1">
                            {[
                              { label: "All Statuses", value: "all" },
                              { label: "Not Started", value: "notstarted" },
                              { label: "In Progress", value: "inprogress" },
                              { label: "Completed", value: "done" }
                            ].map(opt => (
                              <button
                                key={opt.value}
                                onClick={() => setFilterCompletion(opt.value as any)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                  filterCompletion === opt.value
                                    ? "bg-indigo-650 border-indigo-650 text-white"
                                    : "bg-white dark:bg-zinc-900 border-stone-205 dark:border-zinc-800 text-stone-600 dark:text-zinc-400 hover:bg-stone-50"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Class Attended sub-filters */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-black text-stone-500 dark:text-zinc-400 uppercase tracking-wider block">Lecture Attendance:</span>
                          <div className="flex flex-wrap gap-1">
                            {[
                              { label: "All Lectures", value: "all" },
                              { label: "Attended", value: "attended" },
                              { label: "Not Attended", value: "not_attended" }
                            ].map(opt => (
                              <button
                                key={opt.value}
                                onClick={() => setFilterClassAttended(opt.value as any)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                  filterClassAttended === opt.value
                                    ? "bg-indigo-650 border-indigo-650 text-white"
                                    : "bg-white dark:bg-zinc-900 border-stone-205 dark:border-zinc-800 text-stone-605 dark:text-zinc-400 hover:bg-stone-50"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Detailed rows block */}
                    <div className="space-y-4">
                      {s.sets ? (
                        s.sets.map((set) => {
                          const sKey = `${s.id}_${set.id}`;
                          const subCollection = getOrder(sKey);
                          // filter queries
                          const matchedIds = subCollection.filter(id => {
                            const name = st?.chapterNames?.[id] || "";
                            const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase());
                            if (!matchesSearch) return false;

                            const topicState = getTopic(id);

                            // Status sub-filter
                            if (filterCompletion !== "all") {
                              const currentStatus = topicState.status || "notstarted";
                              if (currentStatus !== filterCompletion) return false;
                            }

                            // Class sub-filter
                            if (filterClassAttended !== "all") {
                              const attendedValue = !!topicState.classAttended;
                              if (filterClassAttended === "attended" && !attendedValue) return false;
                              if (filterClassAttended === "not_attended" && attendedValue) return false;
                            }

                            return true;
                          });

                          return (
                            <div key={set.id} className={`p-4 rounded-xl border ${T.card} space-y-3`}>
                              <div className="flex justify-between items-center pb-2 border-b dark:border-zinc-800">
                                <h5 className="font-extrabold text-indigo-650 dark:text-indigo-400 uppercase tracking-wider text-xs">{set.name}</h5>
                                <span className="text-[10px] font-semibold text-stone-400 dark:text-zinc-500 bg-stone-50 dark:bg-zinc-800 px-2.5 py-1 rounded">⏱ {set.timeWindow}</span>
                              </div>

                              <div className="space-y-2">
                                {matchedIds.map((id, index) => (
                                  <ChapterRow 
                                    key={id}
                                    id={id}
                                    name={st.chapterNames[id] || "Untitled Unit"}
                                    topic={getTopic(id)}
                                    compact={compactView}
                                    reorder={reorderMode}
                                    index={index}
                                    totalCount={subCollection.length}
                                    onMove={(dir) => moveChapter(sKey, index, dir)}
                                    onDelete={() => deleteChapter(sKey, id)}
                                    onStatusChange={(stName) => setTopic(id, { status: stName })}
                                    onPriorityChange={(pri) => setTopic(id, { priority: pri })}
                                    onClassChange={(att) => setTopic(id, { classAttended: att })}
                                    onNotesTrigger={() => setNoteChapterId(id)}
                                    onRevisionChange={(revKey, val) => setTopic(id, { [revKey]: val })}
                                    onPomodoroTrigger={() => {
                                      if (isFeatureUnlocked("pomodoro")) {
                                        setActivePomId(id);
                                      } else {
                                        setShowSubscriptionLockModal("pomodoro");
                                      }
                                    }}
                                  />
                                ))}

                                {reorderMode && (
                                  <div className="pt-2 border-t border-dashed dark:border-zinc-800/60 flex gap-2">
                                    <input 
                                      id={`add-input-${set.id}`}
                                      placeholder="Add custom unit name..."
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          const input = e.currentTarget;
                                          addChapter(sKey, input.value);
                                          input.value = "";
                                        }
                                      }}
                                      className={`flex-1 text-xs px-3 py-1.5 border rounded-xl outline-none ${T.input}`}
                                    />
                                    <button 
                                      onClick={() => {
                                        const input = document.getElementById(`add-input-${set.id}`) as HTMLInputElement;
                                        if (input && input.value) {
                                          addChapter(sKey, input.value);
                                          input.value = "";
                                        }
                                      }}
                                      className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl border-none font-bold text-xs px-4"
                                    >
                                      + Add Unit
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        // Standard flat chapters (like AFM)
                        <div className={`p-4 rounded-xl border ${T.card} space-y-3`}>
                          <div className="space-y-2">
                            {filteredChaptersInSelectedSubject.map((ch, index) => (
                              <ChapterRow 
                                key={ch.id}
                                id={ch.id}
                                name={st.chapterNames[ch.id] || "Untitled unit"}
                                topic={getTopic(ch.id)}
                                compact={compactView}
                                reorder={reorderMode}
                                index={index}
                                totalCount={filteredChaptersInSelectedSubject.length}
                                onMove={(dir) => moveChapter(s.id, index, dir)}
                                onDelete={() => deleteChapter(s.id, ch.id)}
                                onStatusChange={(stName) => setTopic(ch.id, { status: stName })}
                                onPriorityChange={(pri) => setTopic(ch.id, { priority: pri })}
                                onClassChange={(att) => setTopic(ch.id, { classAttended: att })}
                                onNotesTrigger={() => setNoteChapterId(ch.id)}
                                onRevisionChange={(revKey, val) => setTopic(ch.id, { [revKey]: val })}
                                onPomodoroTrigger={() => {
                                  if (isFeatureUnlocked("pomodoro")) {
                                    setActivePomId(ch.id);
                                  } else {
                                    setShowSubscriptionLockModal("pomodoro");
                                  }
                                }}
                              />
                            ))}

                            {reorderMode && (
                              <div className="pt-2 border-t border-dashed dark:border-zinc-850 flex gap-2">
                                <input 
                                  id={`add-input-flat`}
                                  placeholder="Add custom unit name..."
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      const input = e.currentTarget;
                                      addChapter(s.id, input.value);
                                      input.value = "";
                                    }
                                  }}
                                  className={`flex-1 text-xs px-3 py-1.5 border rounded-xl outline-none ${T.input}`}
                                />
                                <button 
                                  onClick={() => {
                                    const input = document.getElementById("add-input-flat") as HTMLInputElement;
                                    if (input && input.value) {
                                      addChapter(s.id, input.value);
                                      input.value = "";
                                    }
                                  }}
                                  className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl border-none font-bold text-xs px-4"
                                >
                                  + Add Unit
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {s.id === "ibs" && (
                        <div className="mt-4 animate-fade-in">
                          <IbsExplainer />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* TAB 3: STUDY PLAN & MULTIPHASE SPACED PLANNER GENERATOR */}
        {activeTab === "study-plan" && (
          !isFeatureUnlocked("study-plan") ? (
            <LockedFeaturePlaceholder 
              featureName="Spaced Repetition Study Planner Optimizer" 
              requiredTier="supreme" 
              onUpgradeClick={() => setShowPlansModal(true)} 
            />
          ) : (
            <div className="space-y-6 animate-fade-in text-xs md:text-sm">
              {/* ☀️ DAILY GOAL PLANNER & TO-DO LINKER */}
              <div className={`p-5 rounded-2xl border ${T.card} shadow-md`}>
                <div className="pb-3 border-b border-stone-150 dark:border-zinc-800 mb-4 flex items-center justify-between">
                  <div>
                    <h4 className={`text-sm font-black flex items-center gap-1.5 ${T.text}`}>
                      🌅 Custom Daily Goal Planner & To-Do Linker
                    </h4>
                    <p className="text-[11px] text-stone-400 dark:text-zinc-500 mt-1">
                      Set your priority units/goals for today and push them directly inside your main dashboard's <strong>My Daily To-Do</strong> list.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500 max-w-[120px] text-center shrink-0">
                    Active Linker
                  </span>
                </div>
                
                {/* Form fields */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4">
                  <div className="md:col-span-5">
                    <label className="text-[10px] font-black uppercase text-stone-400 block mb-1">Goal Topic / Chapter Name</label>
                    <input 
                      type="text" 
                      id="planner-goal-topic"
                      placeholder="e.g., ind AS 115 Revenue contract rules practice" 
                      className={`w-full text-xs py-2 px-3 rounded-xl border outline-none ${T.input}`}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-[10px] font-black uppercase text-stone-400 block mb-1 font-bold">Subject Linker</label>
                    <select
                      id="planner-goal-subject"
                      className={`w-full text-xs py-2 px-3 rounded-xl border outline-none cursor-pointer bg-white dark:bg-zinc-800 ${T.text}`}
                    >
                      {SUBJECT_DEFS.map(s => (
                        <option key={s.id} value={s.id} className="text-slate-900 bg-white">
                          {s.short} - {s.name.slice(0, 20)}...
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black uppercase text-stone-400 block mb-1">Study Hours</label>
                    <input 
                      type="number" 
                      id="planner-goal-hours"
                      defaultValue="2"
                      min="0.5"
                      max="12"
                      step="0.5"
                      className={`w-full text-xs py-2 px-3 rounded-xl border outline-none text-center ${T.input}`}
                    />
                  </div>
                  <div className="md:col-span-2 flex items-end">
                    <button
                      onClick={handleAddGoalToPlannerList}
                      className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-stone-50 border-none rounded-xl font-bold text-xs cursor-pointer shadow-md shadow-amber-500/10 hover:scale-[1.01] transition-all"
                    >
                      + Add Item
                    </button>
                  </div>
                </div>

                {plannerGoals.length > 0 && (
                  <div className="space-y-3.5 pt-3 border-t border-stone-100 dark:border-zinc-850/50">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <span className="text-[10px] font-extrabold text-[#6366f1] dark:text-[#818cf8] uppercase tracking-wider">Today's Planned Study List:</span>
                      <button 
                        onClick={() => setPlannerGoals([])}
                        className="text-[10px] uppercase font-bold text-red-500 hover:text-red-400 bg-transparent border-none cursor-pointer"
                      >
                        Clear Draft List
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {plannerGoals.map((g, gi) => {
                        const sSub = SUBJECT_DEFS.find(item => item.id === g.subjectId) || { color: "#3b82f6", short: "GEN" };
                        return (
                          <div key={gi} className="p-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 flex justify-between items-center text-xs">
                            <div className="flex items-center gap-2 min-w-0 pr-1">
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded" style={{ backgroundColor: `${sSub.color}20`, color: sSub.color }}>
                                {sSub.short}
                              </span>
                              <span className="font-bold truncate text-stone-800 dark:text-zinc-200 block">{g.topic}</span>
                            </div>
                            <span className="font-mono text-[10px] font-bold text-[#818cf8] shrink-0 font-bold">{g.hours} Hr{g.hours > 1 && "s"}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex justify-between items-center gap-2 pt-2 flex-wrap sm:flex-nowrap">
                      <div className="flex items-center gap-2 text-[10px] font-bold text-stone-400">
                        <span>Total plan drafted:</span>
                        <span className="text-amber-655 dark:text-amber-400 font-extrabold">{plannerGoals.reduce((sum, g) => sum + g.hours, 0)} Hours</span>
                      </div>
                      <button
                        onClick={handleSyncPlannerToGoals}
                        className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-stone-50 font-black text-xs uppercase tracking-wider rounded-xl border-none cursor-pointer shadow-md shadow-indigo-505/10 hover:scale-[1.01] transition-all"
                      >
                        🚀 Sync & Append to Daily To-Do
                      </button>
                    </div>
                  </div>
                )}

                {syncSuccess && (
                  <div className="mt-3 p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-450 text-xs font-bold rounded-xl animate-bounce text-center">
                    ✓ Synced successfully! These goals are now appended to your "My Daily Study To-Do" list in the Overview dashboard.
                  </div>
                )}
              </div>

              {/* AI STATED PLAN NER SPACING CALENDAR */}
              <div className={`p-5 rounded-2xl border ${T.card}`}>
                <div className="pb-3 border-b border-stone-150 dark:border-zinc-800 mb-4 flex justify-between items-start flex-wrap gap-2">
                  <div>
                    <h4 className={`text-base font-bold flex items-center gap-1.5 ${T.text}`}>
                      <Sparkles className="text-amber-500 animate-pulse" />
                      AI study scheduler: customized spaced planner
                    </h4>
                    <p className="text-xs text-stone-400 dark:text-zinc-500 mt-1 max-w-md">
                      Customize your schedule below. Tell the Gemini 3.5 Spacing Engine exactly how you'd like your revision, classes, or chapters structured.
                    </p>
                  </div>
                </div>

                {/* Personalized Planner Setup Form */}
                <div className="p-4 rounded-xl bg-stone-50 dark:bg-zinc-950/50 border border-stone-200/60 dark:border-zinc-800 mb-5 space-y-4">
                  <h5 className="text-xs font-black uppercase text-stone-550 dark:text-zinc-400 tracking-wider flex items-center gap-1.5">
                    ⚙️ Customized Planning Questionnaire
                  </h5>

                  {/* Q1: Subject Selection Filter */}
                  <div>
                    <label className="text-[11px] font-bold text-stone-605 dark:text-zinc-300 block mb-1.5">
                      1. Which subjects do you want to include in this plan?
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SUBJECT_DEFS.map(sub => {
                        const isSelected = plannerSubjects.includes(sub.id);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => togglePlannerSubject(sub.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-all ${
                              isSelected
                                ? "bg-indigo-650 border-indigo-650 text-white font-bold"
                                : "bg-white dark:bg-zinc-90 w-auto border-stone-200 dark:border-zinc-800 text-stone-700 dark:text-zinc-300 hover:bg-stone-50"
                            }`}
                          >
                            <span className="mr-1" style={{ color: isSelected ? "#fff" : sub.color }}>●</span>
                            {sub.short}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-stone-400 dark:text-zinc-500 mt-1">
                      {plannerSubjects.length === 0
                        ? "Currently planning all subjects. Toggle buttons to filter specific subjects."
                        : `Planning only targets: ${plannerSubjects.map(sid => SUBJECT_DEFS.find(s => s.id === sid)?.short || sid).join(", ")}`}
                    </p>
                  </div>

                  {/* Q2: Pace & Focus Level */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-stone-605 dark:text-zinc-300 block mb-1">
                        2. Revision/Study Pace Intensity
                      </label>
                      <select
                        value={plannerStyle}
                        onChange={(e) => setPlannerStyle(e.target.value)}
                        className={`w-full text-xs py-2 px-3 rounded-lg border bg-white dark:bg-zinc-900 outline-none cursor-pointer ${T.text} border-stone-200 dark:border-zinc-800`}
                      >
                        <option value="balanced" className="bg-white text-stone-900">Balanced (1-2 topics per day)</option>
                        <option value="intensive" className="bg-white text-stone-900">Intensive Focus Block (2-4 topics per day)</option>
                        <option value="relaxed" className="bg-white text-stone-900">Concept Deep-Dive (1 topic per day, maximum retention)</option>
                      </select>
                    </div>

                    {/* Target Exam Date sync visual info */}
                    <div>
                      <label className="text-[11px] font-bold text-stone-605 dark:text-zinc-300 block mb-1">
                        Target Exam End boundary
                      </label>
                      <div className="py-2 px-3 bg-stone-100 dark:bg-zinc-800 rounded-lg text-xs font-mono font-bold text-[#818cf8]">
                        📅 {fmtDate(examDate)} ({getDaysTo(examDate)} days remaining)
                      </div>
                    </div>
                  </div>

                  {/* Q3: What do they want to plan + instructions */}
                  <div>
                    <label className="text-[11px] font-bold text-stone-605 dark:text-zinc-300 block mb-1">
                      3. Tell the AI precisely what you want to study/plan (Custom Instructions)
                    </label>
                    <textarea
                      value={plannerCustomPrefs}
                      onChange={(e) => setPlannerCustomPrefs(e.target.value)}
                      placeholder="e.g., 'Plan Financial Reporting first 4 ind AS chapters next week, and direct tax rules on Sunday only', or 'Focus on weak concepts first then intensive theory blocks', or 'Plan a quick 5-day brush-up of Auditing chapters'."
                      className={`w-full text-xs py-2 px-3 rounded-lg border outline-none min-h-[75px] leading-relaxed resize-y ${T.input}`}
                    />
                  </div>

                  {/* Execute Button inside configuration block */}
                  <div className="flex justify-end pt-1">
                    <button 
                      onClick={triggerAIScheduler}
                      disabled={aiGenerating}
                      className="bg-amber-600 hover:bg-amber-700 disabled:bg-stone-300 text-white font-extrabold text-xs px-5 py-2.5 border-none rounded-xl flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 hover:scale-102 active:scale-95 transition-all"
                    >
                      {aiGenerating ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Customizing study schedule...
                        </>
                      ) : (
                        <>
                          <Sparkles size={14} fill="currentColor" />
                          Generate Custom Spaced Plan
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Distribute Results Table view */}
                {!st?.studyPlan || st.studyPlan.length === 0 ? (
                  <div className="py-12 text-center text-stone-400 dark:text-zinc-500 italic space-y-3">
                    <span className="text-3xl block">🗓️</span>
                    <p className="max-w-xs mx-auto">
                      No Spaced Repetition blocks generated yet. Fill out the customized planning questionnaire above and click "Generate Custom Spaced Plan" to start.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between items-baseline">
                      <span className="text-[10px] uppercase font-bold text-stone-550 tracking-wider block">Generated revision timeline</span>
                      <button 
                        onClick={() => setSt((p: any) => ({ ...p, studyPlan: [] }))}
                        className="bg-transparent border-none text-red-500 hover:text-red-400 cursor-pointer font-bold text-[10px] uppercase"
                      >
                        Clear Scheduler
                      </button>
                    </div>

                    <div className="border dark:border-zinc-800 rounded-xl overflow-hidden divide-y dark:divide-zinc-800 max-h-[380px] overflow-y-auto">
                      {st.studyPlan.map((item: any, px: number) => {
                        const colorMap: Record<string, string> = {
                          "Initial": "bg-indigo-500/25 text-indigo-400",
                          "R1": "bg-pink-500/20 text-pink-400",
                          "R2": "bg-orange-500/20 text-orange-400"
                        };
                        return (
                          <div key={px} className={`p-3 flex items-center justify-between gap-3 text-left ${T.subBg}`}>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 tracking-tight block min-w-[76px]">{item.date}</span>
                              <div>
                                <span className={`text-xs font-bold leading-none block ${T.text}`}>{item.chapterName}</span>
                                <span className="text-[9px] text-indigo-650 dark:text-[#818cf8] font-bold uppercase tracking-wider block mt-1">{item.subjectId?.slice(0, 4)} SYLLABUS</span>
                              </div>
                            </div>
                            
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded uppercase min-w-[64px] text-center ${colorMap[item.revisionType] || "bg-zinc-800 text-zinc-400"}`}>
                              {item.revisionType}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {/* TAB 4: ANALYTICS COVERAGE */}
        {activeTab === "analytics" && (
          !isFeatureUnlocked("analytics") ? (
            <LockedFeaturePlaceholder 
              featureName="Comprehensive Course Analytics Dashboard" 
              requiredTier="elite" 
              onUpgradeClick={() => setShowPlansModal(true)} 
            />
          ) : (
            <div className="space-y-4 animate-fade-in">
              <Analytics 
                topicData={st.topicData || {}}
                chapterNames={st.chapterNames || {}}
                chapterOrder={st.chapterOrder || {}}
                streak={{ current: streakActive }}
                efficiencyMap={efficiencyMap}
                subscriptionTier={subscriptionTier}
                onUpgradeClick={() => setShowPlansModal(true)}
              />
            </div>
          )
        )}

        {/* TAB 5: SOCIAL SYNC HUB */}
        {activeTab === "social" && (
          !isFeatureUnlocked("social") ? (
            <LockedFeaturePlaceholder 
              featureName="Peer Social Hub & Sync Leaderboard" 
              requiredTier="supreme" 
              onUpgradeClick={() => setShowPlansModal(true)} 
            />
          ) : (
            <div className="space-y-4 animate-fade-in">
              <SocialHub 
                user={currentUser!}
                overallProgressPct={overallProgress.percent}
                currentStreak={streakActive}
              />
            </div>
          )
        )}

        {/* TAB 6: ADMIN CONTROL DASHBOARD */}
        {activeTab === "admin" && (
          isAdmin ? (
            <div className="space-y-4 animate-fade-in">
              <AdminPanel 
                currentUser={currentUser}
                subscriptionTier={subscriptionTier}
                setSubscriptionTier={handleSetSubscriptionTier}
                st={st}
                setSt={setSt}
                efficiencyMap={efficiencyMap}
                setEfficiencyMap={setEfficiencyMap}
                streakActive={streakActive}
                setStreakActive={setStreakActive}
                examDate={examDate}
                setExamDate={(date) => { setExamDate(date); localStorage.setItem("cafinal_examdate", date); }}
                plansConfig={plansConfig}
                onUpdatePlansConfig={handleUpdatePlansConfig}
                tickets={tickets}
                onUpdateTickets={handleUpdateTickets}
              />
            </div>
          ) : (
            <div className="p-8 text-center text-stone-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-850 rounded-2xl">
              <div className="text-3xl mb-2">⚠️</div>
              <h4 className="font-extrabold text-sm text-stone-900 dark:text-white uppercase tracking-wider">Access Denied</h4>
              <p className="text-[11px] mt-1 text-stone-400 max-w-xs mx-auto">
                You must log in with the verified admin account to access Admin Panel modules.
                Contact your system administrator if you believe this is an error.
              </p>
            </div>
          )
        )}

        {/* TAB 7: SUPPORT HELPDESK TICKETS FOR STUDENTS (User Request #6) */}
        {activeTab === "support" && (
          <div className="space-y-4 animate-fade-in">
            <HelpDesk 
              currentUser={currentUser}
              tickets={tickets}
              onUpdateTickets={handleUpdateTickets}
            />
          </div>
        )}

        {/* TAB 8: QUICK LINKS PORTAL FOR STUDENTS */}
        {activeTab === "links" && (
          <div className="space-y-4 animate-fade-in">
            <LinksPortal />
          </div>
        )}

        {/* TAB 9: STUDENT PROFILE */}
        {activeTab === "profile" && (
          <div className="space-y-4 animate-fade-in">
            <MyProfile 
              currentUser={currentUser}
              onUpdateProfile={(updatedData) => {
                setCurrentUser((prev) => prev ? { ...prev, ...updatedData } : null);
              }}
              overallProgressPct={overallProgress.percent}
              currentStreak={streakActive}
              subscriptionTier={subscriptionTier}
              onUpgradeClick={() => setShowPlansModal(true)}
              totalHoursStudied={totalHoursStudied}
            />
          </div>
        )}

      </main>

      {/* ── RICH NOTES POPUP MODAL ───────────────────────── */}
      {noteChapterId && (
        <NotesEditor 
          chapterId={noteChapterId}
          chapterName={st?.chapterNames?.[noteChapterId] || "Chapter Notebook"}
          initialNote={getTopic(noteChapterId).note || ""}
          initialImages={getTopic(noteChapterId).images || []}
          onSave={(noteText, connectedPhotos) => {
            setTopic(noteChapterId, { note: noteText, images: connectedPhotos });
            setNoteChapterId(null);
          }}
          onClose={() => setNoteChapterId(null)}
        />
      )}

      {/* ── ANIMATED FIRST-TIME ONBOARDING TUTORIAL ───────── */}
      {showTutorial && currentUser && (
        <AnimatedTutorial 
          currentUser={currentUser}
          onClose={() => {
            if (currentUser) {
              try {
                localStorage.setItem(`cafinal_tutorial_shown:${currentUser.uid}`, "true");
              } catch {}
            }
            setShowTutorial(false);
          }}
        />
      )}

      {/* ── KEYBOARD SHORTCUTS CHEATSHEET OVERLAY ─────────── */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowShortcuts(false)}>
          <div className="w-full max-w-xs bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-xl p-5 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h4 className="font-extrabold text-sm border-b dark:border-zinc-800 pb-2 mb-3 text-stone-900 dark:text-stone-50">Keyboard Shortcuts cheatsheet</h4>
            <div className="space-y-3.5 text-xs text-stone-600 dark:text-zinc-400 select-none">
              <div className="flex justify-between items-baseline border-b border-dashed dark:border-zinc-800 pb-1">
                <span className="font-bold">Show Cheatsheet</span>
                <kbd className="bg-stone-100 dark:bg-zinc-800 px-1 rounded border">H</kbd>
              </div>
              <div className="flex justify-between items-baseline border-b border-dashed dark:border-zinc-800 pb-1">
                <span className="font-bold">Toggle Compact List</span>
                <kbd className="bg-stone-100 dark:bg-zinc-800 px-1 rounded border">C</kbd>
              </div>
              <div className="flex justify-between items-baseline border-b border-dashed dark:border-zinc-800 pb-1">
                <span className="font-bold">Global Find Notes</span>
                <kbd className="bg-stone-100 dark:bg-zinc-800 px-1 rounded border">F</kbd>
              </div>
            </div>
            <button 
              onClick={() => setShowShortcuts(false)}
              className="mt-5 w-full bg-stone-950 font-bold hover:bg-stone-850 dark:bg-stone-100 dark:text-zinc-950 rounded-xl py-2 text-xs border-none cursor-pointer"
            >
              Back to study workspace
            </button>
          </div>
        </div>
      )}

      {/* ── GLOBAL NOTES SEARCH OVERLAY DRAWER ─────────────── */}
      {showSearchDrawer && (
        <GlobalNotesSearch 
          topicData={st.topicData || {}}
          chapterNames={st.chapterNames || {}}
          onSelectChapter={(id) => {
            // Find relevant subject to focus automatic list navigation
            let parentSubjectId = null;
            for (const s of SUBJECT_DEFS) {
              const ids = s.sets ? s.sets.flatMap(set => getOrder(`${s.id}_${set.id}`)) : getOrder(s.id);
              if (ids.includes(id)) {
                parentSubjectId = s.id;
                break;
              }
            }
            if (parentSubjectId) {
              setSelectedSubjectId(parentSubjectId);
              setActiveTab("subjects");
              // Open specific edit notes trigger modal directly!
              setTimeout(() => setNoteChapterId(id), 200);
            }
          }}
          onClose={() => setShowSearchDrawer(false)}
        />
      )}

      {/* ── SUBSCRIPTION LOCK WARNING MODAL ────────────────── */}
      {showSubscriptionLockModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowSubscriptionLockModal(null)}>
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-indigo-500/10 text-indigo-500 rounded-xl flex items-center justify-center text-2xl shadow-inner">
                🔒
              </div>
              <h3 className="text-base font-black text-stone-900 dark:text-white font-sans tracking-tight">
                Upgrade Plan Needed
              </h3>
              <p className="text-xs text-stone-550 dark:text-zinc-400 leading-relaxed">
                {showSubscriptionLockModal === "pomodoro" ? (
                  <>The <strong>Pomodoro Study Clock</strong> is a Pro-level focus tool. Upgrade to Pro/Elite/Supreme to unlock focus sessions.</>
                ) : showSubscriptionLockModal === "analytics" ? (
                  <>The <strong>Syllabus Analytics Dashboard</strong> is an Elite-level analysis tool. Upgrade to Elite/Supreme to unlock detailed charts.</>
                ) : (
                  <>The <strong>Spaced study planner scheduler</strong> is a Supreme-level advanced tool. Upgrade to Supreme Tier to unlock scheduling.</>
                )}
              </p>
            </div>

            <div className="mt-6 space-y-2">
              <button
                onClick={() => {
                  setShowPlansModal(true);
                  setShowSubscriptionLockModal(null);
                }}
                className="w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl bg-indigo-600 hover:bg-indigo-700 text-stone-50 border-none cursor-pointer text-center block transition-all shadow-lg shadow-indigo-500/10 hover:scale-[1.01]"
              >
                View Plans & Upgrade →
              </button>
              <button
                onClick={() => setShowSubscriptionLockModal(null)}
                className="w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-stone-600 dark:text-zinc-300 border-none cursor-pointer"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PLANS COMPARISON OVERLAY MODAL ────────────────── */}
      {showPlansModal && (
        <div 
          className="fixed inset-0 bg-stone-900/70 dark:bg-black/95 backdrop-blur-md overflow-y-auto flex items-start justify-center p-3 sm:p-6 z-50 animate-fade-in pb-12" 
          onClick={() => setShowPlansModal(false)}
        >
          <div 
            className="w-full max-w-7xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-2xl relative my-4 sm:my-8 text-left"
            onClick={e => e.stopPropagation()}
          >
            {/* Close Button - 44px touch target for mobile ease of use */}
            <button 
              onClick={() => setShowPlansModal(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 text-stone-500 dark:text-zinc-400 hover:text-stone-850 dark:hover:text-zinc-100 bg-stone-200/60 dark:bg-zinc-800/60 hover:bg-stone-300/60 w-11 h-11 flex items-center justify-center rounded-full border-none cursor-pointer text-sm font-extrabold z-10 transition-transform active:scale-95"
              title="Close Plans Comparison"
            >
              ✕
            </button>

            {/* Modal Title Banner */}
            <div className="mb-6 pb-4 border-b border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mt-2">
              <div>
                <h2 className="text-sm sm:text-base font-black text-stone-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                  <span>Premium Learning Plans</span>
                  <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold normal-case tracking-normal">Razorpay Secure</span>
                </h2>
                <p className="text-[10px] sm:text-xs text-stone-500 dark:text-zinc-400 mt-1 max-w-xl leading-relaxed">
                  Unlock pro study features like high-contrast focus logs, customized syllabi trackers, and spaced analytics calendar integrations.
                </p>
              </div>
              {isAdmin && (
                <div className="flex flex-col items-start sm:items-end gap-1.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleResetVerifiedTiers}
                    className="px-3 py-1 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 text-[9px] font-black uppercase rounded-lg border border-rose-200/50 dark:border-rose-800/40 cursor-pointer transition-all self-stretch sm:self-auto text-center"
                  >
                    🔐 Reset Test Locks (Lock Plans)
                  </button>
                  <span className="text-[9px] font-bold text-stone-400 dark:text-zinc-500 text-left sm:text-right">
                    Test Hint: Enter any <code className="font-mono bg-stone-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-[8px] border dark:border-zinc-800">pay_...</code> ID to instant-verify & unlock.
                  </span>
                </div>
              )}
            </div>

            {/* Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {(() => {
                const PLAN_FEATURES_LIST = [
                  { key: "todo", label: "📋 To-do Checklist Manager" },
                  { key: "velocity", label: "⚡ Revision Velocity Metrics" },
                  { key: "streak", label: "🔥 Daily Streak Tracker" },
                  { key: "syllabus", label: "📚 Complete Syllabus Checklist" },
                  { key: "pomodoro", label: "⏱️ Pomodoro Focus Clock" },
                  { key: "analytics", label: "📊 Syllabus Analytics Dashboard" },
                  { key: "study-plan", label: "📆 AI Study Repeat Planner" },
                  { key: "social", label: "👥 Social Peer Hubs" }
                ];

                const cards = [
                  {
                    key: "free" as const,
                    badge: "Syllabus Pass",
                    badgeColor: "text-stone-400 dark:text-zinc-500",
                    activeCardStyle: "bg-white dark:bg-zinc-850 border-stone-950 dark:border-white ring-2 ring-stone-950/10 dark:ring-white/10",
                    accentColor: "text-stone-900 dark:text-white",
                    subText: "/ forever",
                    tagline: null,
                    focusBorder: "",
                    btnColActive: "",
                    btnColInactive: "",
                    btnColVerify: ""
                  },
                  {
                    key: "pro" as const,
                    badge: "Focus Mode",
                    badgeColor: "text-indigo-650 dark:text-indigo-400 block",
                    activeCardStyle: "bg-white dark:bg-zinc-850 border-indigo-650 dark:border-indigo-400 ring-2 ring-indigo-500/10",
                    accentColor: "text-indigo-650 dark:text-indigo-400",
                    subText: "/ month",
                    tagline: null,
                    focusBorder: "focus:border-indigo-500",
                    btnColActive: "bg-indigo-650 hover:bg-indigo-750 text-white",
                    btnColInactive: "bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 text-indigo-650 dark:text-indigo-400 border-indigo-200",
                    btnColVerify: "bg-indigo-650 hover:bg-indigo-750"
                  },
                  {
                    key: "elite" as const,
                    badge: "Visual Analytics",
                    badgeColor: "text-amber-655 dark:text-amber-400 block",
                    activeCardStyle: "bg-white dark:bg-zinc-850 border-amber-500 dark:border-amber-400 ring-2 ring-amber-500/10",
                    accentColor: "text-amber-655 dark:text-amber-400",
                    subText: "/ month",
                    tagline: null,
                    focusBorder: "focus:border-amber-500",
                    btnColActive: "bg-amber-600 hover:bg-amber-700 text-white",
                    btnColInactive: "bg-amber-50 hover:bg-amber-100 dark:bg-amber-955/40 dark:hover:bg-amber-900/40 text-amber-655 dark:text-amber-400 border-amber-200",
                    btnColVerify: "bg-amber-600 hover:bg-amber-700"
                  },
                  {
                    key: "supreme" as const,
                    badge: "Supreme Pass",
                    badgeColor: "text-purple-655 dark:text-purple-400 block font-bold",
                    activeCardStyle: "bg-white dark:bg-zinc-850 border-purple-500 dark:border-purple-400 ring-2 ring-purple-500/15",
                    accentColor: "text-purple-655 dark:text-purple-400",
                    subText: "/ month",
                    tagline: "Unlimited Access",
                    focusBorder: "focus:border-purple-500",
                    btnColActive: "bg-purple-600 hover:bg-purple-700 text-white",
                    btnColInactive: "bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900/40 text-purple-650 dark:text-purple-400 border-purple-200",
                    btnColVerify: "bg-purple-600 hover:bg-purple-705"
                  },
                  {
                    key: "nov26" as const,
                    badge: "Nov '26 Prep Pass",
                    badgeColor: "text-amber-655 dark:text-amber-400 block font-bold",
                    activeCardStyle: "bg-white dark:bg-zinc-850 border-amber-600 dark:border-amber-400 ring-2 ring-amber-500/15",
                    accentColor: "text-amber-600 dark:text-amber-400",
                    subText: "/ one-time",
                    tagline: "Nov'26 Students Special",
                    focusBorder: "focus:border-amber-600",
                    btnColActive: "bg-amber-600 hover:bg-amber-700 text-white",
                    btnColInactive: "bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 text-amber-655 dark:text-amber-400 border-amber-200",
                    btnColVerify: "bg-amber-600 hover:bg-amber-700"
                  }
                ];

                return cards.map((card) => {
                  const tier = card.key;
                  const isActive = subscriptionTier === tier;
                  const isVerified = verifiedTiers.includes(tier);
                  const config = plansConfig[tier];

                  return (
                    <div 
                      key={tier} 
                      className={`p-5 rounded-2xl flex flex-col justify-between border relative transition-all ${
                        isActive 
                          ? card.activeCardStyle 
                          : "bg-white dark:bg-zinc-900/60 border-stone-200 dark:border-zinc-800"
                      }`}
                    >
                      {card.tagline && (
                        <span className="absolute -top-3.5 right-4 text-[9px] uppercase font-black text-white bg-indigo-600/95 px-2 py-0.5 rounded-md tracking-wider">
                          {card.tagline}
                        </span>
                      )}
                      {isActive && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[9px] uppercase font-black bg-stone-900 dark:bg-white text-white dark:text-zinc-950 px-2.5 py-0.5 rounded-full tracking-wider border border-stone-200 dark:border-zinc-800">
                          Current Active
                        </span>
                      )}
                      <div>
                        <div className="pb-4 border-b border-stone-150 dark:border-zinc-800">
                          <span className={`text-[9px] font-black uppercase tracking-widest block ${card.badgeColor}`}>
                            {card.badge}
                          </span>
                          <h3 className="text-sm font-black text-stone-905 dark:text-white mt-1">
                            {config ? config.name : ""}
                          </h3>
                          <div className="mt-2 flex items-baseline">
                            <span className="text-xl font-black text-stone-900 dark:text-white mt-1 select-none">
                              ₹{config ? config.price : 0}
                            </span>
                            <span className="text-[10px] text-stone-400 dark:text-zinc-500 font-medium ml-1">
                              {card.subText}
                            </span>
                          </div>
                        </div>

                        <div className="py-2 space-y-3">
                          <p className="text-[11px] text-stone-500 dark:text-zinc-400 leading-relaxed min-h-[44px]">
                            {config ? config.description : ""}
                          </p>
                          <div className="space-y-2 border-t border-stone-100 dark:border-zinc-850/50 pt-3 text-[11px]">
                            {PLAN_FEATURES_LIST.map((feat) => {
                              const isEnabled = config ? config.features.includes(feat.key as any) : false;
                              if (isEnabled) {
                                return (
                                  <div key={feat.key} className="flex items-center gap-2 text-stone-850 dark:text-zinc-300">
                                    <span className="text-emerald-500 font-extrabold">✓</span>
                                    <span>{feat.label}</span>
                                  </div>
                                );
                              } else {
                                return (
                                  <div key={feat.key} className="flex items-center gap-2 text-stone-400 dark:text-zinc-550 line-through decoration-stone-205 dark:decoration-zinc-800 opacity-60">
                                    <span className="text-stone-300 dark:text-zinc-700">✗</span>
                                    <span>{feat.label}</span>
                                  </div>
                                );
                              }
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 mt-4">
                        {tier === "free" ? (
                          <button
                            disabled
                            className="w-full py-2 font-bold text-xs uppercase tracking-wide rounded-xl bg-stone-100 dark:bg-zinc-800 text-stone-400 dark:text-zinc-500/70 cursor-not-allowed border-none"
                          >
                            Active Free Plan
                          </button>
                        ) : isVerified ? (
                          <button
                            onClick={() => handleSetSubscriptionTier(tier)}
                            className={`w-full py-2 font-bold text-xs uppercase tracking-wide rounded-xl border transition-all ${
                              isActive
                                ? "bg-stone-950 dark:bg-white text-white dark:text-zinc-950 border-transparent cursor-default"
                                : card.btnColInactive || "bg-indigo-55 hover:bg-indigo-100 dark:bg-indigo-950 text-indigo-450"
                            }`}
                          >
                            {isActive ? "Current Active" : `Activate Plan`}
                          </button>
                        ) : (
                          <>
                            <a
                              href={PLAN_PAYMENT_LINKS[tier as keyof typeof PLAN_PAYMENT_LINKS]}
                              target="_blank"
                              referrerPolicy="no-referrer"
                              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-stone-55 font-bold text-[10px] uppercase tracking-wider text-center rounded-xl block transition-all hover:scale-[1.01]"
                            >
                              Pay ₹{config ? config.price : 0} via Razorpay 💳
                            </a>
                            
                            <div className="mt-2 pt-2 border-t border-stone-150 dark:border-zinc-850/50 space-y-1.5">
                              <label className="text-[9px] font-black uppercase text-stone-550 dark:text-zinc-400 block tracking-wider">
                                Already Paid? Auto-Verify ID
                              </label>
                              <div className="flex flex-col gap-1.5">
                                <input
                                  type="text"
                                  placeholder="pay_abcdefghijklmn"
                                  value={razorpayIdInputs[tier as keyof typeof razorpayIdInputs] || ""}
                                  onChange={(e) => setRazorpayIdInputs(prev => ({ ...prev, [tier]: e.target.value }))}
                                  className={`w-full px-3 py-1.5 text-[10px] rounded-lg border border-stone-200 dark:border-zinc-800 dark:bg-zinc-950 text-stone-900 dark:text-white outline-none font-mono focus:border-indigo-505 ${card.focusBorder}`}
                                  disabled={verifyingTier === tier}
                                />
                                <button
                                  onClick={() => handleVerifyPayment(tier)}
                                  disabled={verifyingTier === tier || !razorpayIdInputs[tier as keyof typeof razorpayIdInputs]}
                                  className={`w-full py-1.5 text-[9px] font-extrabold uppercase text-white rounded-lg border border-transparent cursor-pointer transition disabled:opacity-40 flex items-center justify-center whitespace-nowrap select-none ${card.btnColVerify}`}
                                >
                                  {verifyingTier === tier ? "..." : "Verify"}
                                </button>
                              </div>
                              {verificationError[tier as keyof typeof verificationError] && (
                                <p className="text-[8px] text-red-500 font-bold leading-tight">
                                  {verificationError[tier as keyof typeof verificationError]}
                                </p>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Bottom Close Action for easier mobile interaction */}
            <div className="mt-8 pt-6 border-t border-stone-200 dark:border-zinc-805 flex justify-center">
              <button
                type="button"
                onClick={() => setShowPlansModal(false)}
                className="w-full sm:w-auto px-8 py-3 bg-stone-200/80 hover:bg-stone-300/80 dark:bg-zinc-800 dark:hover:bg-zinc-700/80 text-stone-850 dark:text-stone-100 text-xs font-black uppercase tracking-wider rounded-xl border-none cursor-pointer transition active:scale-95 shadow-2xs"
              >
                Close Comparison
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
    </ThemeContext.Provider>
  );
}

// ── DOUBLE-DECKED SUB-CHAPTER COMPONENT CONTAINER ─────────
interface ChapterRowProps {
  key?: any;
  id: string;
  name: string;
  topic: TopicData;
  compact: boolean;
  reorder: boolean;
  index: number;
  totalCount: number;
  onMove: (dir: number) => void;
  onDelete: () => void;
  onStatusChange: (status: "pending" | "inprogress" | "done") => void;
  onPriorityChange: (pri: "high" | "medium" | "low") => void;
  onClassChange: (att: boolean) => void;
  onNotesTrigger: () => void;
  onRevisionChange: (key: string, val: boolean) => void;
  onPomodoroTrigger: () => void;
}

function ChapterRow({
  id,
  name,
  topic,
  compact,
  reorder,
  index,
  totalCount,
  onMove,
  onDelete,
  onStatusChange,
  onPriorityChange,
  onClassChange,
  onNotesTrigger,
  onRevisionChange,
  onPomodoroTrigger
}: ChapterRowProps) {
  const isDone = topic.status === "done";
  const stStyle = STATUS_STYLE[topic.status || "pending"];
  const prStyle = PRI_STYLE[topic.priority || "medium"];

  if (reorder) {
    return (
      <div className="p-3 border rounded-xl flex items-center justify-between gap-3 bg-stone-50/50 dark:bg-zinc-800/40 divide-stone-100 dark:divide-zinc-800">
        <div className="flex items-center gap-1">
          <button 
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="p-1 rounded bg-stone-100 dark:bg-zinc-800 disabled:opacity-30 border dark:border-zinc-700 cursor-pointer"
          >
            <ArrowUp size={12} />
          </button>
          <button 
            disabled={index === totalCount - 1}
            onClick={() => onMove(1)}
            className="p-1 rounded bg-stone-100 dark:bg-zinc-800 disabled:opacity-30 border dark:border-zinc-700 cursor-pointer"
          >
            <ArrowDown size={12} />
          </button>
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-xs font-semibold text-slate-900 dark:text-white block truncate">{name}</span>
        </div>
        <button 
          onClick={onDelete}
          className="text-[10px] font-bold text-red-500 hover:text-red-400 border dark:border-zinc-800 px-2.5 py-1 rounded cursor-pointer"
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <div 
      className={`p-3 border rounded-xl flex ${compact ? "flex-col md:flex-row md:items-center md:justify-between" : "flex-col"} gap-2 bg-white dark:bg-zinc-900/60 transition-all ${
        isDone ? "opacity-60 dark:opacity-50" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <h6 className={`text-xs font-bold leading-snug tracking-tight ${isDone ? "line-through text-stone-400" : "text-stone-900 dark:text-white"} break-words`}>
          {name}
        </h6>
      </div>

      <div className="flex gap-2 items-center flex-wrap w-full md:w-auto justify-start md:justify-end">
        {/* Status trigger */}
        <button 
          onClick={() => {
            const next = STATUS_SEQ[(STATUS_SEQ.indexOf(topic.status || "pending") + 1) % 3];
            onStatusChange(next);
          }}
          className={`text-[10px] font-extrabold px-2 py-1 rounded-full border cursor-pointer transition ${stStyle.bg} ${stStyle.border}`}
          style={{ color: stStyle.c }}
        >
          {stStyle.label}
        </button>

        {/* Priority trigger */}
        <button 
          onClick={() => {
            const next = PRI_SEQ[(PRI_SEQ.indexOf(topic.priority || "medium") + 1) % 3];
            onPriorityChange(next);
          }}
          className={`text-[10px] font-extrabold px-2 py-1 rounded-full border cursor-pointer transition ${prStyle.bg} ${prStyle.border}`}
          style={{ color: prStyle.c }}
        >
          {prStyle.label}
        </button>

        {/* Classroom indicator */}
        <button 
          onClick={() => onClassChange(!topic.classAttended)}
          className={`text-[10px] font-bold px-2 py-1 rounded-full border cursor-pointer transition ${
            topic.classAttended 
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
              : "bg-stone-50 dark:bg-zinc-800/40 text-stone-400 dark:text-zinc-500 dark:border-zinc-800"
          }`}
        >
          🎓 Class {topic.classAttended ? "✓" : ""}
        </button>

        {/* Pomodoro Timer button */}
        <button 
          onClick={onPomodoroTrigger}
          className="text-[10px] font-bold text-indigo-600 dark:text-[#818cf8] border border-transparent hover:border-indigo-500 hover:bg-indigo-500/5 px-2 py-1 rounded-full transition cursor-pointer"
        >
          ⏱ Focus Block
        </button>

        {/* Draft Notebook trigger */}
        <button 
          onClick={onNotesTrigger}
          className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border cursor-pointer flex items-center gap-1 transition ${
            topic.note 
              ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-600 dark:text-yellow-400" 
              : "bg-stone-50 dark:bg-zinc-800/40 text-stone-400 dark:text-zinc-500 dark:border-zinc-800"
          }`}
        >
          <FileText size={10} /> {topic.note ? "Notes ✓" : "+ Notes"}
        </button>

        {/* Spaced revision checkboxes */}
        <div className="flex items-center gap-1 ml-auto">
          {["r1", "r2", "r3"].map((revKey, idx) => {
            const isActive = !!(topic as any)[revKey];
            const revPreset = REVISION_COLORS[idx];
            return (
              <button 
                key={revKey}
                onClick={() => {
                  const currentVal = !isActive;
                  onRevisionChange(revKey, currentVal);
                  // Auto mark parent progress as doing or done on R3 toggle
                  if (currentVal) {
                    if (revKey === "r3") onStatusChange("done");
                    else if (topic.status === "pending") onStatusChange("inprogress");
                  }
                }}
                className={`w-6 h-6 rounded flex items-center justify-center font-bold text-[9px] cursor-pointer border transition-all ${
                  isActive 
                    ? revPreset.onBg 
                    : "bg-stone-55 dark:bg-zinc-800/40 text-stone-400 border-stone-200 dark:border-zinc-800"
                }`}
                title={`Mark Revision ${idx + 1}`}
              >
                R{idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Custom simple helper for theme-aware options
function ThemeSelector() {
  const { darkMode, toggleDark } = useContext(ThemeContext);
  
  return (
    <div className="flex items-center gap-2">
      {/* Light / Dark Mode Toggle Button */}
      <button 
        onClick={toggleDark}
        className="flex items-center justify-center gap-1 border border-stone-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 rounded-full py-1 px-2.5 hover:bg-stone-50 dark:hover:bg-zinc-850 cursor-pointer font-extrabold text-[9px] uppercase tracking-wider transition active:scale-95 text-stone-700 dark:text-neutral-200 shadow-3xs"
        title="Toggle Light/Dark Theme"
      >
        <span>{darkMode ? "☀️ Light" : "🌙 Dark"}</span>
      </button>
    </div>
  );
}

function DarkToggle() {
  return <ThemeSelector />;
}

function LockedFeaturePlaceholder({ 
  featureName, 
  requiredTier, 
  onUpgradeClick 
}: { 
  featureName: string; 
  requiredTier: "pro" | "elite" | "supreme"; 
  onUpgradeClick: () => void; 
}) {
  const tierColors = {
    pro: { bg: "bg-indigo-500/10", border: "border-indigo-500/30", text: "text-indigo-600 dark:text-indigo-400" },
    elite: { bg: "bg-amber-500/10", border: "border-amber-500/30", text: "text-amber-600 dark:text-amber-400" },
    supreme: { bg: "bg-purple-500/10", border: "border-purple-500/30", text: "text-purple-600 dark:text-purple-400" }
  };
  
  const col = tierColors[requiredTier];
  
  return (
    <div className="py-12 px-6 border border-stone-200 dark:border-zinc-800 rounded-3xl bg-white dark:bg-zinc-900 shadow-xl max-w-lg mx-auto text-center space-y-5 my-8 select-none">
      <div className="mx-auto w-16 h-16 bg-stone-50 dark:bg-zinc-850 rounded-2xl flex items-center justify-center text-3xl shadow-inner">
        🔒
      </div>
      <div>
        <span className={`text-[10px] uppercase font-black tracking-widest px-2.5 py-1 ${col.bg} ${col.text} border ${col.border} rounded-full`}>
          Premium Feature
        </span>
        <h3 className="text-lg font-black mt-3 text-stone-900 dark:text-white font-sans tracking-tight">
          Unlock {featureName}
        </h3>
        <p className="text-xs text-stone-550 dark:text-zinc-400 mt-2 max-w-sm mx-auto leading-relaxed">
          The requested {featureName} is locked under your current plan. Upgrade to the <span className="capitalize font-extrabold">{requiredTier} Version</span> to gain instant unlimited access.
        </p>
      </div>
      
      <div className="pt-2">
        <button
          onClick={onUpgradeClick}
          className="w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl bg-indigo-600 hover:bg-indigo-700 text-stone-50 border-none cursor-pointer shadow-lg shadow-indigo-500/10 active:scale-[0.98] transition-all"
        >
          Upgrade to {requiredTier} Plan →
        </button>
      </div>
    </div>
  );
}
