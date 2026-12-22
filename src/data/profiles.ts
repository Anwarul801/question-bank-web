// Example subjects and institutions per kind of exam, for the header menu text ("যেমন …").
// The home page itself shows real data (components/home/HomeData.tsx).

export type ProfileKey = "it" | "gen" | "bank" | "law" | "adm" | "msc";

export type Profile = {
  subjects: [string, string, string][]; // short label, name, topics
  papers: [string, string, string][]; // short label, institution, posts
};

const IT_SUBJ: Profile["subjects"] = [
  ["PR", "Programming", "C, Java, Python, OOP"],
  ["DB", "Database (DBMS)", "SQL, Normalization, Transaction"],
  ["CN", "Computer Networking", "OSI, TCP/IP, Subnetting"],
  ["OS", "Operating System", "Process, Scheduling, Memory"],
  ["DS", "Data Structure", "Stack, Queue, Tree, Graph"],
  ["AL", "Algorithm", "Sorting, Searching, Complexity"],
  ["SE", "Software Engineering", "SDLC, Testing, UML"],
  ["CA", "Computer Architecture", "CPU, Memory, Pipeline"],
  ["DL", "Digital Logic", "Boolean Algebra, Gate, Flip-flop"],
  ["CS", "Cyber Security", "Cryptography, Attack, Firewall"],
  ["WT", "Web Technology", "HTML, CSS, JavaScript, PHP"],
  ["AI", "AI & Machine Learning", "Search, ML-এর মূল ধারণা"],
];

