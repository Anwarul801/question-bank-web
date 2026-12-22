// Links shown on the site. Fill these from .env.local (see .env.example).
export const SITE = {
  name: "ABC Question Bank",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  playStore: process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? "https://play.google.com/store/apps/details?id=com.abc.questionbank",
  telegram: process.env.NEXT_PUBLIC_TELEGRAM_URL ?? "",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  youtube: process.env.NEXT_PUBLIC_YOUTUBE_URL ?? "",
};
