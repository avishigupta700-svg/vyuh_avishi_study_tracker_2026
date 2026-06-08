import React, { useState } from "react";
import { 
  User, 
  Mail, 
  Lock, 
  Check, 
  AlertCircle, 
  Send, 
  Smile, 
  Sparkles, 
  KeyRound, 
  ShieldCheck, 
  Share2, 
  Trophy, 
  Flame, 
  Copy, 
  Zap, 
  LockKeyhole,
  ExternalLink 
} from "lucide-react";
import { auth } from "../firebase";
import { updateProfile, updatePassword, sendPasswordResetEmail } from "firebase/auth";
import { Achievements } from "./Achievements";

interface MyProfileProps {
  currentUser: {
    uid: string;
    name: string;
    username: string;
    email?: string;
    photoURL?: string;
  } | null;
  onUpdateProfile: (updatedData: { name: string; photoURL: string }) => void;
  overallProgressPct: number;
  currentStreak: number;
  subscriptionTier: "free" | "pro" | "elite" | "supreme" | "nov26";
  onUpgradeClick: () => void;
  totalHoursStudied?: number;
}

const AVATAR_PRESETS = [
  { emoji: "🎓", name: "Scholar", gradient: "from-blue-500 to-indigo-600" },
  { emoji: "🦉", name: "Sage Owl", gradient: "from-amber-400 to-orange-500" },
  { emoji: "🦁", name: "Focus Lion", gradient: "from-rose-500 to-red-600" },
  { emoji: "🎒", name: "Striver", gradient: "from-emerald-400 to-teal-600" },
  { emoji: "🦊", name: "Wise Fox", gradient: "from-orange-400 to-amber-600" },
  { emoji: "🐨", name: "Deep Solver", gradient: "from-sky-450 to-indigo-500" },
  { emoji: "💻", name: "Hack Coder", gradient: "from-indigo-500 to-purple-600" },
  { emoji: "🌟", name: "Star Achiever", gradient: "from-violet-500 to-pink-500" },
];

