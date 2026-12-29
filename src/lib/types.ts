// Shapes of the Laravel API v1 (docs/api-v1.md).

export type Option = { key: string; text: string };

export type Question = {
  id: number;
  slug?: string;
  type: "mcq" | "written" | "viva";
  text: string;
  image?: string | null;
  options: Option[];
  correct: string | null;
  answer: string | null;
  explanation: string | null;
  marks?: number | null;
  difficulty?: "easy" | "medium" | "hard" | null;
  subject?: { id: number; name: string } | null;
  topic?: { id: number; name: string } | null;
  sub_topic?: { id: number; name: string } | null;
  is_time_sensitive?: boolean;
  is_cancelled?: boolean;
  asked_in?: { id: number; label: string; year: number | null }[];
  comments_count?: number;
  meta?: { title: string; description: string };
  // in a paper / result
  number?: number;
  section?: string | null;
  selected?: string | null;
  is_correct?: boolean | null;
};

export type SubjectRow = { id: number; name: string; name_bn?: string | null; topics: number; questions: number; mcq: number; written: number; viva: number };
export type TrackDetail = { id: number; name: string; name_bn?: string | null; path?: string; subjects: SubjectRow[] };
export type SubjectDetail = {
  id: number;
  name: string;
  topics: {
    id: number;
    name: string;
    questions: number;
    mcq?: number;
    written?: number;
    viva?: number;
    sub_topics: { id: number; name: string; questions: number; mcq?: number; written?: number; viva?: number }[];
  }[];
};

export type Institution = { id: number; name: string; short_name: string | null; type: string | null; logo: string | null; past_exams: number };

/** Typed in by the admin from the result notice. */
export type CutOff = { mark: number | null; candidates: number | null; passed: number | null; note: string | null; source: string | null };

export type PastExamCard = {
  id: number;
  slug?: string | null;
  cut_off?: CutOff | null;
  title: string;
  label: string | null;
  type: string | null;
  year: number | null;
  date: string | null;
  total_marks: number | null;
  duration_minutes: number | null;
  questions_count: number | null;
  type_counts: Record<string, number> | null;
  institution: { id: number; name: string; short_name: string | null } | null;
  post: { id: number; name: string } | null;
};
export type PastExamDetail = PastExamCard & { description: string | null; pdf: string | null; questions: Question[] };

export type ExamMe = {
  registered: boolean;
  attempts_used: number;
  open_attempt_id: number | null;
  last_attempt: { id: number; score: number } | null;
  can_start: boolean;
  blocked_reason: string | null;
};

export type ExamCard = {
  id: number;
  slug: string;
  title: string;
  mode: "practice" | "model_test" | "live";
  type: string;
  access: "free" | "premium";
  track: { id: number; name: string } | null;
  questions_count: number;
  total_marks: number;
  duration_minutes: number;
  negative_mark: number;
  starts_at: string | null;
  ends_at: string | null;
  result_at: string | null;
  state: "upcoming" | "running" | "ended" | "always";
  registration_required: boolean;
  registration_ends_at: string | null;
  seat_limit: number | null;
  /** Set for exams made from an exam routine: what to read for it. */
  routine?: ExamRoutineRef | null;
  me?: ExamMe;
};
export type ExamDetail = ExamCard & {
  description: string | null;
  instructions: string | null;
  pass_mark: number | null;
  max_attempts: number | null;
  sections: { name: string; questions: number }[];
  registered_count: number;
  guest_allowed: boolean;
  guest_blocker: string | null;
};

export type PaperExam = { id: number; title: string; mode: string; negative_mark: number; mark_per_question: number; duration_minutes?: number; instructions: string | null };
export type Paper = {
  attempt_id?: number;
  guest?: boolean;
  exam: PaperExam;
  seconds_left?: number;
  questions: Question[];
};

