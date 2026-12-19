import type { Metadata } from "next";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";
import PreviewBanner from "@/components/preview/PreviewBanner";
import VineyardConsulting from "@/lib/previews/VineyardConsulting";
import { getClientPreview } from "@/lib/previews";

export const dynamic = "force-dynamic";

const mockups: Partial<Record<string, ComponentType>> = {
  "vineyard-consulting": VineyardConsulting,
};

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  const p = getClientPreview(params.token);
  return { title: p ? `${p.clientName} 홈페이지 시안` : "Not found" };
}

export default async function PreviewSitePage({
  params: paramsPromise,
}: {
  params: Promise<{ token: string }>;
}) {
  const params = await paramsPromise;
  const preview = getClientPreview(params.token);
  if (!preview) notFound();
  const Mockup = mockups[preview.mockup];
  if (!Mockup) notFound();

  return (
    <>
      <PreviewBanner backHref={`/preview/${preview.token}`} backLabel="← 구성안" />
      <Mockup />
    </>
  );
}
