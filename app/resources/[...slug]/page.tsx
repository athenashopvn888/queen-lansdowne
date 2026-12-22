import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ResourceView from "../ResourceView";
import { getResourcePageBySlugParts, getResourceStaticParams, resourceCanonical } from "../resourceData";
import { DRY_HERB_VAPORIZER_VS_VAPE_PEN_ROUTE } from "../dryHerbVaporizerVsVapePen.ts";
import { HOW_TO_PACK_A_BOWL_ROUTE } from "../howToPackABowl.ts";
import { TRICHOMES_FROST_EXPLAINED_ROUTE } from "../trichomesFrostExplained.ts";
import { DRY_HERB_VAPORIZER_WITH_A_BONG_ROUTE } from "../dryHerbVaporizerWithABong.ts";
import { HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE } from "../howToGetAStuckBowlOutOfABong.ts";
import { SESSION_VS_ON_DEMAND_VAPORIZER_ROUTE } from "../sessionVsOnDemandVaporizer.ts";
import { WHAT_IS_A_BOWL_PIECE_ROUTE } from "../whatIsABowlPiece.ts";
import { stripCigarettePhrases } from "../../lib/showCigarettes";

type ResourceRouteProps = {
  params: Promise<{ slug: string[] }>;
};

export function generateStaticParams() {
  return getResourceStaticParams();
}

export async function generateMetadata({ params }: ResourceRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getResourcePageBySlugParts(slug);
  if (!page) return {};
  return {
    title: { absolute: stripCigarettePhrases(page.seoTitle) },
    description: stripCigarettePhrases(page.metaDescription),
    alternates: { canonical: resourceCanonical(page) },
    ...(page.route === TRICHOMES_FROST_EXPLAINED_ROUTE ||
    page.route === HOW_TO_PACK_A_BOWL_ROUTE ||
    page.route === DRY_HERB_VAPORIZER_VS_VAPE_PEN_ROUTE ||
    page.route === WHAT_IS_A_BOWL_PIECE_ROUTE ||
    page.route === SESSION_VS_ON_DEMAND_VAPORIZER_ROUTE ||
    page.route === DRY_HERB_VAPORIZER_WITH_A_BONG_ROUTE ||
    page.route === HOW_TO_GET_A_STUCK_BOWL_OUT_OF_A_BONG_ROUTE
      ? {
          robots: {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              "max-image-preview": "large" as const,
              "max-snippet": -1,
              "max-video-preview": -1,
            },
          },
        }
      : {}),
    openGraph: {
      title: stripCigarettePhrases(page.seoTitle),
      description: stripCigarettePhrases(page.metaDescription),
      url: resourceCanonical(page),
      type: page.kind === "article" || page.kind === "update" ? "article" : "website",
    },
  };
}

export default async function ResourceRoute({ params }: ResourceRouteProps) {
  const { slug } = await params;
  const page = getResourcePageBySlugParts(slug);
  if (!page) notFound();
  return <ResourceView page={page} />;
}
