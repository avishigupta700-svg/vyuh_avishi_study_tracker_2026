export interface TopicData {
  status: "pending" | "inprogress" | "done";
  priority: "high" | "medium" | "low";
  note?: string;
  classAttended?: boolean;
  r1?: boolean;
  r2?: boolean;
  r3?: boolean;
  revisionDates?: string[]; // Spaced repetition suggest list e.g. ["2026-05-25", "2026-05-27"]
  timeStudied?: number;     // seconds studied Total
  lastStudied?: number;     // timestamp
  images?: { name: string; data: string }[]; // list of attachment base64s
}

export interface SessionLog {
  id: string;
  chapterId: string;
  chapterName: string;
  subjectId: string;
  startTime: number;
  duration: number; // in seconds
}

export interface TaskItem {
  id: string;
  text: string;
  hours: number;
  priority: "high" | "medium" | "low";
  subjectId: string;
  done: boolean;
  createdAt: number;
}

export interface DayTodo {
  targetHours: number;
  tasks: TaskItem[];
}

export interface StudyPlanItem {
  date: string;
  subjectId: string;
  chapterId: string;
  chapterName: string;
  revisionType: "Initial" | "R1" | "R2" | "R3";
}

export interface SocialMember {
  username: string;
  name: string;
  progress: number;
  streak: number;
  lastActive: string;
}

export interface SocialGroup {
  id: string;
  name: string;
  code: string;
  members: SocialMember[];
}

export interface DailyGoal {
  chaptersPerDay: number;
  studyHoursGoal: number;
}

export interface SupportTicket {
  id: string;
  userEmail: string;
  username: string;
  subject: string;
  message: string;
  createdAt: number;
  status: "pending" | "resolved";
  adminReply?: string;
  repliedAt?: number;
}

export interface RootState {
  topicData: Record<string, TopicData>;
  chapterOrder: Record<string, string[]>;
  chapterNames: Record<string, string>;
  sessionLogs?: SessionLog[];
  dailyGoal?: DailyGoal;
  studyPlan?: StudyPlanItem[];
}
