"use client";

// শুনে পড়ুন: reads questions aloud with the browser's own voice (Web Speech API), a Bangla one when the
// device has it. Same reading order as the app (lib/core/reader.dart): question → options → right answer.

import { bn } from "@/lib/bn";
import type { Question } from "@/lib/types";

/** Plain text of a question field (HTML removed), for reading aloud. */
export function plainText(html: unknown): string {
  return String(html ?? "")
    .replace(/<br\s*\/?>/gi, "। ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits a long text at sentence ends. Browsers (Chrome especially) stop a long utterance part-way,
 * so web pieces are much shorter than the app's.
 */
export function speechChunks(text: string, max = 220): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let rest = text;
  while (rest.length > max) {
    const head = rest.slice(0, max);
    let cut = -1;
    for (const m of head.matchAll(/[।?!.,;]\s/g)) cut = (m.index ?? 0) + m[0].length;
    if (cut < max / 3) cut = rest.lastIndexOf(" ", max);
    if (cut <= 0) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

const LETTERS: Record<string, string> = { a: "ক", b: "খ", c: "গ", d: "ঘ", e: "ঙ" };
const letter = (key: string) => LETTERS[key.toLowerCase()] ?? key;

/** What to read for one question, in order. Long parts come as several pieces. */
export function questionSpeech(q: Question, no: number, { options = true, answer = true, explain = false } = {}): string[] {
  const out: string[] = [];
  const long = (label: string, text: string) => {
    if (!text) return;
    const pieces = speechChunks(text);
    out.push(`${label}: ${pieces[0]}`);
    out.push(...pieces.slice(1));
  };
  const head = speechChunks(`প্রশ্ন ${bn(no)}। ${plainText(q.text)}`);
  out.push(...head);
  if (q.type === "mcq" && q.options.length) {
    if (options) for (const o of q.options) out.push(...speechChunks(`${letter(o.key)}। ${plainText(o.text)}`));
    const right = q.options.find((o) => o.key === q.correct);
    if (answer && right) out.push(...speechChunks(`সঠিক উত্তর: ${letter(right.key)}। ${plainText(right.text)}`));
  } else if (answer) {
    long("উত্তর", plainText(q.answer));
  }
  if (explain) long("ব্যাখ্যা", plainText(q.explanation));
  return out;
}

/** One voice engine for the page. */
export class Reader {
  speed = 1;
  /** The device has voices but none Bangla (the text is then read by another voice, often badly). */
  noBangla = false;
  readonly supported: boolean;
  private voice: SpeechSynthesisVoice | null = null;
  private gen = 0;
  private current: SpeechSynthesisUtterance | null = null; // kept so Chrome does not drop its events
  private onVoices = () => this.pick();

  constructor() {
    this.supported = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    if (this.supported) {
      this.pick();
      window.speechSynthesis.addEventListener?.("voiceschanged", this.onVoices);
    }
  }

  private pick() {
    const all = window.speechSynthesis.getVoices();
    const norm = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
    this.voice = all.find((v) => norm(v) === "bn-bd") ?? all.find((v) => norm(v) === "bn-in") ?? all.find((v) => norm(v).startsWith("bn")) ?? null;
    this.noBangla = all.length > 0 && !this.voice;
  }

  /** Reads [text]; [onDone] when it has been read to the end (not when stopped). */
  speak(text: string, onDone: () => void, onError?: () => void) {
    if (!this.supported) return onError?.();
    const g = ++this.gen;
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.voice?.lang ?? "bn-BD";
    if (this.voice) u.voice = this.voice;
    u.rate = this.speed;
    u.onend = () => g === this.gen && onDone();
    u.onerror = (e) => {
      if (g !== this.gen || e.error === "interrupted" || e.error === "canceled") return;
      onError?.();
    };
    this.current = u;
    synth.speak(u);
    if (synth.paused) synth.resume();
  }

  stop() {
    this.gen++;
    this.current = null;
    if (this.supported) window.speechSynthesis.cancel();
  }

  dispose() {
    this.stop();
    if (this.supported) window.speechSynthesis.removeEventListener?.("voiceschanged", this.onVoices);
  }
}
