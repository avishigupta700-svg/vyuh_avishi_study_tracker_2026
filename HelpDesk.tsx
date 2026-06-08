import React, { useContext, useState } from "react";
import { 
  Mail, 
  Send, 
  HelpCircle, 
  Clock, 
  CheckCircle2, 
  FileText, 
  AlertCircle,
  MessageSquare,
  Shield,
  CornerDownRight,
  LifeBuoy
} from "lucide-react";
import { ThemeContext } from "../App";
import { SupportTicket } from "../types";

interface HelpDeskProps {
  currentUser: { uid: string; name: string; username: string; email?: string } | null;
  tickets: SupportTicket[];
  onUpdateTickets: (updated: SupportTicket[]) => void;
}

export function HelpDesk({ currentUser, tickets, onUpdateTickets }: HelpDeskProps) {
  const { darkMode } = useContext(ThemeContext);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [customEmail, setCustomEmail] = useState(currentUser?.email || "student@fintapedu.com");
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setErrorNotice("Please fill in a descriptive subject category!");
      return;
    }
    if (!message.trim()) {
      setErrorNotice("Please explain your inquiry in the message section!");
      return;
    }

    const generateSecureId = (prefix: string = "") => {
      if (typeof window !== "undefined" && window.crypto) {
        if (typeof window.crypto.randomUUID === "function") {
          return prefix + window.crypto.randomUUID().replace(/-/g, "").slice(0, 8);
        }
        const array = new Uint32Array(1);
        window.crypto.getRandomValues(array);
        return prefix + array[0].toString(36).slice(0, 8);
      }
      return prefix + Math.random().toString(36).slice(2, 10);
    };

    const newTicket: SupportTicket = {
      id: generateSecureId("t_user_"),
      userEmail: customEmail || currentUser?.email || "anonymous@fintapedu.com",
      username: currentUser?.username || "anonymous_student",
      subject: subject.trim(),
      message: message.trim(),
      createdAt: Date.now(),
      status: "pending"
    };

    onUpdateTickets([newTicket, ...tickets]);
    setSubject("");
    setMessage("");
    setErrorNotice(null);
    setSuccessNotice("Your support request has been lodged and successfully queued for care@fintapedu.com! Our administrators will review and respond within 24 hours.");
    
    setTimeout(() => {
      setSuccessNotice(null);
    }, 6000);
  };

  // Filter tickets to only show those submitted by the current user
  const userTickets = tickets.filter(t => 
    t.username === currentUser?.username || 
    t.userEmail.toLowerCase() === (currentUser?.email || "").toLowerCase()
  );

  const T_text = darkMode ? "text-stone-100" : "text-stone-900";
  const T_subText = darkMode ? "text-stone-400" : "text-stone-600";
  const T_card = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200 shadow-sm";

  return (
    <div id="help_desk_container" className="space-y-6 animate-fade-in text-xs md:text-sm">
      {/* Dynamic Header Badge/Banner */}
      <div className={`p-5 rounded-2xl border ${T_card} bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-teal-500/10`}>
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-indigo-600 text-white shadow-md shrink-0">
            <LifeBuoy size={24} />
          </div>
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-550/10 dark:bg-indigo-500/10 px-2 py-0.5 rounded">
              Verified Student Support Desk
            </span>
            <h3 className={`text-base font-black mt-2 flex items-center gap-2 ${T_text}`}>
              ✉️ Student Help Desk Center
            </h3>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
              Have questions regarding syllabus mappings, billing updates, custom feature locks or prep schedules? Lodge a query here. Your submission is instantly routed to <strong className="text-zinc-800 dark:text-zinc-200 underline">care@fintapedu.com</strong> and our dedicated administrative advisors guarantee a complete reply with solutions <strong>within 24 hours</strong>.
            </p>
          </div>
        </div>
      </div>

      {successNotice && (
        <div id="helpdesk_success_banner" className="font-bold text-xs p-4 bg-emerald-600 text-white rounded-xl shadow-md space-y-1 animate-pulse">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={16} />
            <span>Ticket Successfully Lodged!</span>
          </div>
          <p className="font-medium text-[11px] leading-relaxed opacity-95">{successNotice}</p>
        </div>
      )}

      {errorNotice && (
        <div id="helpdesk_error_banner" className="font-extrabold text-xs p-3 bg-rose-600 text-white rounded-xl shadow-md flex items-center gap-2">
          <AlertCircle size={16} />
          <span>Error: {errorNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form panel: Lodge a request */}
        <div className="lg:col-span-5">
          <form onSubmit={handleSubmitTicket} className={`p-5 rounded-2xl border ${T_card} space-y-4`}>
            <div className="border-b border-stone-150 dark:border-zinc-800 pb-3 flex items-center gap-2">
              <MessageSquare className="text-indigo-600 dark:text-indigo-400" size={18} />
              <h4 className={`font-black text-sm uppercase tracking-wide ${T_text}`}>
                Lodge a Support Ticket
              </h4>
            </div>

            <div className="space-y-3">
              {/* Contact Email */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-stone-500 dark:text-zinc-400 tracking-wider block">
                  Reply Contact Email address:
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 text-stone-400 dark:text-zinc-500" size={14} />
                  <input
                    type="email"
                    required
                    placeholder="e.g. your_address@gmail.com"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border outline-none bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-white font-medium"
                  />
                </div>
                <span className="text-[9px] text-stone-400 dark:text-zinc-500 block">
                  Admin solutions reply will be sent here and shown in active inquiries tab.
                </span>
              </div>

              {/* Subject */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-stone-500 dark:text-zinc-400 tracking-wider block">
                  Support Subject Category:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pro subscription delay, Study Rep Planner, etc."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border outline-none bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-white"
                />
              </div>

              {/* Message */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-stone-500 dark:text-zinc-400 tracking-wider block">
                  Explain your inquiry in detail:
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide any transaction details, chapter names, or questions..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border outline-none bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-white resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[11px] rounded-xl border-none flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-[0.98]"
            >
              <Send size={12} /> Dispatch Ticket to care@fintapedu.com
            </button>

            <div className="p-3 bg-stone-50/50 dark:bg-zinc-950/30 rounded-lg text-[10px] text-stone-550 dark:text-zinc-500 leading-snug border border-dashed border-stone-150 dark:border-zinc-850 flex items-start gap-1.5">
              <Shield className="text-emerald-500 shrink-0 mt-0.5" size={12} />
              <span>
                <strong>24-Hour SLA Protection</strong>: Your tickets are tracked natively. If an admin does not resolve your query within 24 hours, you may escalate directly.
              </span>
            </div>
          </form>
        </div>

        {/* List panel: previous inquiries and replies */}
        <div className="lg:col-span-7 space-y-4">
          <div className={`p-5 rounded-2xl border ${T_card} space-y-4`}>
            <div className="border-b border-stone-150 dark:border-zinc-800 pb-3 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <FileText className="text-indigo-650 dark:text-indigo-400" size={18} />
                <h4 className={`font-black text-sm uppercase tracking-wide ${T_text}`}>
                  Your Support History
                </h4>
              </div>
              <span className="text-[10px] font-bold text-stone-400">
                {userTickets.length} Inquiries Logged
              </span>
            </div>

            {userTickets.length === 0 ? (
              <div className="py-12 text-center text-stone-400 dark:text-zinc-500 italic max-w-sm mx-auto space-y-2">
                <div className="text-3xl">📭</div>
                <p className="font-extrabold text-xs uppercase tracking-wider">No Tickets Logged Yet</p>
                <p className="text-[10px] leading-normal font-normal">
                  All your lodging inquiries will appear here, accompanied by real-time status updates and resolution messages from the administrative advisors.
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                {userTickets.map(ticket => {
                  const isPending = ticket.status === "pending";
                  return (
                    <div 
                      key={ticket.id}
                      className={`p-4 rounded-xl border transition-all ${
                        isPending 
                          ? "bg-rose-500/5 border-rose-300/20 dark:border-rose-950/10"
                          : "bg-stone-50/20 dark:bg-zinc-950/10 border-stone-150 dark:border-zinc-850"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-stone-150 dark:border-zinc-800 pb-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                            isPending 
                              ? "bg-rose-600 text-white" 
                              : "bg-emerald-600 text-white"
                          }`}>
                            {ticket.status}
                          </span>
                          <span className="font-mono text-[10px] font-black text-stone-800 dark:text-zinc-300">
                            #{ticket.id}
                          </span>
                        </div>
                        <span className="text-[10px] text-stone-400 dark:text-zinc-500 font-bold">
                          {new Date(ticket.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h5 className={`font-black text-xs ${T_text}`}>
                          Subject: {ticket.subject}
                        </h5>
                        <p className="text-stone-605 dark:text-zinc-400 text-xs leading-relaxed font-normal">
                          {ticket.message}
                        </p>
                      </div>

                      {/* Display Reply if Resolved */}
                      {!isPending && ticket.adminReply && (
                        <div className="mt-3.5 p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-zinc-800 text-[11px] space-y-1.5">
                          <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wide text-indigo-650 dark:text-indigo-400">
                            <CornerDownRight size={12} strokeWidth={3} />
                            <span>Reply from care@fintapedu.com advisor</span>
                            {ticket.repliedAt && <span className="ml-auto font-medium text-[8px]">{new Date(ticket.repliedAt).toLocaleString()}</span>}
                          </div>
                          <p className={`italic font-semibold text-stone-705 dark:text-zinc-200 leading-normal pl-4 border-l-2 border-indigo-500`}>
                            "{ticket.adminReply}"
                          </p>
                        </div>
                      )}

                      {/* SLA Warning */}
                      {isPending && (
                        <div className="mt-3 flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-bold animate-pulse">
                          <Clock size={12} />
                          <span>Routing to care@fintapedu.com • Advisor response guaranteed by 2026-05-25</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
