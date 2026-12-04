import type { Metadata } from "next";
import PortfolioTemplateView from "@/components/views/PortfolioTemplateView";
import { getPortfolios } from "@/lib/data";
import { getDict, pageAlternates } from "@/lib/i18n";
import { breadcrumbSchema, jsonLdScriptProps, portfolioCaseSchema } from "@/lib/jsonld";

type Params = { id: string };

export function generateStaticParams(): Params[] {
  return getPortfolios("ko")
    .filter((p) => !p.url)
    .map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  const item = getPortfolios("ko").find((p) => p.id === params.id);
  const dict = getDict("ko");
  if (!item) return { title: dict.notFoundTemplate };
  const tagLine = item.tags.length ? ` 주요 키워드: ${item.tags.join(", ")}.` : "";
  return {
    title: `${item.client} (${item.category}) | 홈페이지 제작 사례`,
    description: `${item.client}의 ${item.category} 홈페이지 제작 사례. ${item.description}${tagLine}`,
    alternates: pageAlternates("ko", `/portfolio/${item.id}`),
    openGraph: {
      title: `${item.client} — ${item.category}`,
      description: item.description,
      images: [item.image],
      type: "article",
    },
  };
}

export default async function PortfolioTemplatePageKo({ params: paramsPromise }: { params: Promise<Params> }) {
  const params = await paramsPromise;
  const item = getPortfolios("ko").find((p) => p.id === params.id);
  return (
    <>
      {item && (
        <>
          <script {...jsonLdScriptProps(portfolioCaseSchema(item, "ko"))} />
          <script
            {...jsonLdScriptProps(
              breadcrumbSchema([
                { name: "홈", path: "/ko" },
                { name: "포트폴리오", path: "/ko/portfolio" },
                { name: item.client, path: `/ko/portfolio/${item.id}` },
              ])
            )}
          />
        </>
      )}
      <PortfolioTemplateView lang="ko" id={params.id} />
    </>
  );
}
