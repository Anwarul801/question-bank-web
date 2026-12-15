"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useTrack } from "@/components/track/TrackProvider";
import { api, getToken, TOKEN_KEY } from "@/lib/client";
import { syncGuestAttempts } from "@/lib/guest-attempts";
import type { User } from "@/lib/types";

type AuthCtx = {
  user: User | null;
  ready: boolean; // false until the saved token has been checked
  signIn: (token: string, user: User) => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const { picked, pick } = useTrack();

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api<User>("me"));
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, [refresh]);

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
