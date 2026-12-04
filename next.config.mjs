/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    const tickers = [
      "nvda",
      "aapl",
      "msft",
      "googl",
      "amzn",
      "meta",
      "tsla",
      "spcx",
    ];
    return tickers.map((sym) => ({
      source: `/${sym}`,
      destination: `/trade/${sym}`,
      permanent: true,
    }));
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: "https://api.brokex.trade/api/v1/:path*",
      },
    ];
  },
  webpack: (config) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    config.resolve.alias = {
      ...config.resolve.alias,
      "mppx/client": false,
      accounts: false,
      "@base-org/account": false,
      "@coinbase/wallet-sdk": false,
      "@metamask/connect-evm": false,
      "@safe-global/safe-apps-sdk": false,
      "@safe-global/safe-apps-provider": false,
      "@walletconnect/ethereum-provider": false,
    };
    return config;
  },
};

export default nextConfig;
