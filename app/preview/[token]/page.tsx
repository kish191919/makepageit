import type { Metadata } from "next";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";
import PreviewBanner from "@/components/preview/PreviewBanner";
import VineyardConsultingProposal from "@/lib/previews/VineyardConsultingProposal";
import { getClientPreview } from "@/lib/previews";

export const dynamic = "force-dynamic";

const proposals: Partial<Record<string, ComponentType<{ token: string; greet: string }>>> = {
  "vineyard-consulting": VineyardConsultingProposal,
};

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  const p = getClientPreview(params.token);
  return { title: p ? `${p.clientName} 홈페이지 구성안` : "Not found" };
}

export default async function PreviewProposalPage({
  params: paramsPromise,
}: {
  params: Promise<{ token: string }>;
}) {
  const params = await paramsPromise;
  const preview = getClientPreview(params.token);
  if (!preview) notFound();
  const Proposal = proposals[preview.mockup];
  if (!Proposal) notFound();

  return (
    <>
      <PreviewBanner backHref={`/preview/${preview.token}/site`} backLabel="시안 보기 →" />
      <Proposal token={preview.token} greet={preview.greet} />
    </>
  );
}
