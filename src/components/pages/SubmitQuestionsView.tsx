"use client";

import { useNow } from "@/lib/use-now";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { card, Column, postForm } from "@/components/account/shared";
import { errorText, Field, Msg } from "@/components/auth/AuthUi";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { btn, PageHead } from "@/components/ui/kit";
import { bn } from "@/lib/bn";

const MAX_FILES = 10;
const MAX_BYTES = 10 * 1024 * 1024;

type Picked = { file: File; url: string | null };

export function SubmitQuestionsView() {
  return (
    <RequireLogin title="প্রশ্ন পাঠাতে লগইন করুন">
      <PageHead icon="upload" title="প্রশ্ন পাঠান" sub="যে পরীক্ষা দিয়েছেন তার প্রশ্নের ছবি পাঠান। যাচাইয়ের পর প্রতিটি নতুন প্রশ্নের জন্য পয়েন্ট পাবেন।" />
      <Column>
        <Form />
      </Column>
    </RequireLogin>
  );
}

function Form() {
  const now = useNow();
  const router = useRouter();
  const track = useActiveTrack();
  const input = useRef<HTMLInputElement>(null);
  const [exam, setExam] = useState("");
  const [date, setDate] = useState("");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  // free the preview URLs when leaving
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  useEffect(() => () => filesRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url)), []);

  const add = (list: FileList | null) => {
    if (!list) return;
    const ok: Picked[] = [];
    let skipped = 0;
    for (const f of Array.from(list)) {
      if (files.length + ok.length >= MAX_FILES) break;
      if (f.size > MAX_BYTES || !/^image\/|application\/pdf/.test(f.type)) {
        skipped++;
        continue;
      }
      ok.push({ file: f, url: f.type.startsWith("image/") ? URL.createObjectURL(f) : null });
    }
    setFiles((cur) => [...cur, ...ok]);
    setMsg(skipped ? { text: `${bn(skipped)}টি ফাইল নেওয়া যায়নি (শুধু ছবি বা PDF, ১০MB পর্যন্ত)।` } : null);
  };

  const remove = (i: number) =>
    setFiles((cur) => {
      const f = cur[i];
      if (f?.url) URL.revokeObjectURL(f.url);
      return cur.filter((_, j) => j !== i);
    });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam.trim()) return setMsg({ text: "পরীক্ষার নাম লিখুন।" });
    if (!files.length && !text.trim()) return setMsg({ text: "ছবি যোগ করুন বা প্রশ্ন লিখে দিন।" });
    setBusy(true);
    setMsg(null);
    try {
      const form = new FormData();
      form.append("exam_name", exam.trim());
      if (text.trim()) form.append("text", text.trim());
      if (note.trim()) form.append("note", note.trim());
      if (date) form.append("exam_date", date);
      if (track.chosen) form.append("track_id", String(track.id));
      files.forEach((f) => form.append("files[]", f.file, f.file.name)); // Laravel reads files[]
      const r = await postForm("submissions", form);
      setMsg({ text: r.message ?? "ধন্যবাদ!", ok: true });
      router.push("/account/submissions");
    } catch (err) {
      setMsg({ text: errorText(err) });
      setBusy(false);
    }
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-4">
      <div className="relative flex items-center gap-4 overflow-hidden rounded-[24px] bg-deep p-6 text-white">
        <div className="flex flex-1 flex-col gap-1">
          <strong className="text-xl">পরীক্ষার প্রশ্ন শেয়ার করুন</strong>
          <span className="text-sm leading-relaxed text-[#C9D8EA]">আপনার পাঠানো প্রশ্নে হাজারো পরীক্ষার্থী উপকৃত হবে। যাচাইয়ের পর প্রতিটি নতুন প্রশ্নের জন্য পয়েন্ট পাবেন।</span>
        </div>
        <span className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FFC56B] sm:flex">
          <Icon name="heart" size={32} />
        </span>
      </div>

      <section className={`${card} flex flex-col gap-4`}>
        <Field id="sub-exam" label="পরীক্ষার নাম" value={exam} onChange={setExam} placeholder="যেমন: সোনালী ব্যাংক AP 2026" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sub-date" className="text-sm font-bold">
            পরীক্ষার তারিখ (ঐচ্ছিক)
          </label>
          <input id="sub-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} max={now ? now.toISOString().slice(0, 10) : undefined} className="h-12 rounded-xl border border-line bg-surface px-3.5 text-[16px] text-ink" />
        </div>
      </section>

      <section className={`${card} flex flex-col gap-3`} aria-label="প্রশ্নের ছবি">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">প্রশ্নের ছবি / PDF</h2>
          <span className="text-sm text-muted">
            {bn(files.length)}/{bn(MAX_FILES)}
          </span>
        </div>
        <input ref={input} type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
        <div
          className="grid grid-cols-3 gap-2.5 sm:grid-cols-5"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            add(e.dataTransfer.files);
          }}
        >
          {files.length < MAX_FILES && (
            <button type="button" onClick={() => input.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-navy/40 bg-navy-soft text-navy">
              <Icon name="plus" size={26} stroke={2.4} />
              <span className="text-xs font-bold">যোগ করুন</span>
            </button>
          )}
          {files.map((f, i) => (
            <div key={`${f.file.name}-${i}`} className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-bg">
              {f.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- local preview (blob URL)
                <img src={f.url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-muted">
                  <Icon name="file" size={22} className="text-brand" />
                  <span className="line-clamp-2 break-all">{f.file.name}</span>
                </span>
              )}
              <button type="button" onClick={() => remove(i)} aria-label="সরান" className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white">
                <Icon name="close" size={14} stroke={2.6} />
              </button>
            </div>
          ))}
        </div>
        <span className="text-[13px] text-muted">ছবি বা PDF, প্রতিটি ১০MB পর্যন্ত। এখানে টেনে এনেও ছাড়তে পারেন।</span>
      </section>

      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sub-text" className="text-sm font-bold">
            অথবা প্রশ্ন লিখে দিন
          </label>
          <textarea id="sub-text" value={text} onChange={(e) => setText(e.target.value)} rows={6} className="rounded-xl border border-line bg-surface px-3.5 py-3 text-[16px] leading-relaxed text-ink" />
        </div>
        <Field id="sub-note" label="নোট (ঐচ্ছিক)" value={note} onChange={setNote} placeholder="যেমন: সেট B, সকালের শিফট" />
      </section>

      <Msg text={msg?.text ?? null} ok={msg?.ok} />
      <button type="submit" disabled={busy} className={`${btn.primary} h-12`}>
        <Icon name="send" size={18} /> {busy ? "পাঠানো হচ্ছে…" : "পাঠান"}
      </button>
    </form>
  );
}
