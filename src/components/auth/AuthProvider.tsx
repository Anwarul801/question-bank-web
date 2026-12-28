"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useTrack } from "@/components/track/TrackProvider";
import { api, ApiError, BEFORE_SIGN_OUT_EVENT, getToken, SIGNED_OUT_EVENT, TOKEN_KEY } from "@/lib/client";
import { syncGuestAttempts } from "@/lib/guest-attempts";
import type { User } from "@/lib/types";

type AuthCtx = {
  user: User | null;
  ready: boolean; // false until the saved token has been checked
  signIn: (token: string, user: User) => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const USER_KEY = "abc.user"; // last known account, for when the server cannot be reached

function savedUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? "null") as User | null;
  } catch {
    return null;
  }
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const { picked, pick, ready: trackReady } = useTrack();

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api<User>("me"));
    } catch (e) {
      // Only 401 / 403 mean "signed out". No network, a busy or restarting server: the token is still good, so stay signed in.
      const out = e instanceof ApiError && (e.status === 401 || e.status === 403);
      setUser((cur) => (out ? null : (cur ?? savedUser())));
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
      else if (!getToken()) localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
  }, [user, ready]);

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, [refresh]);

  // A signed-in learner picks another track here: save it to the account too, else the next sign-in (or the app)
  // brings the old track back. Only a change made after both have loaded counts (not the restore on page load).
  const pickedId = picked?.id ?? null;
  const userId = user?.id ?? null;
  const accountTrack = user?.preferred_track_id ?? null;
  const seenPick = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    if (!ready || !trackReady) return;
    const before = seenPick.current;
    seenPick.current = pickedId;
    if (before === undefined || before === pickedId || !userId || !pickedId || pickedId === accountTrack) return;
    api("me", { method: "PUT", body: { preferred_track_id: pickedId } })
      .then(() => setUser((cur) => (cur && cur.id === userId ? { ...cur, preferred_track_id: pickedId } : cur)))
      .catch(() => {});
  }, [ready, trackReady, pickedId, userId, accountTrack]);

  // Any call answered 401 (token expired or revoked elsewhere): show the signed-out state at once, not a stale account.
  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener(SIGNED_OUT_EVENT, out);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, out);
  }, []);

  /** After sign-in: the account's saved track wins; else push the visitor's pick up. Then save guest mock tests. */
  const signIn = useCallback(
    (token: string, u: User) => {
      try {
        localStorage.setItem(TOKEN_KEY, token);
      } catch {
        /* ignore */
      }
      setUser(u);
      if (u.preferred_track_id) pick(u.preferred_track_id);
      else if (picked) api("me", { method: "PUT", body: { preferred_track_id: picked.id } }).catch(() => {});
      syncGuestAttempts().catch(() => {});
    },
    [pick, picked],
  );

  const signOut = useCallback(async () => {
    // Let unsaved study progress reach the account first (it is cleared from this browser on sign-out).
    const wait: Promise<unknown>[] = [];
    window.dispatchEvent(new CustomEvent(BEFORE_SIGN_OUT_EVENT, { detail: { wait } }));
    await Promise.all(wait.map((p) => p.catch(() => {})));
    await api("auth/logout", { method: "POST" }).catch(() => {});
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, ready, signIn, signOut, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
