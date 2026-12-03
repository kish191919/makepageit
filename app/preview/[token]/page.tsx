import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PreviewBanner from "@/components/preview/PreviewBanner";
import YohanKimCpaProposal from "@/lib/previews/YohanKimCpaProposal";
import { getClientPreview } from "@/lib/previews";

export const dynamic = "force-dynamic";

const proposals = {
  "yohan-kim-cpa": YohanKimCpaProposal,
};

export function generateMetadata({ params }: { params: { token: string } }): Metadata {
  const p = getClientPreview(params.token);
  return { title: p ? `${p.clientName} 홈페이지 구성안` : "Not found" };
}

export default function PreviewProposalPage({ params }: { params: { token: string } }) {
  const preview = getClientPreview(params.token);
  if (!preview) notFound();
  const Proposal = proposals[preview.mockup];

  return (
    <>
      <PreviewBanner backHref={`/preview/${preview.token}/site`} backLabel="시안 보기 →" />
      <Proposal token={preview.token} greet={preview.greet} />
    </>
  );
}
