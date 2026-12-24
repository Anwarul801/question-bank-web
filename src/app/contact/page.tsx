import type { Metadata } from "next";
import Link from "next/link";
import { Icon, tone, type IconName } from "@/components/ui/Icon";
import { Html } from "@/components/ui/kit";
import { getSupport } from "@/lib/api";
import { getPage } from "@/lib/server-api";

export const metadata: Metadata = { alternates: { canonical: "/contact" },
  title: "যোগাযোগ",
  description: "ABC Question Bank-এর সাথে যোগাযোগ করুন: প্রশ্নের ভুল জানানো, প্রশ্ন পাঠানো বা অ্যাকাউন্টের সমস্যা।",
};

type Row = { icon: IconName; title: string; text: string; href: string };

/** Always there (the footer links to it): details from the admin's Settings, plus the admin's own "contact" page when written. */
export default async function Page() {
  const [s, page] = await Promise.all([getSupport(), getPage("contact")]);
  const wa = s.whatsapp?.replace(/\D/g, "").replace(/^0/, "880");
  const direct = [
    s.email && { icon: "mail", title: "ইমেইল", text: s.email, href: `mailto:${s.email}` },
    s.phone && { icon: "bell", title: "ফোন", text: s.phone, href: `tel:${s.phone.replace(/[^\d+]/g, "")}` },
    wa && { icon: "chat", title: "WhatsApp", text: s.whatsapp, href: `https://wa.me/${wa}` },
    s.telegram && { icon: "chat", title: "Telegram গ্রুপ", text: "প্রশ্ন করুন, সবাই মিলে উত্তর মিলিয়ে নিন", href: s.telegram },
    s.facebook && { icon: "user", title: "Facebook", text: "পেজে মেসেজ দিন", href: s.facebook },
  ].filter(Boolean) as Row[];
  const help: Row[] = [
    { icon: "alert", title: "প্রশ্নে ভুল পেয়েছেন?", text: "প্রশ্নের নিচে “ভুল জানান” চাপুন, আমরা যাচাই করে ঠিক করে দেব।", href: "/questions" },
    { icon: "pen", title: "প্রশ্ন পাঠাতে চান?", text: "পরীক্ষার প্রশ্নের ছবি বা PDF পাঠান, গৃহীত হলে পয়েন্ট পাবেন।", href: "/account/submit" },
    { icon: "book", title: "সাধারণ জিজ্ঞাসা", text: "লগইন, ফ্রি ব্যবহার আর অ্যাপ নিয়ে প্রশ্নের উত্তর।", href: "/#faq" },
  ];

  const card = (r: Row, i: number) => {
    const inner = (
      <>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone(i)}`}>
          <Icon name={r.icon} size={20} />
        </span>
        <span className="flex min-w-0 flex-col">
          <strong className="text-base text-ink">{r.title}</strong>
          <span className="break-words text-sm leading-relaxed text-muted">{r.text}</span>
        </span>
      </>
    );
    const cls = "flex items-start gap-3.5 rounded-xl border border-line bg-surface p-5 transition hover:border-navy";
    if (r.href.startsWith("/"))
      return (
        <Link key={r.title} href={r.href} className={cls}>
          {inner}
        </Link>
      );
    return (
      <a key={r.title} href={r.href} className={cls} {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>
        {inner}
      </a>
    );
  };

  return (
    <div className="container-x flex max-w-[960px] flex-col gap-6 pb-18 pt-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold md:text-4xl">যোগাযোগ</h1>
        <p className="text-base leading-relaxed text-muted">কোনো সমস্যা, পরামর্শ বা ভুল চোখে পড়লে আমাদের জানান।</p>
      </header>
      {direct.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{direct.map(card)}</div>}
      {page && (
        <article className="rounded-2xl border border-line bg-surface p-6 md:p-8">
          <Html html={page.body} className="text-[16px] leading-loose" />
        </article>
      )}
      <h2 className="text-xl font-bold">দ্রুত সাহায্য</h2>
      <div className="grid gap-3 sm:grid-cols-3">{help.map(card)}</div>
    </div>
  );
}
