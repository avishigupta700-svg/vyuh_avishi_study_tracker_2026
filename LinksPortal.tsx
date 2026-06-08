import React from "react";
import { 
  ExternalLink, 
  BookOpen, 
  FileText, 
  HelpCircle, 
  Layers, 
  Download, 
  Workflow, 
  Sparkles,
  ClipboardList
} from "lucide-react";

export interface ResourceLink {
  title: string;
  url: string;
  category: "Board of Studies" | "Exam Prep" | "Modules & Referencers";
  description: string;
  badge?: string;
  icon: React.ReactNode;
}

export function LinksPortal() {
  const resourceLinks: ResourceLink[] = [
    {
      title: "BOS Portal (ICAI)",
      url: "https://boslive.icai.org/index.php",
      category: "Board of Studies",
      description: "Official Board of Studies (BOS) Knowledge Portal live dashboard for student learning.",
      badge: "Official",
      icon: <Layers className="w-5 h-5 text-indigo-500" />
    },
    {
      title: "Revision Test Papers (RTP)",
      url: "https://boslive.icai.org/education_content_rtp.php?c=Final",
      category: "Exam Prep",
      description: "Revision Test Papers for CA Final Course exams. Invaluable tool for assessing current readiness.",
      badge: "Crucial",
      icon: <FileText className="w-5 h-5 text-red-500" />
    },
    {
      title: "Suggested Answers",
      url: "https://www.icai.org/post/suggested-answer-final-course",
      category: "Exam Prep",
      description: "Suggested answers compiled by ICAI for the latest CA Final attempts to understand examiner expectations.",
      badge: "Latest",
      icon: <BookOpen className="w-5 h-5 text-emerald-500" />
    },
    {
      title: "Suggested Answers (Previous Years)",
      url: "https://boslive.icai.org/education_content.php?p=Previous%20Year%20Suggested%2520Answers&c=final",
      category: "Exam Prep",
      description: "Archive of previous years' official suggested answers. Perfect for analyzing question trends.",
      icon: <BookOpen className="w-5 h-5 text-stone-500" />
    },
    {
      title: "Mock Test Papers (MTP)",
      url: "https://boslive.icai.org/education_content.php?p=Mock%2520Test%2520Papers",
      category: "Exam Prep",
      description: "Comprehensive mock papers matching exam patterns. Time your attempts with these resources.",
      badge: "Practice",
      icon: <ClipboardList className="w-5 h-5 text-amber-500" />
    },
    {
      title: "Model Test Papers",
      url: "https://boslive.icai.org/education_content_modelTestPapers.php?c=Final",
      category: "Exam Prep",
      description: "Extra model test papers curated by Board of Studies for additional curriculum mock practice.",
      icon: <HelpCircle className="w-5 h-5 text-cyan-500" />
    },
    {
      title: "Self-Paced Online Modules (SPOM - NSET)",
      url: "https://www.icai.org/post/self-paced-online-modules-nset",
      category: "Modules & Referencers",
      description: "Guidelines and portal details for the Self-Paced Online Modules (SPOM) and NSET requirements.",
      badge: "Mandatory",
      icon: <Workflow className="w-5 h-5 text-purple-500" />
    },
    {
      title: "ICAI Saransh Referencers",
      url: "https://boslive.icai.org/education_content_saransh.php",
      category: "Modules & Referencers",
      description: "Quick revision booklets summarizing core chapters, key metrics, and standards in brief.",
      badge: "Revision Aide",
      icon: <Sparkles className="w-5 h-5 text-rose-500" />
    },
    {
      title: "IBS Case Study Digest (CSD)",
      url: "https://www.icai.org/post/19442",
      category: "Modules & Referencers",
      description: "Case Study Digest for Paper 6: Integrated Business Solutions (IBS). Crucial study compilation. ",
      badge: "Paper 6 IBS",
      icon: <Download className="w-5 h-5 text-sky-500" />
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in text-xs md:text-sm">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-2xl rounded-full" />
        <div className="relative space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-650 dark:text-indigo-400">
            🔗 Quick Resource Center
          </div>
          <h2 className="text-xl font-black text-stone-900 dark:text-white tracking-tight">ICAI Official Portal Shortcuts</h2>
          <p className="text-stone-550 dark:text-zinc-400 max-w-xl font-medium leading-relaxed">
            Instant, single-click access to Board of Studies resources, practice books, suggested answer keys, and case study digests to amplify your preparation.
          </p>
        </div>
      </div>

      {/* Grid of Categories */}
      {["Board of Studies", "Exam Prep", "Modules & Referencers"].map((cat) => {
        const linksInCat = resourceLinks.filter(l => l.category === cat);
        return (
          <div key={cat} className="space-y-3">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-2">
              <h3 className="text-sm font-black uppercase text-stone-700 dark:text-zinc-300 tracking-wider">
                {cat} ({linksInCat.length})
              </h3>
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {linksInCat.map((item, idx) => (
                <a 
                  key={idx}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col justify-between p-4 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xs hover:border-indigo-500 dark:hover:border-indigo-400/60 hover:scale-[1.01] hover:shadow-md transition-all group duration-200 decoration-none select-none text-left"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="p-2 rounded-xl bg-stone-50 dark:bg-zinc-900 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/40 transition-colors">
                        {item.icon}
                      </div>
                      {item.badge && (
                        <span className="text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-800 text-stone-500 dark:text-zinc-400 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-950 text-indigo-650 dark:text-indigo-400 transition-colors">
                          {item.badge}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-extrabold text-stone-900 dark:text-white group-hover:text-indigo-650 dark:group-hover:text-indigo-400 transition-colors text-xs md:text-sm flex items-center gap-1">
                        {item.title}
                      </h4>
                      <p className="text-[11px] leading-relaxed text-stone-500 dark:text-zinc-400 font-medium">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 dark:border-zinc-900 mt-3 flex items-center justify-between text-[11px] font-black uppercase text-indigo-605 group-hover:text-indigo-700 dark:text-indigo-400 dark:group-hover:text-indigo-300 transition-colors">
                    <span>Open Official Site</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
