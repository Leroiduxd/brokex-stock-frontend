import type { Metadata } from "next";
import Script from "next/script";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "../components/Providers";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://brokex.trade";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Brokex — Tokenized Equities Trading Terminal",
    template: "%s | Brokex",
  },
  description:
    "Physical spot margin trading protocol for tokenized equities on Base. Real Aerodrome DEX liquidity, on-chain liquidation health, and Chainlink price validation.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "Brokex",
    title: "Brokex — Tokenized Equities Trading Terminal",
    description:
      "Physical spot margin trading protocol for tokenized equities on Base.",
    url: SITE_URL,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Brokex — Trade Real Stocks with Up to 2.0x Spot Leverage on Base",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Brokex — Tokenized Equities Trading Terminal",
    description:
      "Physical spot margin trading protocol for tokenized equities on Base.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Brokex",
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
      },
      {
        "@type": "WebSite",
        name: "Brokex",
        url: SITE_URL,
      },
    ],
  };

  return (
    <html
      lang="en"
      data-color-scheme="dark"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#15171b] text-[#e8e8e6] antialiased selection:bg-white/15 selection:text-[#f1f3f5]">
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-N7DW8ZV1VZ"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-N7DW8ZV1VZ');
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
