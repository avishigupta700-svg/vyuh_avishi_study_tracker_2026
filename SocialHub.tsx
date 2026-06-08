import { useState, useEffect, useContext } from "react";
import { Users, Trophy, Code, ArrowRight, UserPlus, Flame, Sparkles, Send, ShieldAlert, BadgeInfo } from "lucide-react";
import { ThemeContext } from "../App";

interface SocialHubProps {
  user: { uid: string; name: string; username: string };
  overallProgressPct: number;
  currentStreak: number;
}

interface Peer {
  username: string;
  name: string;
  progress: number;
  streak: number;
  lastActive: string;
  isSelf?: boolean;
}

export function SocialHub({ user, overallProgressPct, currentStreak }: SocialHubProps) {
  const { darkMode: dm } = useContext(ThemeContext);
  const T = dm ? {
    card: "bg-zinc-900 border-zinc-800",
    text: "text-stone-100",
    textSec: "text-zinc-400",
    textMuted: "text-zinc-500",
    subBg: "bg-zinc-850 border-zinc-800",
    input: "bg-zinc-800 border-zinc-700 text-stone-100",
    btn: "bg-zinc-800 hover:bg-zinc-700 text-stone-100 border-zinc-700"
  } : {
    card: "bg-white border-stone-200",
    text: "text-stone-900",
    textSec: "text-stone-600",
    textMuted: "text-stone-400",
    subBg: "bg-stone-50 border-stone-150",
    input: "bg-stone-50 border-stone-200 text-stone-900",
    btn: "bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200"
  };

  const [activeSegment, setActiveSegment] = useState<"leaderboard" | "groups">("leaderboard");
  const [groupCode, setGroupCode] = useState("");
  const [activeGroup, setActiveGroup] = useState<string | null>(() => {
    try { return localStorage.getItem("cafinal_groupcode") || null; } catch(e) { return null; }
  });
  const [chatMessage, setChatMessage] = useState("");
  const [groupChats, setGroupChats] = useState<{ id: string; user: string; text: string; time: string }[]>([
    { id: "1", user: "Rohan K.", text: "FR Module 3 is incredibly heavy, Ind AS 37 got me stuck, but I will push through!", time: "09:30 AM" },
    { id: "2", user: "CA Avishi Gupta", text: "Don't sweat Ind AS 37! Remember the basic criteria: present obligation, probable outflow, and reliable estimate. You'll nail it!", time: "10:15 AM" },
    { id: "3", user: "Meera Shah", text: "Did anyone lock R1 of Auditing Module 1 yet? Let's trace MCQ summaries.", time: "11:22 AM text" }
  ]);

  // Handle local simulation for leaderboard
  const [peers, setPeers] = useState<Peer[]>([
    { username: "rohan_ca", name: "Rohan K.", progress: 78, streak: 12, lastActive: "Just now" },
    { username: "meera_auditing", name: "Meera Shah", progress: 61, streak: 8, lastActive: "3m ago" },
    { username: "avishi_gupta", name: "CA Avishi Gupta", progress: 95, streak: 31, lastActive: "1h ago" },
    { username: "tax_champ", name: "Aman Singhal", progress: 42, streak: 4, lastActive: "Yesterday" }
  ]);

  useEffect(() => {
    // Inject self into leaderboard
    setPeers(prev => {
      const filtered = prev.filter(p => p.username !== user.username);
      return [
        ...filtered,
        {
          username: user.username,
          name: `${user.name} (You)`,
          progress: overallProgressPct,
          streak: currentStreak,
          lastActive: "Active",
          isSelf: true
        }
      ].sort((a, b) => b.progress - a.progress);
    });
  }, [user.username, user.name, overallProgressPct, currentStreak]);

  const joinGroup = () => {
    if (!groupCode.trim()) return;
    const code = groupCode.trim().toUpperCase();
    setActiveGroup(code);
    try { localStorage.setItem("cafinal_groupcode", code); } catch(e) {}
    setGroupCode("");
  };

  const leaveGroup = () => {
    setActiveGroup(null);
    try { localStorage.removeItem("cafinal_groupcode"); } catch(e) {}
  };

  const sendGroupChat = () => {
    if (!chatMessage.trim()) return;
    const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const chatId = (typeof window !== "undefined" && window.crypto && typeof window.crypto.randomUUID === "function")
      ? window.crypto.randomUUID()
      : Math.random().toString();

    setGroupChats((prev) => [
      ...prev,
      { id: chatId, user: user.name, text: chatMessage.trim(), time: t }
    ]);
    setChatMessage("");
  };

  return (
    <div className={`p-4 rounded-xl border ${T.card} space-y-4`}>
      <div className="flex items-center justify-between pb-3 border-b border-stone-150 dark:border-zinc-800">
        <h4 className={`text-sm font-bold flex items-center gap-2 ${T.text}`}>
          <Users size={16} className="text-amber-600" />
          Accountability Peer Hub & Social Sync
        </h4>
        <div className="flex bg-stone-100 dark:bg-zinc-800 p-0.5 rounded-lg border dark:border-zinc-700 text-[10px] font-bold uppercase overflow-hidden">
          <button 
            onClick={() => setActiveSegment("leaderboard")} 
            className={`px-3 py-1 rounded transition-colors ${activeSegment === "leaderboard" ? "bg-stone-900 border-stone-950 text-white dark:bg-zinc-100 dark:text-zinc-950" : "text-stone-500 dark:text-zinc-500"}`}
          >
            🏆 Leaderboard
          </button>
          <button 
            onClick={() => setActiveSegment("groups")} 
            className={`px-3 py-1 rounded transition-colors ${activeSegment === "groups" ? "bg-stone-900 border-stone-950 text-white dark:bg-zinc-100 dark:text-zinc-950" : "text-stone-500 dark:text-zinc-500"}`}
          >
            💬 Group Room
          </button>
        </div>
      </div>

      {activeSegment === "leaderboard" && (
        <div className="space-y-3">
          <div className="flex justify-between items-baseline">
            <span className={`text-[10px] uppercase font-semibold text-stone-500 dark:text-zinc-500`}>Candidate Ranking (Overall %)</span>
            <span className="text-[10px] text-amber-600 font-bold">Keep Streaks Active 🔥</span>
          </div>

          <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
            {peers.map((peer, idx) => (
              <div 
                key={peer.username} 
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  peer.isSelf 
                    ? "bg-amber-500/10 border-amber-500/30 dark:bg-amber-500/5 shadow-sm" 
                    : T.subBg
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-6 h-6 flex items-center justify-center font-bold text-xs rounded-full ${
                    idx === 0 
                      ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400" 
                      : idx === 1 
                      ? "bg-slate-200 text-slate-700 dark:bg-zinc-700" 
                      : "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}>
                    {idx + 1}
                  </div>
                  <div>
                    <span className={`text-xs font-bold leading-tight block ${peer.isSelf ? "text-amber-600 dark:text-amber-400 font-extrabold" : T.text}`}>
                      {peer.name}
                    </span>
                    <span className="text-[9px] text-stone-400 dark:text-zinc-500">
                      @{peer.username} · {peer.lastActive}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {/* Streak indication */}
                  {peer.streak > 0 && (
                    <div className="flex items-center gap-0.5 text-orange-600 font-bold text-xs">
                      <Flame size={12} fill="currentColor" />
                      {peer.streak}d
                    </div>
                  )}
                  {/* Progress segment */}
                  <div className="text-right">
                    <span className="text-xs font-black text-stone-800 dark:text-zinc-200 block">{peer.progress}%</span>
                    <div className="w-16 h-1 w-full rounded bg-stone-200 dark:bg-zinc-800 overflow-hidden mt-1">
                      <div className="h-full bg-amber-500" style={{ width: `${peer.progress}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex items-center gap-1.5 text-[10px] text-stone-400 dark:text-zinc-500 bg-stone-50 dark:bg-zinc-800/10 p-2 rounded-lg border dark:border-zinc-800">
            <BadgeInfo size={14} className="text-amber-600 flex-shrink-0" />
            <span>Streaks burn if a session isn't logged for 48 hours. Connect daily to keep your streak ablaze!</span>
          </div>
        </div>
      )}

      {activeSegment === "groups" && (
        <div className="space-y-4">
          {!activeGroup ? (
            <div className="space-y-3 py-4 text-center">
              <Code size={36} className="mx-auto text-amber-500/70" />
              <div className="max-w-xs mx-auto space-y-1">
                <h5 className={`text-sm font-bold ${T.text}`}>Unlock Shared Progress</h5>
                <p className="text-xs text-stone-500 dark:text-zinc-500">
                  Join study cohorts to study with real-time feedback and motivation alongside peer final candidates.
                </p>
              </div>

              <div className="max-w-xs mx-auto flex gap-2 pt-2">
                <input 
                  value={groupCode} 
                  onChange={(e) => setGroupCode(e.target.value)} 
                  placeholder="e.g. CA_NOV_2026" 
                  className={`flex-1 text-xs px-3 py-2 border rounded-xl outline-none uppercase font-bold tracking-wider ${T.input}`} 
                />
                <button 
                  onClick={joinGroup}
                  className="bg-amber-600 text-white border-none rounded-xl font-bold text-xs px-4 py-2 hover:bg-amber-700 transition"
                >
                  Join Room
                </button>
              </div>

              <div className="pt-2 text-stone-400 text-[10px]">
                💡 Use default group: <span className="font-mono font-extrabold text-amber-600 select-all cursor-pointer">CA_HEROES</span> to test!
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-stone-100 dark:bg-zinc-800/80 p-2.5 rounded-xl border dark:border-zinc-850">
                <div>
                  <span className="text-[10px] font-bold text-amber-600 tracking-widest block uppercase">Active Study Circle</span>
                  <span className={`text-xs font-extrabold text-stone-900 dark:text-zinc-100`}>#{activeGroup}</span>
                </div>
                <button 
                  onClick={leaveGroup}
                  className="bg-red-500 hover:bg-red-600 text-white border-none rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all"
                >
                  Leave Room
                </button>
              </div>

              {/* Chat Thread */}
              <div className={`p-3 border rounded-xl h-48 overflow-y-auto space-y-3 flex flex-col justify-end ${T.subBg}`}>
                <div className="space-y-2 max-h-full overflow-y-auto pr-1">
                  {groupChats.map((chat) => (
                    <div key={chat.id} className="text-left space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-extrabold text-stone-900 dark:text-blue-400">{chat.user}</span>
                        <span className="text-[8px] text-stone-400 dark:text-zinc-500">{chat.time}</span>
                      </div>
                      <p className="text-[11px] text-stone-700 dark:text-zinc-300 leading-tight bg-stone-100/50 dark:bg-zinc-800 p-1.5 rounded-lg border dark:border-zinc-700/50 inline-block max-w-full">
                        {chat.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <input 
                  value={chatMessage} 
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendGroupChat()}
                  placeholder="Share a thought, mnemonic, or post a query..." 
                  className={`flex-1 text-xs px-3 py-2 border rounded-xl outline-none ${T.input}`} 
                />
                <button 
                  onClick={sendGroupChat}
                  className="bg-amber-600 text-white border-none rounded-xl p-2.5 hover:bg-amber-700 transition"
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
