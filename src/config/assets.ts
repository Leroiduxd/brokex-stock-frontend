export type SupportedTicker =
  | "NVDA"
  | "AAPL"
  | "MSFT"
  | "GOOGL"
  | "AMZN"
  | "META"
  | "TSLA"
  | "SPCX";

export interface TokenizedAssetConfig {
  ticker: SupportedTicker;
  companyName: string;
  exchange: string;
  tokenSymbol: string;
  tokenAddress: `0x${string}` | null;
  poolAddress: `0x${string}` | null;
  dexName: string;
  chainlinkFeedAddress: `0x${string}` | null;
  logoUrl: string;
  logoBgWhite?: boolean;
  isPublicEquity: boolean;
}

export const BASE_USDC_ADDRESS =
  "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;

export const BASE_RPC_URLS = [
  "https://base-rpc.publicnode.com",
  "https://1rpc.io/base",
  "https://base.drpc.org",
] as const;

export const STOCK_REGISTRY: Record<SupportedTicker, TokenizedAssetConfig> = {
  NVDA: {
    ticker: "NVDA",
    companyName: "NVIDIA Corporation",
    exchange: "NASDAQ",
    tokenSymbol: "NVDAc",
    tokenAddress: "0xb20000000000000000000078ee7ce2fE4908108C",
    poolAddress: "0x853F5f1B92b16714Fe6CDA67CAad0856B83C7ab9",
    dexName: "Aerodrome",
    chainlinkFeedAddress: "0x48D9731AF6cc55b879FE76a4Bd1A6c2C0bDaf944",
    logoUrl: "/logos/nvda.jpeg",
    isPublicEquity: true,
  },
  AAPL: {
    ticker: "AAPL",
    companyName: "Apple Inc.",
    exchange: "NASDAQ",
    tokenSymbol: "AAPLc",
    tokenAddress: "0xb200000000000000000000C2e324d24d7eEcd1fb",
    poolAddress: "0xA3b1E3f9747065e2073722Ff4c9027d3eA4994F0",
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/aapl.svg",
    logoBgWhite: true,
    isPublicEquity: true,
  },
  MSFT: {
    ticker: "MSFT",
    companyName: "Microsoft Corporation",
    exchange: "NASDAQ",
    tokenSymbol: "MSFTc",
    tokenAddress: "0xB200000000000000000000Ab99cFa739E253872B",
    poolAddress: "0x7103eB3c9590d1281f7dc03b2A9EE27C39dF5D54",
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/msft.jpeg",
    isPublicEquity: true,
  },
  GOOGL: {
    ticker: "GOOGL",
    companyName: "Alphabet Inc.",
    exchange: "NASDAQ",
    tokenSymbol: "GOOGLc",
    tokenAddress: null,
    poolAddress: null,
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/googl.jpeg",
    isPublicEquity: true,
  },
  AMZN: {
    ticker: "AMZN",
    companyName: "Amazon.com, Inc.",
    exchange: "NASDAQ",
    tokenSymbol: "AMZNc",
    tokenAddress: null,
    poolAddress: null,
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/amzn.svg",
    logoBgWhite: true,
    isPublicEquity: true,
  },
  META: {
    ticker: "META",
    companyName: "Meta Platforms, Inc.",
    exchange: "NASDAQ",
    tokenSymbol: "METAc",
    tokenAddress: null,
    poolAddress: null,
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/meta.png",
    isPublicEquity: true,
  },
  TSLA: {
    ticker: "TSLA",
    companyName: "Tesla, Inc.",
    exchange: "NASDAQ",
    tokenSymbol: "TSLAc",
    tokenAddress: null,
    poolAddress: null,
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/tsla.png",
    isPublicEquity: true,
  },
  SPCX: {
    ticker: "SPCX",
    companyName: "Space Exploration Technologies Corp. (SpaceX)",
    exchange: "Private",
    tokenSymbol: "SPCXc",
    tokenAddress: null,
    poolAddress: null,
    dexName: "Aerodrome",
    chainlinkFeedAddress: null,
    logoUrl: "/logos/spacex.svg",
    logoBgWhite: true,
    isPublicEquity: false,
  },
};

export const SUPPORTED_ASSETS = Object.values(STOCK_REGISTRY);

export function tickerFromSymbol(sym: string): SupportedTicker | null {
  const clean = sym.toUpperCase().replace(/C$/, "");
  if (clean in STOCK_REGISTRY) return clean as SupportedTicker;
  return null;
}
