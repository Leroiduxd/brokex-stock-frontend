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
};

export default function BrokexHomePage() {
  return <TradeTerminal initialSymbol="NVDA" />;
}
