"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { api, ApiError } from "@/lib/client";
import type { User } from "@/lib/types";
import { useAuth } from "./AuthProvider";

/** Two columns: a navy panel with what the learner gets, and the form. */
export function AuthShell({ title, sub, points, extra, children }: { title: string; sub: string; points: string[]; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="container-x flex flex-col gap-6 py-10 lg:flex-row lg:items-start">
      <div className="relative flex flex-col gap-5 overflow-hidden rounded-[28px] bg-deep p-8 text-white lg:w-[440px] lg:shrink-0">
        <div aria-hidden="true" className="absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(76,150,220,.4),transparent_65%)]" />
        <h1 className="relative text-3xl font-bold leading-tight md:text-4xl">{title}</h1>
        <p className="relative text-[16px] leading-relaxed text-[#C9D8EA]">{sub}</p>
        <ul className="relative flex flex-col gap-3">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-[15px]">
              <Icon name="check" size={18} stroke={3} className="mt-0.5 shrink-0 text-[#7FE0A6]" />
              {p}
            </li>
          ))}
        </ul>
        {extra}
      </div>
      <div className="flex min-w-0 flex-1 justify-center">
        <div className="flex w-full max-w-[520px] flex-col gap-5 rounded-[28px] border border-line bg-surface p-6 shadow-card md:p-9">{children}</div>
      </div>
    </section>
  );
}

export function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  hint,
  error,
  autoComplete,
  placeholder,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  error?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  const isPw = type === "password";
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPw && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={hint || error ? `${id}-note` : undefined}
          className={`h-12 w-full rounded-xl border bg-surface px-3.5 text-[16px] text-ink ${isPw ? "pr-20" : ""} ${error ? "border-brand" : "border-line"}`}
        />
        {isPw && (
          <button type="button" onClick={() => setShow(!show)} className="absolute right-1.5 top-1.5 h-9 rounded-lg px-2.5 text-sm font-semibold text-navy">
            {show ? "লুকান" : "দেখান"}
          </button>
        )}
      </div>
      {(error || hint) && (
        <span id={`${id}-note`} className={`text-[13px] ${error ? "text-brand" : "text-muted"}`}>
          {error || hint}
        </span>
      )}
    </div>
  );
}

export function Msg({ text, ok }: { text: string | null; ok?: boolean }) {
  if (!text) return null;
  return (
    <p role={ok ? "status" : "alert"} className={`rounded-xl px-3.5 py-3 text-[15px] ${ok ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand"}`}>
      {text}
    </p>
  );
}

/** First field error, or the message. */
export function errorText(e: unknown) {
  if (e instanceof ApiError && e.errors) return Object.values(e.errors)[0]?.[0] ?? e.message;
  return (e as Error).message;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
        };
      };
    };
  }
}

/**
 * "Sign in with Google" (Google Identity Services). Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID —
 * the web client id, also added in admin › App, Ads & Push › Sign in with Google.
 */
export function GoogleButton({ text = "signin_with", referral }: { text?: "signin_with" | "signup_with"; referral?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { signIn } = useAuth();
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !ref.current) return;
    const el = ref.current;
    const init = () => {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setErr(null);
          try {
            const r = await api<{ token: string; user: User }>("auth/google", {
              method: "POST",
              body: { id_token: credential, referral_code: referral || undefined, device_name: "Web" },
            });
            signIn(r.token, r.user);
            router.push("/dashboard");
          } catch (e) {
            setErr(errorText(e));
          }
        },
      });
      window.google?.accounts.id.renderButton(el, { theme: "outline", size: "large", text, shape: "pill", width: 320, locale: "bn" });
    };
    if (window.google) return init();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }, [clientId, signIn, router, text, referral]);

  if (!clientId) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={ref} className="min-h-11" />
      <Msg text={err} />
    </div>
  );
}

export function OrLine() {
  if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) return null;
  return (
    <div className="flex items-center gap-3 text-sm text-muted">
      <span className="h-px flex-1 bg-line" />
      অথবা
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
