import type { Metadata } from "next";
import { TradeTerminal } from "../components/TradeTerminal";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://brokex.trade";

export const metadata: Metadata = {
  title: {
    absolute: "Trade NVIDIA (NVDAc) | Brokex",
  },
  description:
    "Physical spot margin trading terminal for tokenized equities on Base. Trade NVDAc, AAPLc, MSFTc, GOOGLc, AMZRc, METAc, TSLAx, and SPCX with real Aerodrome liquidity.",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    siteName: "Brokex",
    title: "Trade NVIDIA (NVDAc) | Brokex",
    description:
      "Physical spot margin trading terminal for tokenized equities on Base. Trade NVDAc, AAPLc, MSFTc, GOOGLc, AMZNc, METAc, TSLAc, and SPCXc with real Aerodrome liquidity.",
    url: SITE_URL,
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Brokex — Trade Real Stocks with Up to 2.0x Spot Leverage on Base",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trade NVIDIA (NVDAc) | Brokex",
    description:
      "Physical spot margin trading terminal for tokenized equities on Base.",
    images: [`${SITE_URL}/og-image.png`],
  },
};

export default function BrokexHomePage() {
  return <TradeTerminal initialSymbol="NVDA" />;
}
