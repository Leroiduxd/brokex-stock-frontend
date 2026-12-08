import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TradeTerminal } from "../../../components/TradeTerminal";
import {
  STOCK_REGISTRY,
  SUPPORTED_ASSETS,
  tickerFromSymbol,
} from "../../../config/assets";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://brokex.trade";

export function generateStaticParams() {
  return SUPPORTED_ASSETS.map((asset) => ({
    symbol: asset.ticker.toLowerCase(),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol } = await params;
  const ticker = tickerFromSymbol(symbol);
  if (!ticker) {
    return {
      title: "Asset Not Found | Brokex",
    };
  }
  const asset = STOCK_REGISTRY[ticker];
  const canonical = `${SITE_URL}/trade/${asset.ticker.toLowerCase()}`;
  const title = `Trade ${asset.companyName} (${asset.tokenSymbol}) | Brokex`;
  const description = `Trade tokenized ${asset.companyName} (${asset.tokenSymbol}) spot margin on Base with Brokex. Real Aerodrome DEX liquidity, on-chain liquidation health, and Chainlink oracle validation.`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Brokex",
      type: "website",
      images: [
        {
          url: `${SITE_URL}/og-image.png`,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: `${asset.companyName} (${asset.tokenSymbol}) on Brokex`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/og-image.png`],
    },
  };
}

export default async function TradeAssetPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  const ticker = tickerFromSymbol(symbol);
  if (!ticker) {
    notFound();
  }
  const asset = STOCK_REGISTRY[ticker];
  const canonical = `${SITE_URL}/trade/${asset.ticker.toLowerCase()}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: `Brokex — ${asset.companyName} (${asset.tokenSymbol})`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        url: canonical,
        description: `Physical spot margin trading terminal for ${asset.companyName} (${asset.tokenSymbol}) on Base.`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Brokex",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: `Trade ${asset.tokenSymbol}`,
            item: canonical,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="sr-only" aria-label="Asset Market Context">
        <h2>
          {asset.companyName} ({asset.ticker}) — {asset.tokenSymbol} on Base
        </h2>
        <p>
          Brokex provides physical spot margin trading for {asset.companyName} (
          {asset.tokenSymbol}) settled via Aerodrome DEX liquidity on Base (
          {asset.exchange}).
        </p>
      </section>
      <TradeTerminal initialSymbol={asset.ticker} />
    </>
  );
}