export type Result = {
  attempt_id?: number;
  guest?: boolean;
  exam?: PaperExam;
  result_published?: boolean;
  result_at?: string | null;
  message?: string;
  time_taken_seconds?: number;
  score: number;
  total_marks: number;
  percent: number;
  correct: number;
  wrong: number;
  skipped: number;
  total_questions: number;
  passed?: boolean | null;
  rank?: number | null;
  participants?: number | null;
  answers_visible?: boolean;
  by_section?: { name: string; questions: number; correct: number; wrong: number }[];
  questions?: Question[];
};

export type Leaderboard = {
  published: boolean;
  participants: number;
  top: { rank: number; name: string; avatar: string | null; score: number; correct: number; wrong: number; time_taken_seconds: number; is_me: boolean }[];
  me: { rank: number; score: number } | null;
};

export type CircularCard = {
  id: number;
  slug: string;
  title: string;
  institution: string | null;
  published_on: string | null;
  apply_start: string | null;
  apply_end: string | null;
  exam_at: string | null;
  is_open: boolean;
  source_url?: string | null; // the official notice
  following?: boolean;
};
export type CircularDetail = CircularCard & {
  description: string | null;
  circular_no: string | null;
  total_posts: number | null;
  apply_url: string | null;
  pdf: string | null;
  admit_card_at: string | null;
  result_at: string | null;
  post: { id: number; name: string } | null;
  eligibility_note: string | null;
  followers: number;
};

/** GET prep: everything for one post's preparation page. */
export type PrepTopic = { id: number; name: string; subject_id: number; subject: string; count: number; mcq: number; written: number; paper_percent: number; level: string };
export type Prep = {
  name: string;
  track: { id: number; name: string };
  post: { key: string; name: string } | null;
  exam_at: string | null;
  circular: CircularCard | null;
  papers: number;
  questions: number;
  sections: { key: string; label: string; count: number; percent: number }[];
  topics: PrepTopic[];
  recent_papers: PastExamCard[];
};

/** GET web/home: everything the home page shows for one track. */
export type WebHome = {
  totals: { mcq: number; written: number; viva: number; past_exams: number; institutions: number };
  institutions: { id: number; name: string; short_name: string | null; past_exams: number }[];
  track: { id: number; name: string; name_bn: string | null } | null;
  subjects: { id: number; name: string; name_bn: string | null; questions: number; topics: string[] }[];
  papers: { id: number; name: string; short_name: string | null; past_exams: number; posts: string[] }[];
  live_exam: ExamCard | null;
  circulars: CircularCard[];
  daily_question: Question | null;
  /** Admin › Website Home. Missing while the API is older than the website. */
  settings?: HomeSettings;
  board?: HomeBoard | null;
};

export type HomeSettings = {
  title: [string, string] | null;
  text: string | null;
  search_words: string[];
  notice: { text: string; link: string | null; link_text: string | null; ends_at: string | null } | null;
  sections: string[];
  faqs: [string, string][];
};

/** Fills itself from the question bank, circulars and results; a part with nothing to show is absent. */
export type HomeBoard = {
  new?: { questions: number; papers: number; circulars: number };
  exams?: { slug: string; title: string; exam_at: string }[];
  top?: { name: string; correct: number; exams: number }[];
  hard?: { id: number; name: string; subject_id: number; wrong_percent: number }[];
};

export type User = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  points: number;
  referral_code: string | null;
  preferred_track_id: number | null;
  is_premium: boolean;
  subscriptions: { package: string; ends_at: string }[];
  email_verified: boolean;
  has_password: boolean;
  google_linked: boolean;
};

export type Package = {
  id: number;
  name: string;
  short_description: string | null;
  description: string | null;
  features: string[];
  price: number;
  sale_price: number | null;
  payable: number;
  duration_days: number;
  is_featured: boolean;
  ad_free: boolean;
  all_tracks: boolean;
};

export type Notification = { id: number; title: string; body: string; link: string | null; kind: string; created_at: string; read: boolean };
export type AttemptRow = {
  attempt_id: number;
  status: string;
  exam: { id: number; title: string | null; mode: string | null };
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  total_marks: number;
};

