import Image from "next/image";
import Link from "next/link";

/** Uploaded ABC Question Bank logo (public/images/logo.png, 611×320). */
export function Logo({ height = 50, className = "" }: { height?: number; className?: string }) {
  return (
    <Link href="/" aria-label="ABC Question Bank, হোম" className={`flex shrink-0 items-center ${className}`}>
      <Image
        src="/images/logo.png"
        alt="ABC Question Bank"
        width={611}
        height={320}
        priority
        style={{ height, width: "auto" }}
        className="block rounded-[10px] bg-white"
      />
    </Link>
  );
}
