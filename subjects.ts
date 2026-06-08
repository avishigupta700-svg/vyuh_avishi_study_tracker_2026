export interface SetDef {
  id: string;
  name: string;
  timeWindow: string;
  chapters: string[];
}

export interface SubjectDef {
  id: string;
  name: string;
  short: string;
  color: string;
  light: string;
  text: string;
  sets?: SetDef[];
  chapters?: string[];
}

export const SUBJECT_DEFS: SubjectDef[] = [
  {
    id: "fr",
    name: "Financial Reporting",
    short: "FR",
    color: "#2563EB",
    light: "#eff6ff",
    text: "#1d4ed8",
    sets: [
      {
        id: "m1",
        name: "Module 1",
        timeWindow: "Ch 1–4",
        chapters: [
          "Ch 1 | Introduction to Indian Accounting Standards",
          "Ch 2 | Conceptual Framework for Financial Reporting under Ind AS",
          "Ch 3 Unit 1 | Ind AS 1 – Presentation of Financial Statements",
          "Ch 3 Unit 2 | Ind AS 34 – Interim Financial Reporting",
          "Ch 3 Unit 3 | Ind AS 7 – Statement of Cash Flows",
          "Ch 4 Unit 1 | Ind AS 8 – Accounting Policies, Changes in Accounting Estimates and Errors",
          "Ch 4 Unit 2 | Ind AS 10 – Events after the Reporting Period",
          "Ch 4 Unit 3 | Ind AS 113 – Fair Value Measurement",
          "Annexure | Division II of Schedule III to the Companies Act, 2013"
        ]
      },
      {
        id: "m2",
        name: "Module 2",
        timeWindow: "Ch 5",
        chapters: [
          "Ch 5 Unit 1 | Ind AS 2 – Inventories",
          "Ch 5 Unit 2 | Ind AS 16 – Property, Plant and Equipment",
          "Ch 5 Unit 3 | Ind AS 23 – Borrowing Costs",
          "Ch 5 Unit 4 | Ind AS 36 – Impairment of Assets",
          "Ch 5 Unit 5 | Ind AS 38 – Intangible Assets",
          "Ch 5 Unit 6 | Ind AS 40 – Investment Property",
          "Ch 5 Unit 7 | Ind AS 105 – Non-current Assets Held for Sale and Discontinued Operations",
          "Ch 5 Unit 8 | Ind AS 116 – Leases"
        ]
      },
      {
        id: "m3",
        name: "Module 3",
        timeWindow: "Ch 6–8",
        chapters: [
          "Ch 6 Unit 1 | Ind AS 19 – Employee Benefits",
          "Ch 6 Unit 2 | Ind AS 37 – Provisions, Contingent Liabilities and Contingent Assets",
          "Ch 7 Unit 1 | Ind AS 12 – Income Taxes",
          "Ch 7 Unit 2 | Ind AS 21 – The Effects of Changes in Foreign Exchange Rates",
          "Ch 8 Unit 1 | Ind AS 24 – Related Party Disclosures",
          "Ch 8 Unit 2 | Ind AS 33 – Earnings per Share",
          "Ch 8 Unit 3 | Ind AS 108 – Operating Segments"
        ]
      },
      {
        id: "m4",
        name: "Module 4",
        timeWindow: "Ch 9–11",
        chapters: [
          "Ch 9 | Ind AS 115 – Revenue from Contracts with Customers",
          "Ch 10 Unit 1 | Ind AS 41 – Agriculture",
          "Ch 10 Unit 2 | Ind AS 20 – Accounting for Government Grants",
          "Ch 10 Unit 3 | Ind AS 102 – Share Based Payment",
          "Ch 11 Unit 1 | Financial Instruments: Scope and Definitions",
          "Ch 11 Unit 2 | Classification and Measurement of Financial Assets",
          "Ch 11 Unit 3 | Financial Instruments: Equity and Financial Liabilities",
          "Ch 11 Unit 4 | Derivatives and Embedded Derivatives",
          "Ch 11 Unit 5 | Recognition and Derecognition of Financial Instruments",
          "Ch 11 Unit 6 | Hedge Accounting",
          "Ch 11 Unit 7 | Disclosures"
        ]
      },
      {
        id: "m5",
        name: "Module 5",
        timeWindow: "Ch 12–17",
        chapters: [
          "Ch 12 | Ind AS 103 – Business Combinations",
          "Ch 13 Unit 1 | Introduction to Consolidated Financial Statements",
          "Ch 13 Unit 2 | Important Definitions",
          "Ch 13 Unit 3 | Consolidated Financial Statements",
          "Ch 13 Unit 4 | Ind AS 110 – Consolidation Procedure for Subsidiaries",
          "Ch 13 Unit 5 | Ind AS 111 – Joint Arrangements",
          "Ch 13 Unit 6 | Ind AS 28 – Investment in Associates & Joint Ventures",
          "Ch 13 Unit 7 | Ind AS 27 – Separate Financial Statements",
          "Ch 13 Unit 8 | Disclosures",
          "Ch 14 | Ind AS 101 – First-time Adoption of Ind AS",
          "Ch 15 | Analysis of Financial Statements",
          "Ch 16 | Professional and Ethical Duty of a Chartered Accountant",
          "Ch 17 | Accounting and Technology"
        ]
      }
    ]
  },
  {
    id: "afm",
    name: "Advanced Financial Management",
    short: "AFM",
    color: "#7C3AED",
    light: "#f5f3ff",
    text: "#6d28d9",
    chapters: [
      "Ch 1 | Financial Policy and Corporate Strategy",
      "Ch 2 | Risk Management",
      "Ch 3 | Advanced Capital Budgeting Decisions",
      "Ch 4 | Security Analysis",
      "Ch 5 | Security Valuation",
      "Ch 6 | Portfolio Management",
      "Ch 7 | Securitization",
      "Ch 8 | Mutual Funds",
      "Ch 9 | Derivatives Analysis and Valuation",
      "Ch 10 | Foreign Exchange Exposure and Risk Management",
      "Ch 11 | International Financial Management",
      "Ch 12 | Interest Rate Risk Management",
      "Ch 13 | Business Valuation",
      "Ch 14 | Mergers, Acquisitions and Corporate Restructuring",
      "Ch 15 | Startup Finance"
    ]
  },
  {
    id: "aaa",
    name: "Advanced Auditing & Professional Ethics",
    short: "AA & PE",
    color: "#059669",
    light: "#ecfdf5",
    text: "#047857",
    sets: [
      {
        id: "m1",
        name: "Module 1",
        timeWindow: "Ch 1–7",
        chapters: [
          "Ch 1 | Quality Control – SQC 1 & SA 220",
          "Ch 2 | General Auditing Principles & Auditors Responsibilities",
          "Ch 3 | Audit Planning, Strategy & Execution",
          "Ch 4 | Materiality, Risk Assessment & Internal Control",
          "Ch 5 | Audit Evidence",
          "Ch 6 | Completion & Review",
          "Ch 7 | Reporting"
        ]
      },
      {
        id: "m2",
        name: "Module 2",
        timeWindow: "Ch 8–14",
        chapters: [
          "Ch 8 | Specialised Areas",
          "Ch 9 | Related Services",
          "Ch 10 | Review of Financial Information",
          "Ch 11 | Prospective Financial Information & Other Assurance Services",
          "Ch 12 | Digital Auditing & Assurance",
          "Ch 13 | Group Audits",
          "Ch 14 | Special Features of Audit of Banks & NBFCs"
        ]
      },
      {
        id: "m3",
        name: "Module 3",
        timeWindow: "Ch 15–19",
        chapters: [
          "Ch 15 | Overview of Audit of Public Sector Undertakings",
          "Ch 16 | Internal Audit",
          "Ch 17 | Due Diligence, Investigation & Forensic Accounting",
          "Ch 18 | Emerging Areas – SDG & ESG Assurance",
          "Ch 19 | Professional Ethics & Liabilities of Auditors"
        ]
      }
    ]
  },
  {
    id: "dt",
    name: "Direct Tax Laws & International Taxation",
    short: "DT",
    color: "#B45309",
    light: "#fffbeb",
    text: "#92400e",
    sets: [
      {
        id: "m1",
        name: "Module 1",
        timeWindow: "Ch 1–8",
        chapters: [
          "Ch 1 | Basic Concepts",
          "Ch 2 | Incomes which do not form part of Total Income",
          "Ch 3 | Profits and Gains of Business or Profession",
          "Ch 4 | Capital Gains",
          "Ch 5 | Income from Other Sources",
          "Ch 6 | Income of Other Persons included in Assessee's Total Income",
          "Ch 7 | Aggregation of Income, Set-off or Carry Forward of Losses",
          "Ch 8 | Deductions from Gross Total Income"
        ]
      },
      {
        id: "m2",
        name: "Module 2",
        timeWindow: "Ch 9–12",
        chapters: [
          "Ch 9 | Assessment of Various Entities",
          "Ch 10 | Assessment of Trusts and Institutions, Political Parties",
          "Ch 11 | Tax Planning, Tax Avoidance & Tax Evasion",
          "Ch 12 | Taxation of Digital Transactions"
        ]
      },
      {
        id: "m3",
        name: "Module 3",
        timeWindow: "Ch 13–20",
        chapters: [
          "Ch 13 | Deduction, Collection and Recovery of Tax",
          "Ch 14 | Income-tax Authorities",
          "Ch 15 | Assessment Procedure",
          "Ch 16 | Appeals and Revision",
          "Ch 17 | Dispute Resolution",
          "Ch 18 | Miscellaneous Provisions",
          "Ch 19 | Provisions to Counteract Unethical Tax Practices",
          "Ch 20 | Tax Audit and Ethical Compliances"
        ]
      },
      {
        id: "m4",
        name: "Module 4",
        timeWindow: "Ch 21–28",
        chapters: [
          "Ch 21 | Non-resident Taxation",
          "Ch 22 | Double Taxation Relief",
          "Ch 23 | Advance Rulings",
          "Ch 24 | Transfer Pricing",
          "Ch 25 | Fundamentals of BEPS",
          "Ch 26 | Application and Interpretation of Tax Treaties",
          "Ch 27 | Overview of Model Tax Conventions",
          "Ch 28 | Latest Developments in International Taxation"
        ]
      }
    ]
  },
  {
    id: "idt",
    name: "Indirect Tax Laws",
    short: "IDT",
    color: "#DC2626",
    light: "#fef2f2",
    text: "#b91c1c",
    sets: [
      {
        id: "m1",
        name: "Module 1",
        timeWindow: "Ch 1–6",
        chapters: [
          "Ch 1 | Supply under GST",
          "Ch 2 | Charge of GST",
          "Ch 3 | Place of Supply",
          "Ch 4 | Exemptions from GST",
          "Ch 5 | Time of Supply",
          "Ch 6 | Value of Supply"
        ]
      },
      {
        id: "m2",
        name: "Module 2",
        timeWindow: "Ch 7–13",
        chapters: [
          "Ch 7 | Input Tax Credit",
          "Ch 8 | Registration",
          "Ch 9 | Tax Invoice, Credit and Debit Notes",
          "Ch 10 | Accounts and Records; E-way Bill",
          "Ch 11 | Payment of Tax",
          "Ch 12 | Electronic Commerce Transactions",
          "Ch 13 | Returns"
        ]
      },
      {
        id: "m3",
        name: "Module 3",
        timeWindow: "Ch 14–24",
        chapters: [
          "Ch 14 | Import and Export under GST",
          "Ch 15 | Refunds",
          "Ch 16 | Job Work",
          "Ch 17 | Assessment and Audit",
          "Ch 18 | Inspection, Search, Seizure and Arrest",
          "Ch 19 | Demands and Recovery",
          "Ch 20 | Liability to Pay Tax in Certain Cases",
          "Ch 21 | Offences and Penalties",
          "Ch 22 | Appeals and Revision",
          "Ch 23 | Advance Ruling",
          "Ch 24 | Miscellaneous Provisions"
        ]
      },
      {
        id: "m4",
        name: "Module 4",
        timeWindow: "Ch 1–8",
        chapters: [
          "Ch 1 | Levy of and Exemptions from Customs Duty",
          "Ch 2 | Types of Duty",
          "Ch 3 | Classification of Imported and Export Goods",
          "Ch 4 | Valuation under the Customs Act, 1962",
          "Ch 5 | Importation and Exportation of Goods",
          "Ch 6 | Warehousing",
          "Ch 7 | Refund",
          "Ch 8 | Foreign Trade Policy"
        ]
      }
    ]
  },
  {
    id: "spom",
    name: "SPOM Set-A & Set-B",
    short: "SPOM",
    color: "#0891B2",
    light: "#ecfeff",
    text: "#0e7490",
    sets: [
      {
        id: "co_law",
        name: "Set A – Company Law",
        timeWindow: "Ch 1–10",
        chapters: [
          "Ch 1 | Appointment and Qualifications of Directors",
          "Ch 2 | Appointment and Remuneration of Managerial Personnel",
          "Ch 3 | Meetings of Board and its Powers",
          "Ch 4 | Inspection, Inquiry and Investigation",
          "Ch 5 | Compromises, Arrangements and Amalgamations",
          "Ch 6 | Prevention of Oppression and Mismanagement",
          "Ch 7 | Winding Up",
          "Ch 8 | Miscellaneous Provisions",
          "Ch 9 | Adjudication, Special Courts, NCLT",
          "Ch 10 | e-Filing"
        ]
      },
      {
        id: "sec_laws",
        name: "Set A – Securities Laws",
        timeWindow: "Ch 1",
        chapters: [
          "Ch 1 | SEBI Act 1992 – LODR, ICDR, Takeover & PIT Regulations"
        ]
      },
      {
        id: "eco_laws",
        name: "Set A – Economic Laws",
        timeWindow: "Ch 1–3",
        chapters: [
          "Ch 1 | The Foreign Exchange Management Act, 1999",
          "Ch 2 | The Foreign Contribution Regulation Act, 2010",
          "Ch 3 | The Insolvency and Bankruptcy Code, 2016"
        ]
      },
      {
        id: "scpm_a",
        name: "Set B – Strategic Cost Management",
        timeWindow: "Ch 1–7",
        chapters: [
          "Ch 1 | Introduction to Strategic Cost Management",
          "Ch 2 | Modern Business Environment",
          "Ch 3 | Lean System and Innovation",
          "Ch 4 | Specialist Cost Management Techniques",
          "Ch 5 | Management of Cost Strategically for Emerging Business Models",
          "Ch 6 | Strategic Revenue Management",
          "Ch 7 | Strategic Profit Management"
        ]
      },
      {
        id: "scpm_b",
        name: "Set B – Strategic Performance Mgmt",
        timeWindow: "Ch 8–14",
        chapters: [
          "Ch 8 | An Introduction to Strategic Performance Management",
          "Ch 9 | Strategic Performance Measures in Private Sector",
          "Ch 10 | Strategic Performance Measures in Non-Profit Organisations",
          "Ch 11 | Preparation of Performance Reports",
          "Ch 12 | Divisional Transfer Pricing",
          "Ch 13 | Standard Costing",
          "Ch 14 | Case Study"
        ]
      }
    ]
  },
  {
    id: "ibs",
    name: "Integrated Business Solutions",
    short: "IBS",
    color: "#DB2777",
    light: "#fdf2f8",
    text: "#be185d",
    chapters: [
      "Case 1 | Mergers, Acquisitions, and Corporate Restructuring",
      "Case 2 | Cross-Border Expansion & Multinational Operations",
      "Case 3 | New Product Launch & Supply Chain Optimization",
      "Case 4 | Financial Distress and Turnaround Strategies"
    ]
  }
];