export function MyProfile({ 
  currentUser, 
  onUpdateProfile, 
  overallProgressPct, 
  currentStreak, 
  subscriptionTier, 
  onUpgradeClick,
  totalHoursStudied = 0
}: MyProfileProps) {
  const [displayName, setDisplayName] = useState(currentUser?.name || "");
  const [avatarInput, setAvatarInput] = useState(currentUser?.photoURL || "🎓");
  const [showCustomAvatarUrl, setShowCustomAvatarUrl] = useState(
    currentUser?.photoURL ? !AVATAR_PRESETS.some(p => p.emoji === currentUser.photoURL) : false
  );

  React.useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.name || "");
      setAvatarInput(currentUser.photoURL || "🎓");
      setShowCustomAvatarUrl(
        currentUser.photoURL ? !AVATAR_PRESETS.some(p => p.emoji === currentUser.photoURL) : false
      );
    }
  }, [currentUser?.uid]);
  
  // Password states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Status feedback
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [resetEmailSuccess, setResetEmailSuccess] = useState("");
  const [resetEmailError, setResetEmailError] = useState("");
  const [resetEmailLoading, setResetEmailLoading] = useState(false);

  const [referSuccess, setReferSuccess] = useState(false);

  // Determine current active preset
  const activePreset = AVATAR_PRESETS.find(p => p.emoji === avatarInput);

  // Leaders calculation for rank tracking
  const peersList = [
    { name: "CA Avishi Gupta", progress: 95, username: "avishi_gupta", emoji: "🦉" },
    { name: "Rohan K.", progress: 78, username: "rohan_ca", emoji: "🎒" },
    { name: currentUser?.name || "You", progress: overallProgressPct, username: currentUser?.username || "learner", emoji: avatarInput, isSelf: true },
    { name: "Meera Shah", progress: 61, username: "meera_auditing", emoji: "🦊" },
    { name: "Aman Singhal", progress: 42, username: "tax_champ", emoji: "🎒" }
  ];
  
  // Sort peers by progress descending
  const sortedPeers = [...peersList].sort((a, b) => b.progress - a.progress);
  const userRankIdx = sortedPeers.findIndex(p => p.isSelf);
  const userRank = userRankIdx + 1;

  // Referral Code Generation
  const referralCode = `STUDY-${currentUser?.username?.toUpperCase() || "SOLVER"}-${currentUser?.uid?.substring(0, 5).toUpperCase() || "X1Y2"}`;
  const referralText = `Hey! Let's study together and crack our exams! Track your ICAI syllabus prep, daily streaks, and pomodoro focus blocks at CA Final Study Tracker. Enter referral code: ${referralCode} when you upgrade your preparation index! 🚀 Sign up now!`;

  const handleCopyReferral = () => {
    navigator.clipboard.writeText(referralText);
    setReferSuccess(true);
    setTimeout(() => setReferSuccess(false), 3000);
  };

  const handleUpdateProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setProfileError("Display name cannot be empty.");
      return;
    }
    
    setProfileError("");
    setProfileSuccess("");
    setProfileLoading(true);

    try {
      if (auth.currentUser) {
        const cleanName = displayName.trim();
        const cleanPhotoURL = avatarInput.trim();

        // Write to Firebase Auth
        await updateProfile(auth.currentUser, {
          displayName: cleanName,
          photoURL: cleanPhotoURL
        });

        // Write to local cache to ensure immediate and stable update
        try {
          localStorage.setItem(`ca_user_profile:${auth.currentUser.uid}`, JSON.stringify({
            name: cleanName,
            photoURL: cleanPhotoURL
          }));
        } catch {}

        onUpdateProfile({
          name: cleanName,
          photoURL: cleanPhotoURL
        });

        setProfileSuccess("Your profile details have been successfully updated!");
      } else {
        setProfileError("No authenticated active session discovered.");
      }
    } catch (err: any) {
      console.error(err);
      setProfileError(err.message || "Failed to update profile details.");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleManualPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim()) {
      setPasswordError("Password field cannot be empty.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match. Please verify.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Password should be at least 6 characters.");
      return;
    }

    setPasswordError("");
    setPasswordSuccess("");
    setPasswordLoading(true);

    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword);
        setPasswordSuccess("Secure password reset successfully initiated. Use your new credential for future logins.");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordError("No authenticated active user session found.");
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === "auth/requires-recent-login") {
        setPasswordError("For security purposes, this operation requires a recent login. Please log out and sign back in to change your password.");
      } else {
        setPasswordError(err.message || "Failed to reset password.");
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleResetEmailTrigger = async () => {
    if (!currentUser?.email) return;

    setResetEmailError("");
    setResetEmailSuccess("");
    setResetEmailLoading(true);

    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      setResetEmailSuccess(`Password recovery instructions successfully transmitted to ${currentUser.email}. Check your spam/junk folder.`);
    } catch (err: any) {
      console.error(err);
      setResetEmailError(err.message || "Could not issue password retrieval dispatch.");
    } finally {
      setResetEmailLoading(false);
    }
  };

  const getPlanBadgeStyles = (tier: string) => {
    switch(tier) {
      case "pro":
        return "bg-indigo-50 border-indigo-200 dark:bg-indigo-950/45 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400";
      case "elite":
        return "bg-amber-50 border-amber-200 dark:bg-amber-950/45 dark:border-amber-800 text-amber-700 dark:text-amber-400";
      case "supreme":
        return "bg-purple-50 border-purple-200 dark:bg-purple-950/45 dark:border-purple-850 text-purple-700 dark:text-purple-400";
      case "nov26":
        return "bg-orange-50 border-orange-200 dark:bg-orange-950/45 dark:border-orange-850 text-orange-700 dark:text-orange-400";
      default:
        return "bg-stone-50 border-stone-200 dark:bg-zinc-800/80 dark:border-zinc-700 text-stone-600 dark:text-zinc-400";
    }
  };

  const getPlanLabel = (tier: string) => {
    switch(tier) {
      case "pro": return "✨ Pro Account";
      case "elite": return "⚡ Elite Access";
      case "supreme": return "👑 Supreme Suite";
      case "nov26": return "🎓 Nov'26 Plan";
      default: return "🌱 Free Trial Plan";
    }
  };

  const isSupremeActive = subscriptionTier === "supreme" || subscriptionTier === "nov26";

  return (
    <div className="space-y-6">
      
      {/* 👤 PRIMARY PROFILE DETAILS HEADER CARD */}
      <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-6 shadow-sm overflow-hidden relative">
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-505/5 dark:bg-indigo-400/5 rounded-full blur-xl" />
        
        <div className="flex flex-col md:flex-row gap-6 items-center">
          
          {/* Avatar display widget */}
          <div className="relative group shrink-0">
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shadow-md border dark:border-zinc-800 bg-gradient-to-tr ${
              activePreset ? activePreset.gradient : "from-stone-105 to-stone-200 dark:from-zinc-800 dark:to-zinc-700"
            }`}>
              {avatarInput && avatarInput.startsWith("http") ? (
                <img 
                  src={avatarInput} 
                  alt="avatar" 
                  className="w-full h-full object-cover rounded-2xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span>{avatarInput || "🎓"}</span>
              )}
            </div>
          </div>

          <div className="text-center md:text-left space-y-1.5 flex-1 w-full">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <h3 className="text-base font-black text-stone-900 dark:text-white">
                {currentUser?.name || "Student Practitioner"}
              </h3>
              <span className="text-[10px] font-extrabold uppercase bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/50 dark:border-indigo-800/55 rounded-full tracking-wider text-indigo-700 dark:text-indigo-400 px-2.5 py-0.5">
                @{currentUser?.username || "learner"}
              </span>
            </div>
            
            <p className="text-xs text-stone-400 dark:text-zinc-500 flex items-center justify-center md:justify-start gap-1.5 font-mono">
              <Mail size={12} /> {currentUser?.email || "No email available"}
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
              <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase font-extrabold border px-2.5 py-0.5 rounded-full ${getPlanBadgeStyles(subscriptionTier)}`}>
                {getPlanLabel(subscriptionTier)}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                <ShieldCheck size={11} /> Verified profile session
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 🏆 ACCOMPLISHMENTS & ACHIEVEMENT BADGES */}
      <Achievements 
        currentStreak={currentStreak}
        totalHoursStudied={totalHoursStudied}
        overallProgressPct={overallProgressPct}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Column Left */}
        <div className="space-y-6">

          {/* 🔘 IDENTITY & AVATAR SETTINGS */}
          <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-5">
            <div className="pb-3 border-b border-stone-100 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smile className="w-4 h-4 text-indigo-500" />
                <h4 className="text-xs font-black uppercase text-stone-900 dark:text-white tracking-wider">
                  Identity & Visual Settings
                </h4>
              </div>
              <span className="text-[9px] font-semibold text-stone-400 uppercase">Self Customization</span>
            </div>

            <form onSubmit={handleUpdateProfileInfo} className="space-y-4">
              {/* Display Name Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-stone-550 dark:text-zinc-400 uppercase tracking-wider block">
                  Your Course Display Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-404 dark:text-zinc-500">
                    <User size={14} />
                  </span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 border outline-none rounded-xl bg-stone-50/50 dark:bg-zinc-950/20 border-stone-200 dark:border-zinc-800 focus:border-indigo-500 dark:focus:border-indigo-400 dark:text-white text-stone-900 font-medium transition-colors"
                    placeholder="Enter display name..."
                  />
                </div>
              </div>

              {/* Avatar Picker Choice */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-stone-550 dark:text-zinc-400 uppercase tracking-wider block">
                    Choose Avatar Icon
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextState = !showCustomAvatarUrl;
                      setShowCustomAvatarUrl(nextState);
                      if (nextState) {
                        // Clear the emoji so user can paste the URL directly
                        if (AVATAR_PRESETS.some(p => p.emoji === avatarInput)) {
                          setAvatarInput("");
                        }
                      } else {
                        // Reset to default scholar preset
                        setAvatarInput("🎓");
                      }
                    }}
                    className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 hover:underline bg-transparent border-none p-0 cursor-pointer"
                  >
                    {showCustomAvatarUrl ? "Choose Preset Icon" : "Use custom URL"}
                  </button>
                </div>

                {showCustomAvatarUrl ? (
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={avatarInput}
                      onChange={(e) => setAvatarInput(e.target.value)}
                      className="w-full text-xs px-3 py-2 border outline-none rounded-xl bg-stone-50/50 dark:bg-zinc-950/20 border-stone-200 dark:border-zinc-800 focus:border-indigo-500 dark:focus:border-indigo-400 dark:text-white text-stone-900 font-mono transition-colors"
                      placeholder="https://images.unsplash.com/photo-..."
                    />
                    <span className="text-[9px] text-stone-400 dark:text-zinc-500 block">
                      Paste an image web URL for a totally custom avatar look. This custom avatar will be displayed near the daily study inspiration card.
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_PRESETS.map((preset) => (
                      <button
                        key={preset.emoji}
                        type="button"
                        onClick={() => setAvatarInput(preset.emoji)}
                        className={`p-2 rounded-xl flex flex-col items-center justify-center border transition-all relative cursor-pointer hover:scale-[1.03] duration-150 ${
                          avatarInput === preset.emoji
                            ? "border-indigo-650 dark:border-indigo-400 bg-indigo-50/20 dark:bg-indigo-955/25 ring-2 ring-indigo-500/10"
                            : "border-stone-100 dark:border-zinc-800/80 bg-stone-50/35 dark:bg-zinc-900/20 hover:bg-stone-5 hover:border-stone-300 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span className="text-xl">{preset.emoji}</span>
                        <span className="text-[8px] text-stone-400 dark:text-zinc-500 text-center font-bold tracking-tight mt-1 truncate w-full">
                          {preset.name}
                        </span>
                        {avatarInput === preset.emoji && (
                          <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-400 flex items-center justify-center text-[6px] text-white">
                            ✓
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Profile notifications */}
              {profileError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/15 rounded-xl text-[10px] text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}
              {profileSuccess && (
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                  <Check size={12} className="shrink-0" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {/* Profile Submit */}
              <button
                type="submit"
                disabled={profileLoading}
                className={`w-full py-2.5 rounded-xl text-white font-extrabold uppercase text-[10px] tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5 border-none cursor-pointer ${
                  profileLoading ? "bg-stone-300 dark:bg-zinc-700 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/10 active:scale-95"
                }`}
              >
                {profileLoading ? (
                  <>Saving Profiles...</>
                ) : (
                  <>
                    <Check size={12} /> Save Settings
                  </>
                )}
              </button>
            </form>
          </div>

          {/* 🔑 DIRECT PASSWORD EDIT */}
          <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
            <div className="pb-3 border-b border-stone-100 dark:border-zinc-800 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500" />
              <h4 className="text-xs font-black uppercase text-stone-900 dark:text-white tracking-wider">
                Direct Password Management
              </h4>
            </div>

            <form onSubmit={handleManualPasswordReset} className="space-y-4">
              {/* New Password Item */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-stone-550 dark:text-zinc-400 uppercase tracking-wider block">
                  New Code Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-400 dark:text-zinc-500">
                    <KeyRound size={13} />
                  </span>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 border outline-none rounded-xl bg-stone-50/50 dark:bg-zinc-950/20 border-stone-200 dark:border-zinc-800 focus:border-indigo-500 dark:focus:border-indigo-400 dark:text-white text-stone-900 font-mono transition-colors"
                    placeholder="At least 6 characters..."
                  />
                </div>
              </div>

              {/* Confirm Password Item */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-stone-550 dark:text-zinc-400 uppercase tracking-wider block">
                  Re-type New Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-stone-400 dark:text-zinc-500">
                    <Check size={13} />
                  </span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 border outline-none rounded-xl bg-stone-50/50 dark:bg-zinc-950/20 border-stone-200 dark:border-zinc-800 focus:border-indigo-500 dark:focus:border-indigo-400 dark:text-white text-stone-900 font-mono transition-colors"
                    placeholder="Confirm password..."
                  />
                </div>
              </div>

              {/* Password Direct UI messaging callback */}
              {passwordError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/15 rounded-xl text-[10px] text-rose-600 dark:text-rose-400 font-medium flex items-start gap-1.5">
                  <AlertCircle size={12} className="shrink-0 mt-0.5" />
                  <span>{passwordError}</span>
                </div>
              )}
              {passwordSuccess && (
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-start gap-1.5">
                  <Check size={12} className="shrink-0 mt-0.5" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={passwordLoading}
                className={`w-full py-2.5 rounded-xl text-white font-extrabold uppercase text-[10px] tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer border-none ${
                  passwordLoading ? "bg-stone-300 dark:bg-zinc-700 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10 active:scale-95"
                }`}
              >
                {passwordLoading ? (
                  <>Re-saving Credentials...</>
                ) : (
                  <>
                    🔐 Overwrite Passkey
                  </>
                )}
              </button>
            </form>
          </div>

        </div>

        {/* Column Right */}
        <div className="space-y-6">

          {/* 🌟 PLAN & UPGRADE SETTINGS */}
          <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
            <div className="pb-3 border-b border-stone-100 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-black uppercase text-stone-900 dark:text-white tracking-wider">
                  Active Subscription Tier
                </h4>
              </div>
              <span className="text-[9px] font-black uppercase tracking-wider text-amber-600 bg-amber-500/10 dark:bg-amber-400/15 px-2 py-0.5 rounded-full">
                {subscriptionTier === "free" ? "Free" : "Premium"}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-stone-50/50 dark:bg-zinc-950/25 border border-stone-150 dark:border-zinc-800 space-y-3">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">Your active package</span>
                  <span className="text-sm font-black text-stone-900 dark:text-white">{getPlanLabel(subscriptionTier)}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-stone-550 uppercase tracking-widest block">Cost</span>
                  <span className="text-xs font-black text-indigo-650 dark:text-indigo-400">
                    {subscriptionTier === "free" ? "₹0 / Lifetime" : "Subscription Active"}
                  </span>
                </div>
              </div>

              <div className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed font-medium">
                {subscriptionTier === "free" && "You are running on a limited free trial plan. Unlocks spaced-repetition algorithms, daily logs, pomodoro intervals, and candidate peer peer hubs with an upgrade."}
                {subscriptionTier === "pro" && "All core checklist and basic evaluation routines are active. Upgrade to unlock spaced repetition planners & custom logs!"}
                {subscriptionTier === "elite" && "Advanced analytics overview dashboards and spacing algorithms are fully functional. Social leaderboards remain off."}
                {(subscriptionTier === "supreme" || subscriptionTier === "nov26") && "Excellent work! Every single utility, peer social leaderboards module and accountability workspace is unlocked."}
              </div>
            </div>

            {/* Upgrade action button */}
            <button
              onClick={onUpgradeClick}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-indigo-600 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-md shadow-indigo-600/15 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer border-none"
            >
              <Sparkles size={12} className="animate-pulse" />
              Upgrade Plan or View Benefits →
            </button>
          </div>

          {/* 👥 LEADERBOARD RANKING STANDING */}
          <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-4 relative overflow-hidden">
            <div className="pb-3 border-b border-stone-100 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-black uppercase text-stone-900 dark:text-white tracking-wider">
                  Leaderboard Standing Rank
                </h4>
              </div>
              <span className="text-[9px] font-bold text-stone-400 uppercase">Competitive standing</span>
            </div>

            {!isSupremeActive ? (
              <div className="space-y-4 relative">
                <div className="space-y-3 filter blur-[1px] select-none pointer-events-none opacity-50">
                  <div className="flex justify-between text-xs">
                    <span>Avishi Gupta</span>
                    <span>95%</span>
                  </div>
                  <div className="w-full bg-stone-100 dark:bg-zinc-800 h-2 rounded-full" />
                </div>

                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center space-y-2">
                  <LockKeyhole className="mx-auto text-purple-600 dark:text-purple-400 w-6 h-6 animate-bounce" />
                  <h5 className="text-[11px] font-black uppercase text-purple-700 dark:text-purple-400 tracking-wider">
                    Join Competitive Leaderboard Standings
                  </h5>
                  <p className="text-[10px] text-stone-600 dark:text-zinc-350 leading-relaxed font-medium">
                    The competitive student rank tracker and social group boards require a **Supreme Suite** or **Nov'26 Student Plan** upgrade.
                  </p>
                  <button 
                    onClick={onUpgradeClick}
                    className="mt-2 py-1.5 px-3 border border-purple-500/30 bg-purple-600/10 hover:bg-purple-600/20 text-purple-750 dark:text-purple-300 rounded-lg text-[9px] font-black uppercase tracking-wider transition cursor-pointer"
                  >
                    Unlock Leaderboards
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-900/40 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center text-amber-600 dark:text-amber-400 border border-amber-500/20 font-black text-lg shadow-sm">
                    #{userRank}
                  </div>
                  <div className="space-y-0.5">
                    <h5 className="text-[11px] font-black uppercase text-stone-900 dark:text-white tracking-wider">
                      Your standing rank: Rank #{userRank} of 5
                    </h5>
                    <p className="text-[10px] text-stone-500 dark:text-zinc-400 leading-normal font-medium">
                      Calculated real-time against accountability peers sharing modules tracking indices.
                    </p>
                  </div>
                </div>

                {/* Sub Leaders List */}
                <div className="space-y-1.5 pt-1">
                  {sortedPeers.map((peer, idx) => (
                    <div 
                      key={peer.username}
                      className={`p-2 rounded-xl flex items-center justify-between text-xs border ${
                        peer.isSelf 
                          ? "bg-amber-500/10 border-amber-500/30 dark:bg-amber-500/5 font-extrabold" 
                          : "bg-stone-50/50 dark:bg-zinc-950/20 border-stone-150 dark:border-zinc-800"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-stone-400 dark:text-zinc-500 w-4">#{idx + 1}</span>
                        <div className="text-xs select-none">{peer.emoji && peer.emoji.startsWith("http") ? "👤" : peer.emoji}</div>
                        <span className="truncate max-w-[120px]">{peer.name} {peer.isSelf && "(You)"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {peer.isSelf && (
                          <div className="flex items-center gap-0.5 text-orange-600 text-[10px] font-bold">
                            <Flame size={11} fill="currentColor" /> {currentStreak}d
                          </div>
                        )}
                        <span className="font-mono text-[11px] font-bold">{peer.progress}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 👥 REFER TO FRIENDS EXPANDED CARD */}
          <div className="bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
            <div className="pb-3 border-b border-stone-100 dark:border-zinc-800 flex items-center gap-2">
              <Share2 className="w-4 h-4 text-indigo-500" />
              <h4 className="text-xs font-black uppercase text-stone-900 dark:text-white tracking-wider">
                Refer Friends & Study Cohorts
              </h4>
            </div>

            <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 leading-relaxed">
              Unlock synchronized progress feeds alongside fellow final candidates! Copy your unique invitation pitch below and share with study mates.
            </p>

            <div className="p-3.5 rounded-xl bg-stone-50/50 dark:bg-zinc-950/25 border border-stone-150 dark:border-zinc-800 space-y-3 relative">
              <div className="flex justify-between items-center bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-stone-200 dark:border-zinc-800">
                <span className="font-mono text-xs font-black tracking-widest text-[#818cf8]">
                  {referralCode}
                </span>
                <span className="text-[9px] font-extrabold uppercase bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 px-2 py-0.5 rounded border border-indigo-200/50">
                  Referral code
                </span>
              </div>

              <p className="text-[10px] leading-relaxed italic text-stone-605 dark:text-zinc-400 bg-white/40 dark:bg-zinc-900/10 p-2.5 rounded-xl border border-dotted border-stone-200 dark:border-zinc-800">
                "{referralText}"
              </p>
            </div>

            {referSuccess && (
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <Check size={12} className="shrink-0" />
                <span>Referral clipboard copy successful! Share it with your friends.</span>
              </div>
            )}

            <button
              onClick={handleCopyReferral}
              className="w-full py-2 bg-transparent hover:bg-stone-50 dark:hover:bg-zinc-850 border border-indigo-500/25 dark:border-indigo-400/20 text-indigo-650 dark:text-indigo-450 font-black text-[10px] uppercase rounded-xl tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Copy size={11} /> Copy Invitation Pitch Text
            </button>
          </div>

          {/* REMOTE PASSWORD RETRIEVAL DISPATCH */}
          <div className="bg-gradient-to-tr from-amber-500/[0.04] to-indigo-500/[0.04] border border-dashed border-stone-200 dark:border-zinc-800/80 rounded-2xl p-5 space-y-3 relative overflow-hidden">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 shrink-0 mt-0.5">
                <Send size={15} />
              </div>
              <div className="space-y-1">
                <h5 className="text-[11px] font-black uppercase text-stone-900 dark:text-white tracking-wider">
                  Request Remote Recovery Link
                </h5>
                <p className="text-[10px] leading-relaxed text-stone-500 dark:text-zinc-400">
                  Prefer a regular remote password reset link over email? Trigger a secure reset dispatch to <strong className="font-mono text-stone-800 dark:text-zinc-300 font-medium">{currentUser?.email}</strong> directly.
                </p>
              </div>
            </div>

            {resetEmailError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/15 rounded-xl text-[10px] text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5">
                <AlertCircle size={12} className="shrink-0" />
                <span>{resetEmailError}</span>
              </div>
            )}
            {resetEmailSuccess && (
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-start gap-1.5">
                <Check size={12} className="shrink-0 mt-0.5" />
                <span>{resetEmailSuccess}</span>
              </div>
            )}

            <button
              onClick={handleResetEmailTrigger}
              disabled={resetEmailLoading}
              className={`w-full py-2 bg-transparent hover:bg-stone-200/40 dark:hover:bg-zinc-800 border border-indigo-500/25 dark:border-indigo-400/20 text-indigo-650 dark:text-indigo-400 font-black text-[10px] uppercase rounded-xl tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                resetEmailLoading ? "opacity-40 cursor-not-allowed" : ""
              }`}
            >
              <Sparkles size={11} /> 
              {resetEmailLoading ? "Transmitting dispatch..." : "Send Reset Email Instructions"}
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
