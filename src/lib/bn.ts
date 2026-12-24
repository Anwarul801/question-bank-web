const DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

const NTH: Record<number, string> = { 1: "ম", 2: "য়", 3: "য়", 4: "র্থ", 5: "ম", 6: "ষ্ঠ", 7: "ম", 8: "ম", 9: "ম", 10: "ম" };

/** 1 → "১ম", 2 → "২য়", 11 → "১১তম" */
export const nth = (n: number) => bn(n) + (NTH[n] ?? "তম");

/** 12 → "১২" */
export function bn(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => DIGITS[Number(d)]);
}