// ---- Syllabus & question analysis (GET syllabus/{track}/posts, GET syllabus/{track|all}) ----
export type SyllabusSection = { key: string; label: string; count: number; percent: number };
export type SyllabusLevel = "high" | "medium" | "low" | "none";
export type SyllabusNode = {
  id: number;
  name: string;
  count: number;
  mcq: number;
  written: number;
  papers: number;
  paper_percent: number;
  percent: number;
  level: SyllabusLevel;
};
export type SyllabusTopic = SyllabusNode & { sub_topics: SyllabusNode[] };
export type SyllabusSubject = SyllabusNode & { topics: SyllabusTopic[] };
export type OfficialPart = { title: string; marks: number; percent: number; key: string; subject_id: number | null; subject: string | null; items: string[] };
/** kind: which questions it is studied with (BCS লিখিত = written, ভাইভা = viva, else MCQ). */
export type OfficialSyllabus = { total: number; parts: OfficialPart[]; kind?: "mcq" | "written" | "viva" };
export type SyllabusPosts = {
  id: number;
  name: string;
  all: { papers: number; sections: SyllabusSection[] };
  posts: { key: string; name: string; institutions: string[]; papers: number; sections: SyllabusSection[] }[];
  officials: (OfficialSyllabus & { track_id: number; name: string | null })[];
};
export type SyllabusDetail = {
  id: number | "all";
  name: string;
  post: { key: string; name: string; track: string } | null;
  papers: number;
  questions: number;
  sections: SyllabusSection[];
  official: OfficialSyllabus | null;
  officials: (OfficialSyllabus & { track_id: number; name: string | null })[];
  subjects: SyllabusSubject[];
};

/* ------------------------------------------------------------ exam routines (API exam-plans) */

export type RoutineTopic = { id: number; name: string; name_bn: string | null; question_count: number | null };
export type RoutineSyllabus = { subject_id: number; subject: string | null; subject_bn: string | null; question_count: number; topics: RoutineTopic[] };
export type RoutineState = "upcoming" | "running" | "ended";

export type RoutineItem = {
  id: number;
  kind: "daily" | "weekly";
  date: string; // YYYY-MM-DD
  week_no: number;
  weekday_bn: string | null;
  title: string;
  starts_at: string;
  ends_at: string;
  question_count: number;
  duration_minutes: number;
  subject: { id: number; name: string; name_bn: string | null } | null;
  syllabus: RoutineSyllabus[];
  exam_id: number | null;
  state: RoutineState;
  me: { done: boolean; last_attempt: { attempt_id: number; score: number; total_marks: number } | null } | null;
};

export type ExamPlan = {
  id: number;
  slug: string;
  name: string;
  track: { id: number; name: string; name_bn: string | null } | null;
  starts_on: string;
  ends_on: string;
  weeks: number;
  current_week: number;
  access: "free" | "premium";
  negative_mark: number;
  daily: { weekdays: number[]; opens: string | null; closes: string | null; question_count: number; duration_minutes: number };
  weekly: { weekday: number; weekday_bn: string | null; time: string | null; pattern: string | null; question_count: number | null; duration_minutes: number | null };
  subjects: { id: number; name: string; name_bn: string | null }[];
};

export type RoutineDay = { date: string; weekday_bn: string | null; items: RoutineItem[] };
export type RoutineWeek = { week_no: number; from: string; to: string; days: RoutineDay[] };
export type ExamPlanDetail = ExamPlan & { calendar: RoutineWeek[] };
export type ExamPlanToday = ExamPlan & { items: RoutineItem[] };

/** The `routine` key of an exam card / detail. */
export type ExamRoutineRef = {
  plan_id: number;
  plan_slug: string | null;
  plan_name: string | null;
  item_id: number;
  kind: "daily" | "weekly";
  date: string;
  week_no: number;
  syllabus: RoutineSyllabus[];
};
