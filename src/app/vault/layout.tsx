import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://brokex.trade";

export const metadata: Metadata = {
  title: {
    absolute: "Brokex Vault — Onchain Liquidity",
  },
  description:
    "ERC-4626 USDC liquidity vault powering physical spot margin trading on Brokex. Deposit USDC, monitor utilization & FIFO withdrawal queue.",
  alternates: {
    canonical: `${SITE_URL}/vault`,
  },
  openGraph: {
    title: "Brokex Vault — Onchain Liquidity",
    description:
      "ERC-4626 USDC liquidity vault powering physical spot margin trading on Brokex.",
    url: `${SITE_URL}/vault`,
    siteName: "Brokex",
    type: "website",
  },
};

export default function VaultLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
