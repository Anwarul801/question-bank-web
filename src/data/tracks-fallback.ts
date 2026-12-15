import type { TrackNode } from "@/lib/api";

// Copy of GET /api/v1/tracks (Dec 2026). Used only when the API can't be reached.
type Raw = [number, string, string, Raw[]?, string?];

const raw: Raw[] = [
  [1, "IT Jobs", "আইটি জব", [
    [2, "Bank IT", "ব্যাংক আইটি", [
      [3, "Bangladesh Bank IT", "বাংলাদেশ ব্যাংক আইটি", [
        [4, "Bangladesh Bank Assistant Director (ICT)", "বাংলাদেশ ব্যাংক সহকারী পরিচালক (আইসিটি)"],
      ]],
      [5, "Govt Bank IT (Combined / BSCS)", "সরকারি ব্যাংক আইটি (সমন্বিত)"],
      [6, "Specialized Bank IT", "বিশেষায়িত ব্যাংক আইটি"],
      [7, "Private Bank IT", "বেসরকারি ব্যাংক আইটি"],
    ]],
    [8, "BPSC Non-Cadre IT", "বিপিএসসি নন-ক্যাডার আইটি"],
    [9, "BCS Technical (CSE-971 / ICT-281)", "বিসিএস কারিগরি (সিএসই/আইসিটি)"],
    [10, "Power Sector IT", "বিদ্যুৎ খাত আইটি"],
    [11, "Gas & Petrobangla IT", "গ্যাস ও পেট্রোবাংলা আইটি"],
    [12, "Telecom, ICT & Media IT", "টেলিকম, আইসিটি ও মিডিয়া আইটি"],
    [13, "Finance & Regulator IT", "আর্থিক ও নিয়ন্ত্রক সংস্থা আইটি"],
    [14, "Research & Science Org IT", "গবেষণা ও বিজ্ঞান প্রতিষ্ঠান আইটি"],
    [15, "Education & Teaching IT", "শিক্ষা ও শিক্ষকতা (আইসিটি)"],
    [16, "Transport, Port & Infrastructure IT", "যোগাযোগ, বন্দর ও অবকাঠামো আইটি"],
    [17, "Industry & Corporation IT", "শিল্প ও কর্পোরেশন আইটি"],
    [18, "Defence & Security IT", "প্রতিরক্ষা ও নিরাপত্তা আইটি"],
    [19, "University IT", "বিশ্ববিদ্যালয় আইটি"],
  ], "ri-computer-line"],
  [20, "BCS", "বিসিএস", [
    [21, "BCS Preliminary", "বিসিএস প্রিলিমিনারি"],
    [22, "BCS Written (General Cadre)", "বিসিএস লিখিত (সাধারণ ক্যাডার)"],
    [23, "BCS Written (Professional Cadre)", "বিসিএস লিখিত (পেশাগত ক্যাডার)"],
    [24, "BCS Viva", "বিসিএস ভাইভা"],
    [25, "Special BCS", "বিশেষ বিসিএস"],
  ], "ri-flag-line"],
  [26, "Bank", "সরকারি ব্যাংক", [
    [27, "Bangladesh Bank", "বাংলাদেশ ব্যাংক"],
    [28, "Govt Bank (Combined / BSCS)", "সরকারি ব্যাংক (সমন্বিত)", [
      [29, "Senior Officer (General)", "সিনিয়র অফিসার (জেনারেল)"],
      [30, "Officer (General)", "অফিসার (জেনারেল)"],
      [31, "Officer (Cash)", "অফিসার (ক্যাশ)"],
    ]],
    [32, "Specialized Bank", "বিশেষায়িত ব্যাংক"],
    [33, "Non-Bank Financial Institution", "আর্থিক প্রতিষ্ঠান (ননব্যাংক)"],
  ], "ri-bank-line"],
  [34, "General Bank", "জেনারেল ব্যাংক (বেসরকারি)", [
    [35, "MTO / Probationary Officer", "এমটিও / প্রবেশনারি অফিসার"],
    [36, "Trainee / Cash Officer", "ট্রেইনি / ক্যাশ অফিসার"],
    [37, "Islamic Bank", "ইসলামী ব্যাংক"],
  ], "ri-building-2-line"],
  [38, "PSC (Non-Cadre)", "পিএসসি (নন-ক্যাডার)", [
    [39, "9th Grade Posts", "৯ম গ্রেড"],
    [40, "10th Grade Posts", "১০ম গ্রেড"],
    [41, "11th–20th Grade Posts", "১১–২০তম গ্রেড"],
    [42, "Govt High School Assistant Teacher", "সরকারি মাধ্যমিক সহকারী শিক্ষক"],
  ], "ri-government-line"],
  [43, "NTRCA", "এনটিআরসিএ", [
    [44, "School Level", "স্কুল পর্যায়"],
    [45, "College Level", "কলেজ পর্যায়"],
    [46, "Subject Written (ICT / Computer Science)", "বিষয়ভিত্তিক লিখিত (আইসিটি/কম্পিউটার সায়েন্স)"],
  ], "ri-book-read-line"],
  [47, "Primary Teacher", "প্রাথমিক শিক্ষক নিয়োগ", [], "ri-user-star-line"],
  [48, "Govt Jobs", "বিভিন্ন সরকারি চাকরি", [
    [49, "Power & Energy", "বিদ্যুৎ ও জ্বালানি"],
    [50, "Transport & Communication", "যোগাযোগ ও পরিবহন"],
    [51, "Health & Family Planning", "স্বাস্থ্য ও পরিবার পরিকল্পনা"],
    [52, "Food & Agriculture", "খাদ্য ও কৃষি"],
    [53, "Education Administration", "শিক্ষা প্রশাসন"],
    [54, "Law, Security & Intelligence", "আইন-শৃঙ্খলা ও গোয়েন্দা"],
    [55, "Finance, Revenue & Statistics", "অর্থ, রাজস্ব ও পরিসংখ্যান"],
    [56, "Industry & Corporation", "শিল্প ও করপোরেশন"],
    [57, "Local Government & Social Welfare", "স্থানীয় সরকার ও সমাজকল্যাণ"],
    [58, "Ministries & Other Directorates", "মন্ত্রণালয় ও অন্যান্য অধিদপ্তর"],
  ], "ri-building-line"],
  [59, "Judicial Service (BJS)", "বিচার বিভাগীয় সার্ভিস (বিজেএস)", [], "ri-scales-3-line"],
  [60, "University Admission", "বিশ্ববিদ্যালয় ভর্তি", [
    [61, "Science", "বিজ্ঞান", [
      [62, "Engineering (BUET, CKRUET)", "প্রকৌশল"],
      [63, "Medical & Dental", "মেডিকেল ও ডেন্টাল"],
      [64, "Agriculture Cluster", "কৃষি গুচ্ছ"],
      [65, "University Science Units", "বিশ্ববিদ্যালয় বিজ্ঞান ইউনিট"],
    ]],
    [66, "Commerce (Business Studies)", "বাণিজ্য শিক্ষা"],
    [67, "Arts (Humanities)", "মানবিক"],
    [68, "Nursing", "নার্সিং ভর্তি"],
    [69, "GST Cluster", "গুচ্ছ (জিএসটি)"],
  ], "ri-graduation-cap-line"],
  [70, "M.Sc Admission", "এমএসসি ভর্তি", [
    [71, "M.Sc in CSE", "এমএসসি ইন সিএসই"],
    [72, "M.Sc in ICT / IICT", "এমএসসি ইন আইসিটি / আইআইসিটি"],
  ], "ri-book-open-line"],
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function toNode([id, name, name_bn, children = [], icon]: Raw): TrackNode {
  return { id, name, name_bn, slug: slugify(name), icon: icon ?? null, children: children.map(toNode) };
}

export const FALLBACK_TRACKS: TrackNode[] = raw.map(toNode);
