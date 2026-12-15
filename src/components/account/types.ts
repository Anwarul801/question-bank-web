// API shapes used only by the account / result / commerce / jobs pages (see Laravel Api/V1 controllers).

import type { Leaderboard, Result } from "@/lib/types";

export type FullResult = Result & {
  status?: string;
  submitted_at?: string | null;
  weak_topics?: { id: number; subject_id: number; name: string; questions: number; correct: number; ratio: number }[];
};

export type LeaderboardFull = Leaderboard & { result_at?: string | null };

export type Payment = {
  invoice: string;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded" | string;
  method: string | null;
  package: string | null;
  amount: number;
  discount: number;
  payable: number;
  transaction_id: string | null;
  paid_at: string | null;
  created_at: string | null;
  subscription_ends_at: string | null;
};

export type SubscriptionRow = { id: number; package: string | null; starts_at: string; ends_at: string; state: string; ad_free: boolean };

export type CouponPrice = { price: number; discount: number; payable: number };

export type PayConfig = {
  methods: { key: string; label: string }[];
  manual: { bkash?: string; nagad?: string; rocket?: string; note?: string } | null;
};

export type PointsData = {
  balance: number;
  referral_code: string | null;
  referrals: number;
  share_text: string;
  earn: Record<string, number>;
  history: { points: number; reason: string; reason_label: string | null; description: string | null; created_at: string | null }[];
};

export type Submission = { id: number; exam_name: string; status: string; files: string[]; points: number; admin_note: string | null; created_at: string | null };

export type MyJob = {
  status: string;
  status_label: string;
  note: string | null;
  followed_at: string | null;
  next: { key: string; label: string; at: string } | null;
  eligibility: "eligible" | "not_eligible" | "unknown" | string | null;
  circular: {
    id: number;
    slug: string;
    title: string;
    institution: string | null;
    apply_end: string | null;
    admit_card_at: string | null;
    exam_at: string | null;
    result_at: string | null;
    apply_url: string | null;
  };
};

export type StaticPageLink = { slug: string; title: string; icon: string | null; url: string | null };

export const JOB_STATUSES: [string, string][] = [
  ["following", "ফলো করছি"],
  ["applied", "আবেদন করেছি"],
  ["admit", "এডমিট পেয়েছি"],
  ["exam_done", "পরীক্ষা দিয়েছি"],
  ["selected", "নির্বাচিত"],
  ["not_selected", "হয়নি"],
];
