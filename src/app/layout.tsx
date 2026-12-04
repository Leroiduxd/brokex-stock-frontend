import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "../components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Brokex — Tokenized Equities Trading Terminal",
  description:
    "Brokex decentralized trading terminal for tokenized stocks on Base. Live Aerodrome liquidity, GeckoTerminal OHLCV, Chainlink Oracles & Yahoo Finance fundamentals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-color-scheme="dark"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#15171b] text-[#e8e8e6] antialiased selection:bg-[#20b8cd]/30">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
