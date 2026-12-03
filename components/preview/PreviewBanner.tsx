import Link from "next/link";
import { site } from "@/lib/site";

// Fixed-height (44px) banner on every client preview page, so nobody mistakes a
// mockup for the client's real website. Mockup headers stick at top-[44px] below it.
export default function PreviewBanner({ backHref, backLabel }: { backHref?: string; backLabel?: string }) {
  return (
    <div className="sticky top-0 z-50 flex h-11 items-center justify-between gap-3 bg-[#4338ca] px-4 text-xs font-medium text-white sm:text-sm">
      <span className="truncate">
        <span className="font-bold">{site.nameKo}</span>
        <span className="hidden sm:inline">이 제안드리는 홈페이지 시안입니다 · 사진·경력·수치·후기는 예시입니다</span>
        <span className="sm:hidden"> 제작 시안 · 예시 포함</span>
      </span>
      {backHref && (
        <Link href={backHref} className="shrink-0 rounded-full bg-white/15 px-3 py-1 font-semibold hover:bg-white/25">
          {backLabel}
        </Link>
      )}
    </div>
  );
}
