import { NextRequest, NextResponse } from "next/server";

const UPSTREAM_BASE = "https://api.brokex.trade/api/v1";

interface CacheEntry {
  body: string;
  status: number;
  contentType: string;
  fetchedAt: number;
}

const responseCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<CacheEntry>>();
let prewarmed = false;

function getTtl(pathAndQuery: string): { freshMs: number; staleMs: number } {
  const lower = pathAndQuery.toLowerCase();
  // Wallet-specific endpoints: short fresh window, fast SWR
  if (
    lower.includes("trader=") ||
    lower.includes("wallet=") ||
    lower.includes("/trading/positions") ||
    lower.includes("/trading/orders") ||
    lower.includes("/trading/history")
  ) {
    return { freshMs: 3_000, staleMs: 25_000 };
  }
  // Heavy / slow protocol & market-data endpoints: 15s fresh, 180s SWR
  return { freshMs: 15_000, staleMs: 180_000 };
}

async function enrichIfNeeded(key: string, body: string): Promise<string> {
  if (!key.startsWith("/market-data/")) return body;
  try {
    const parsed = JSON.parse(body);
    const poolAddress = parsed?.asset?.pool_address;
    if (parsed?.sources && parsed.sources.dexScreener == null && poolAddress) {
      const dsRes = await fetch(
        `https://api.dexscreener.com/latest/dex/pairs/base/${poolAddress}`,
        { signal: AbortSignal.timeout(2_500), cache: "no-store" }
      );
      if (dsRes.ok) {
        const dsJson = await dsRes.json();
        const pair = dsJson?.pair ?? dsJson?.pairs?.[0];
        if (pair) {
          parsed.sources.dexScreener = {
            pair_address: pair.pairAddress ?? poolAddress,
            dex_id: pair.dexId ?? "aerodrome",
            price_usd: pair.priceUsd != null ? Number(pair.priceUsd) : null,
            liquidity_usd: pair.liquidity?.usd ?? null,
            fdv: pair.fdv ?? null,
            market_cap: pair.marketCap ?? null,
            volume_m5: pair.volume?.m5 ?? null,
            volume_h1: pair.volume?.h1 ?? null,
            volume_h6: pair.volume?.h6 ?? null,
            volume_h24: pair.volume?.h24 ?? null,
            price_change_m5: pair.priceChange?.m5 ?? null,
            price_change_h1: pair.priceChange?.h1 ?? null,
            price_change_h6: pair.priceChange?.h6 ?? null,
            price_change_h24: pair.priceChange?.h24 ?? null,
            buys_m5: pair.txns?.m5?.buys ?? null,
            sells_m5: pair.txns?.m5?.sells ?? null,
            buys_h1: pair.txns?.h1?.buys ?? null,
            sells_h1: pair.txns?.h1?.sells ?? null,
            buys_h6: pair.txns?.h6?.buys ?? null,
            sells_h6: pair.txns?.h6?.sells ?? null,
            buys_h24: pair.txns?.h24?.buys ?? null,
            sells_h24: pair.txns?.h24?.sells ?? null,
          };
          return JSON.stringify(parsed);
        }
      }
    }
  } catch {
    // ignore fallback errors
  }
  return body;
}

async function fetchUpstream(key: string, targetUrl: string): Promise<CacheEntry> {
  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<CacheEntry> => {
    try {
      const res = await fetch(targetUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "Brokex-Frontend/1.0",
        },
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
      let body = await res.text();
      if (res.ok) {
        body = await enrichIfNeeded(key, body);
      }
      const contentType = res.headers.get("content-type") || "application/json";
      const entry: CacheEntry = {
        body,
        status: res.status,
        contentType,
        fetchedAt: Date.now(),
      };
      if (res.ok) {
        responseCache.set(key, entry);
      }
      return entry;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

function triggerPrewarm() {
  if (prewarmed) return;
  prewarmed = true;
  const warmPaths = [
    "/config",
    "/assets",
    "/trading/overview",
    "/vault/liquidity",
    "/vault/overview",
    "/vault/balance-sheet",
    "/vault/assets",
    "/vault/performance",
    "/vault/config",
    "/fifo/overview",
    "/vault/history?range=30d&interval=1h",
    "/market-data/NVDA",
  ];
  for (const p of warmPaths) {
    if (!responseCache.has(p)) {
      fetchUpstream(p, `${UPSTREAM_BASE}${p}`).catch(() => {});
    }
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  triggerPrewarm();

  const { path } = await context.params;
  const subPath = `/${(path ?? []).join("/")}`;
  const search = req.nextUrl.search || "";
  const key = `${subPath}${search}`;
  const targetUrl = `${UPSTREAM_BASE}${key}`;
  const bypass = req.nextUrl.searchParams.get("fresh") === "1";

  const { freshMs, staleMs } = getTtl(key);
  const cached = !bypass ? responseCache.get(key) : undefined;
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;

  // Fresh hit: instant return (<2ms)
  if (cached && age <= freshMs) {
    return new NextResponse(cached.body, {
      status: cached.status,
      headers: {
        "Content-Type": cached.contentType,
        "X-Brokex-Cache": "HIT",
        "Cache-Control": "public, max-age=5, stale-while-revalidate=60",
      },
    });
  }

  // Stale-while-revalidate hit: return immediately & refresh silently in background
  if (cached && age <= staleMs) {
    fetchUpstream(key, targetUrl).catch(() => {});
    return new NextResponse(cached.body, {
      status: cached.status,
      headers: {
        "Content-Type": cached.contentType,
        "X-Brokex-Cache": "STALE",
        "Cache-Control": "public, max-age=3, stale-while-revalidate=60",
      },
    });
  }

  // Cold miss: coalesce in-flight fetch; fall back to expired cache if upstream fails
  try {
    const entry = await fetchUpstream(key, targetUrl);
    return new NextResponse(entry.body, {
      status: entry.status,
      headers: {
        "Content-Type": entry.contentType,
        "X-Brokex-Cache": "MISS",
        "Cache-Control": "public, max-age=5, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    if (cached) {
      return new NextResponse(cached.body, {
        status: cached.status,
        headers: {
          "Content-Type": cached.contentType,
          "X-Brokex-Cache": "FALLBACK",
        },
      });
    }
    return NextResponse.json(
      {
        error: "Upstream API timeout or error",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const subPath = `/${(path ?? []).join("/")}`;
  const search = req.nextUrl.search || "";
  const targetUrl = `${UPSTREAM_BASE}${subPath}${search}`;
  const body = await req.text();

  const res = await fetch(targetUrl, {
    method: "POST",
    headers: {
      "Content-Type": req.headers.get("content-type") || "application/json",
      Accept: "application/json",
    },
    body,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") || "application/json",
    },
  });
}
