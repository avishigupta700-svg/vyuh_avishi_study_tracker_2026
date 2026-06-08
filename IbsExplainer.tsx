import React, { useState } from "react";
import { 
  Building2, 
  ChevronDown, 
  ChevronUp,
  Sparkles
} from "lucide-react";

interface ScenarioDomain {
  subject: string;
  role: string;
  details: string;
  color: string;
}

interface Scenario {
  id: number;
  title: string;
  scenarioText: string;
  domains: ScenarioDomain[];
}

export function IbsExplainer() {
  const [activeScenario, setActiveScenario] = useState<number | null>(null);

  const scenarios: Scenario[] = [
    {
      id: 1,
      title: "1. Mergers, Acquisitions, and Corporate Restructuring",
      scenarioText: "This is the ultimate heavyweight scenario, frequently forming the core of a 25-mark case study. When a company is looking to acquire another or restructure its business, the following domains immediately trigger:",
      domains: [
        {
          subject: "AFM (The Deal Maker)",
          role: "Valuation & Synergy",
          details: "Valuation of the target company, calculation of the swap ratio, and evaluating the financial synergy of the merger.",
          color: "border-purple-500/20 bg-purple-500/5 text-purple-700 dark:text-purple-400"
        },
        {
          subject: "FR (The Bookkeeper)",
          role: "Ind AS Application",
          details: "Application of Ind AS 103 (Business Combinations) and Ind AS 110 (Consolidated Financial Statements). Recognition of goodwill or capital reserve.",
          color: "border-blue-500/20 bg-blue-500/5 text-blue-700 dark:text-blue-400"
        },
        {
          subject: "Direct Tax (The Tax Implication)",
          role: "Implicatons & Slump Sale",
          details: "Capital gains on transfer of assets, provisions related to slump sales, and carrying forward of accumulated losses.",
          color: "border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-400"
        },
        {
          subject: "SCPM (The Strategic Rationale)",
          role: "Value Chain & Strategy",
          details: "Why merge in the first place? Evaluating the value chain, assessing competitive advantage, or analyzing post-merger performance metrics.",
          color: "border-pink-500/20 bg-pink-500/5 text-pink-700 dark:text-pink-400"
        }
      ]
    },
    {
      id: 2,
      title: "2. Cross-Border Expansion & Multinational Operations",
      scenarioText: "When a case study involves setting up a foreign subsidiary, importing raw materials, or exporting services, a distinct web of subjects interlinks:",
      domains: [
        {
          subject: "AFM (Forex Management)",
          role: "Forex & Financial Budgeting",
          details: "Managing foreign exchange risk using derivatives (forwards, futures, options) and capital budgeting for international projects.",
          color: "border-purple-500/20 bg-purple-500/5 text-purple-700 dark:text-purple-400"
        },
        {
          subject: "Direct Tax (International Taxation)",
          role: "Transfer Pricing & Treaties",
          details: "Transfer pricing regulations between parent and subsidiary, Double Taxation Avoidance Agreements (DTAA), and claiming foreign tax credits.",
          color: "border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-400"
        },
        {
          subject: "FR (Translation)",
          role: "Ind AS 21 Translation",
          details: "Application of Ind AS 21 (The Effects of Changes in Foreign Exchange Rates) to translate foreign subsidiary statements into presentation currency.",
          color: "border-blue-500/20 bg-blue-500/5 text-blue-700 dark:text-blue-400"
        },
        {
          subject: "IDT (Customs & GST)",
          role: "Customs Duty & Valuations",
          details: "Valuation for customs duty on imported machinery/raw materials, and GST implications on the export of goods/services (zero-rated supplies).",
          color: "border-red-500/20 bg-red-500/5 text-red-700 dark:text-red-400"
        }
      ]
    },
    {
      id: 3,
      title: "3. New Product Launch & Supply Chain Optimization",
      scenarioText: "This scenario focuses heavily on operations, cost control, and maximizing profitability.",
      domains: [
        {
          subject: "SCPM (Cost & Strategy)",
          role: "Target Costing & Pricing",
          details: "Application of Target Costing for a new product, Life Cycle Costing, and pricing strategies (skimming vs. penetration).",
          color: "border-pink-500/20 bg-pink-500/5 text-pink-700 dark:text-pink-400"
        },
        {
          subject: "IDT (Tax Efficiency)",
          role: "ITC & Place of Supply",
          details: "Optimizing the supply chain to maximize Input Tax Credit (ITC), understanding the place of supply rules, and navigating e-way bill requirements.",
          color: "border-red-500/20 bg-red-500/5 text-red-700 dark:text-red-400"
        },
        {
          subject: "AFM (Viability Plan)",
          role: "Capital Budgeting NPV/IRR",
          details: "Capital budgeting to determine the Net Present Value (NPV) or Internal Rate of Return (IRR) of the new product line investment.",
          color: "border-purple-500/20 bg-purple-500/5 text-purple-700 dark:text-purple-400"
        }
      ]
    },
    {
      id: 4,
      title: "4. Financial Distress and Turnaround Strategies",
      scenarioText: "Cases involving declining profits, obsolete technology, or liquidity crises require a diagnostic and corrective approach.",
      domains: [
        {
          subject: "FR (Asset Reality)",
          role: "Ind AS 36 Impairment",
          details: "Application of Ind AS 36 (Impairment of Assets) for obsolete machinery and assessing the Going Concern assumption (Ind AS 1).",
          color: "border-blue-500/20 bg-blue-500/5 text-blue-700 dark:text-blue-400"
        },
        {
          subject: "Audit (The Watchdog)",
          role: "Audit Responsibility SA 570",
          details: "The auditor’s responsibility regarding the Going Concern assumption (SA 570) and modifying the audit report if material uncertainty exists.",
          color: "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400"
        },
        {
          subject: "Law (The Legal Framework)",
          role: "IBC & Companies Act",
          details: "Implications under the Insolvency and Bankruptcy Code (IBC) and the Companies Act regarding the duties of directors in financial distress.",
          color: "border-cyan-500/20 bg-cyan-500/5 text-cyan-700 dark:text-cyan-400"
        },
        {
          subject: "SCPM (The Fix)",
          role: "BPR & Lean Systems",
          details: "Implementing Business Process Reengineering (BPR), Lean System frameworks (like JIT or Kaizen) to eliminate waste, or analyzing the Cost of Quality.",
          color: "border-pink-500/20 bg-pink-500/5 text-pink-700 dark:text-pink-400"
        }
      ]
    }
  ];

  return (
    <div className="p-4 rounded-2xl border border-pink-200 dark:border-pink-900/40 bg-pink-50/20 dark:bg-pink-950/5 space-y-4">
      <div className="flex items-start gap-2.5">
        <Building2 className="w-5 h-5 text-pink-600 dark:text-pink-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-black text-pink-950 dark:text-pink-300 uppercase tracking-wider">
            🧠 IBS Multi-Disciplinary Domain Reference Map
          </h4>
          <p className="text-[11px] text-pink-800 dark:text-pink-400 font-medium leading-relaxed">
            Paper 6 (Integrated Business Solutions) cases unify concepts across financial reporting, tax systems, strategic costing, auditing standards, and law. Click on any scenario to reveal the trigger points across the ICAI Final curriculum.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {scenarios.map((scen) => {
          const isOpen = activeScenario === scen.id;
          return (
            <div 
              key={scen.id} 
              className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-xs hover:border-pink-400/40 transition-colors"
            >
              <button
                onClick={() => setActiveScenario(isOpen ? null : scen.id)}
                className="w-full px-4 py-3 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-stone-50 dark:hover:bg-zinc-900 transition-colors border-none bg-transparent"
              >
                <span className="font-extrabold text-stone-900 dark:text-white text-xs md:text-sm">
                  {scen.title}
                </span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-stone-500 dark:text-zinc-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-500 dark:text-zinc-400" />
                )}
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-1 space-y-3 border-t border-stone-100 dark:border-zinc-900 animate-fade-in">
                  <p className="text-[11px] text-stone-550 dark:text-zinc-405 leading-relaxed font-semibold italic">
                    {scen.scenarioText}
                  </p>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {scen.domains.map((dom, dIdx) => (
                      <div 
                        key={dIdx} 
                        className={`p-3 rounded-xl border flex flex-col justify-between ${dom.color}`}
                      >
                        <div className="space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-wider block">
                            {dom.subject}
                          </span>
                          <span className="text-[11px] font-bold block leading-tight text-stone-900 dark:text-white">
                            Focus: {dom.role}
                          </span>
                        </div>
                        <p className="text-[10px] leading-relaxed font-medium text-stone-600 dark:text-zinc-350 pt-2 border-t border-stone-200/40 dark:border-zinc-800/40 mt-2">
                          {dom.details}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
