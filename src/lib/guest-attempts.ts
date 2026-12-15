"use client";

import { api } from "./client";

// Mock tests a guest finished on the website. Saved to the account after sign-in (POST attempts/sync).
const KEY = "abc.guestAttempts";

type GuestAttempt = { uuid: string; exam_id: number; answers: Record<string, string>; started_at: string; submitted_at: string };

function read(): GuestAttempt[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function rememberGuestAttempt(a: Omit<GuestAttempt, "uuid">) {
  try {
    const list = [...read(), { ...a, uuid: crypto.randomUUID() }].slice(-50);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export async function syncGuestAttempts() {
  const attempts = read();
  if (!attempts.length) return;
  await api("attempts/sync", { method: "POST", body: { attempts, platform: "web" } });
  localStorage.removeItem(KEY);
}