export const PROFILES: Record<ProfileKey, Profile> = {
  it: {
    subjects: IT_SUBJ,
    papers: [
      ["BB", "বাংলাদেশ ব্যাংক", "AD (ICT), Programmer, Maintenance Engineer"],
      ["BSC", "ব্যাংকার্স সিলেকশন কমিটি", "Assistant Programmer, Programmer, Senior Officer (IT)"],
      ["PSC", "সরকারি কর্ম কমিশন", "নন-ক্যাডার IT পদ"],
      ["PW", "পাওয়ার সেক্টর", "Assistant Programmer, Assistant Engineer (IT)"],
      ["GS", "পেট্রোবাংলা ও গ্যাস কোম্পানি", "Assistant Manager (IT / Computer)"],
    ],
  },
  gen: {
    subjects: [
      ["বা", "বাংলা ভাষা ও সাহিত্য", "ব্যাকরণ, সাহিত্যিক, বিখ্যাত উক্তি"],
      ["EN", "English Language & Literature", "Grammar, Vocabulary, Literature"],
      ["বাং", "বাংলাদেশ বিষয়াবলি", "ইতিহাস, সংবিধান, অর্থনীতি"],
      ["আ", "আন্তর্জাতিক বিষয়াবলি", "সংস্থা, চুক্তি, সমসাময়িক ঘটনা"],
      ["ভূ", "ভূগোল, পরিবেশ ও দুর্যোগ", "জলবায়ু, দুর্যোগ ব্যবস্থাপনা"],
      ["বি", "সাধারণ বিজ্ঞান", "পদার্থ, রসায়ন, জীববিজ্ঞান"],
      ["IT", "কম্পিউটার ও তথ্যপ্রযুক্তি", "হার্ডওয়্যার, নেটওয়ার্ক, ইন্টারনেট"],
      ["গ", "গাণিতিক যুক্তি", "বীজগণিত, জ্যামিতি, পরিমিতি"],
      ["মা", "মানসিক দক্ষতা", "ভাষাগত যুক্তি, সমস্যা সমাধান"],
      ["নৈ", "নৈতিকতা, মূল্যবোধ ও সুশাসন", "মূল্যবোধ, সুশাসন, শুদ্ধাচার"],
    ],
    papers: [
      ["BCS", "বাংলাদেশ সরকারি কর্ম কমিশন", "বিসিএস প্রিলিমিনারি ও লিখিত"],
      ["PSC", "সরকারি কর্ম কমিশন (নন-ক্যাডার)", "৯ম থেকে ২০তম গ্রেডের পদ"],
      ["DPE", "প্রাথমিক শিক্ষা অধিদপ্তর", "সহকারী শিক্ষক নিয়োগ"],
      ["NT", "এনটিআরসিএ", "স্কুল ও কলেজ পর্যায় শিক্ষক নিবন্ধন"],
      ["MIN", "মন্ত্রণালয় ও অধিদপ্তর", "প্রশাসনিক কর্মকর্তা, অফিস সহকারী"],
    ],
  },
  bank: {
    subjects: [
      ["বা", "বাংলা", "ব্যাকরণ, সাহিত্য, অনুবাদ"],
      ["EN", "English", "Grammar, Vocabulary, Comprehension"],
      ["MA", "Mathematics", "লাভ-ক্ষতি, সুদ, শতকরা, অনুপাত"],
      ["GK", "সাধারণ জ্ঞান", "বাংলাদেশ, আন্তর্জাতিক, অর্থনীতি"],
      ["IT", "Computer & ICT", "MS Office, নেটওয়ার্ক, সাইবার নিরাপত্তা"],
      ["AN", "Analytical Ability", "Puzzle, Data Sufficiency, Series"],
      ["BF", "Banking & Finance", "মুদ্রানীতি, ব্যাংকিং পরিভাষা"],
      ["WR", "লিখিত প্রস্তুতি", "ফোকাস রাইটিং, অনুবাদ, রচনা"],
    ],
    papers: [
      ["BB", "বাংলাদেশ ব্যাংক", "সহকারী পরিচালক, অফিসার (জেনারেল)"],
      ["BSC", "ব্যাংকার্স সিলেকশন কমিটি", "সিনিয়র অফিসার, অফিসার, অফিসার (ক্যাশ)"],
      ["SB", "বিশেষায়িত ব্যাংক", "কৃষি ব্যাংক, রাকাব, প্রবাসী কল্যাণ ব্যাংক"],
      ["PB", "বেসরকারি ব্যাংক", "এমটিও, প্রবেশনারি অফিসার, ট্রেইনি অফিসার"],
      ["FI", "আর্থিক প্রতিষ্ঠান", "বিভিন্ন ননব্যাংক আর্থিক প্রতিষ্ঠানের অফিসার পদ"],
    ],
  },
  law: {
    subjects: [
      ["সং", "সংবিধান", "মৌলিক অধিকার, সংশোধনী"],
      ["দে", "দেওয়ানি কার্যবিধি", "মামলা, ডিক্রি, আপিল"],
      ["ফৌ", "ফৌজদারি কার্যবিধি", "গ্রেপ্তার, জামিন, বিচার"],
      ["দণ্ড", "দণ্ডবিধি", "অপরাধ, শাস্তি, ব্যতিক্রম"],
      ["সা", "সাক্ষ্য আইন", "প্রাসঙ্গিকতা, স্বীকারোক্তি"],
      ["চু", "চুক্তি ও সম্পত্তি আইন", "চুক্তি আইন, সম্পত্তি হস্তান্তর"],
      ["বা", "বাংলা", "ব্যাকরণ, সাহিত্য"],
      ["EN", "English", "Grammar, Vocabulary"],
      ["GK", "সাধারণ জ্ঞান", "বাংলাদেশ ও আন্তর্জাতিক"],
    ],
    papers: [
      ["BJS", "বাংলাদেশ জুডিশিয়াল সার্ভিস কমিশন", "সহকারী জজ প্রিলিমিনারি ও লিখিত"],
      ["BAR", "বাংলাদেশ বার কাউন্সিল", "অ্যাডভোকেটশিপ এমসিকিউ ও লিখিত"],
      ["PSC", "সরকারি কর্ম কমিশন", "আইন সংক্রান্ত নন-ক্যাডার পদ"],
    ],
  },
  adm: {
    subjects: [
      ["প", "পদার্থবিজ্ঞান", "ভেক্টর, গতিবিদ্যা, তড়িৎ"],
      ["র", "রসায়ন", "পর্যায় সারণি, জৈব রসায়ন"],
      ["জী", "জীববিজ্ঞান", "কোষ, জেনেটিক্স, শারীরতত্ত্ব"],
      ["উগ", "উচ্চতর গণিত", "ক্যালকুলাস, ম্যাট্রিক্স, জ্যামিতি"],
      ["বা", "বাংলা", "ব্যাকরণ, পাঠ্য সাহিত্য"],
      ["EN", "English", "Grammar, Vocabulary"],
      ["হি", "হিসাববিজ্ঞান ও ব্যবসায়", "বাণিজ্য বিভাগের জন্য"],
      ["সা", "সাধারণ জ্ঞান", "মানবিক বিভাগের জন্য"],
    ],
    papers: [
      ["DU", "ঢাকা বিশ্ববিদ্যালয়", "বিজ্ঞান, ব্যবসায় শিক্ষা, কলা ইউনিট"],
      ["BUET", "বুয়েট", "প্রকৌশল ভর্তি পরীক্ষা"],
      ["MED", "মেডিকেল ও ডেন্টাল", "এমবিবিএস ও বিডিএস ভর্তি"],
      ["GST", "গুচ্ছ বিশ্ববিদ্যালয় (জিএসটি)", "বিজ্ঞান, ব্যবসায় শিক্ষা, মানবিক"],
      ["AGRI", "কৃষি গুচ্ছ", "কৃষি বিশ্ববিদ্যালয়সমূহ"],
    ],
  },
  msc: {
    subjects: IT_SUBJ.slice(0, 8),
    papers: [
      ["DU", "ঢাকা বিশ্ববিদ্যালয়", "এমএসসি ইন সিএসই ভর্তি"],
      ["IICT", "বুয়েট আইআইসিটি", "এমএসসি ইন আইসিটি ভর্তি"],
      ["JU", "জাহাঙ্গীরনগর বিশ্ববিদ্যালয়", "আইআইটি মাস্টার্স ভর্তি"],
    ],
  },
};

/** Root track (English name from the API) → which content profile to show. */
const BY_ROOT: Record<string, ProfileKey> = {
  "IT Jobs": "it",
  BCS: "gen",
  Bank: "bank",
  "General Bank": "bank",
  "PSC (Non-Cadre)": "gen",
  NTRCA: "gen",
  "Primary Teacher": "gen",
  "Govt Jobs": "gen",
  "Judicial Service (BJS)": "law",
  "University Admission": "adm",
  "M.Sc Admission": "msc",
};

export function profileFor(rootName?: string | null): Profile {
  return PROFILES[(rootName && BY_ROOT[rootName]) || "it"];
}
