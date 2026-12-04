import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const math = require("/tmp/brokex-math-test/brokexMath.js");

const USDC = 1_000_000n;
const PRICE_18 = 1_000_000_000_000_000_000n;
const SHARES_8 = 100_000_000n;

// 1. 1x LONG without debt -> no liquidation price (0n)
{
  const res = math.computeLongOpenPreview({
    marginUsdc: 100n * USDC,
    leverageBps: 10_000n,
    assetDecimals: 8,
    spotPrice18: 200n * PRICE_18,
    longOpenFeeBps: 10n,
    longMaxLtvBps: 6000n,
    longLiqLtvBps: 8000n,
    quotedSharesOut: 99_900_000n / 2n,
  });
  assert.equal(res.borrowedUsdc, 0n, "1x LONG must borrow 0 USDC");
  assert.equal(res.liquidationPrice18, null, "1x LONG with 0 debt must have liquidationPrice18 === null");
  console.log("PASS [1] 1x LONG no debt -> liquidationPrice18 = null");
}

// 2. 2x LONG $100 @ $200, 0.10% fee, 80% Liq LTV -> $125.125125... (ceil)
{
  const res = math.computeLongOpenPreview({
    marginUsdc: 100n * USDC,
    leverageBps: 20_000n,
    assetDecimals: 8,
    spotPrice18: 200n * PRICE_18,
    longOpenFeeBps: 10n,
    longMaxLtvBps: 6000n,
    longLiqLtvBps: 8000n,
    quotedSharesOut: 99_900_000n, // 0.999 shares
  });
  assert.equal(res.borrowedUsdc, 100_000_000n);
  assert.equal(res.grossNotionalUsdc, 200_000_000n);
  assert.equal(res.openFeeUsdc, 200_000n);
  assert.equal(res.usdcToSwap, 199_800_000n);
  assert.equal(res.sharesReceived, 99_900_000n);
  // 100_000_000 * 10^20 * 10000 / (99_900_000 * 8000) rounded up = 125125125125125125126n
  assert.equal(res.liquidationPrice18, 125125125125125125126n, "LONG liquidationPrice18 must round upward (ceil)");
  console.log("PASS [2] 2x LONG $100 @ $200 -> liquidationPrice18 =", res.liquidationPrice18.toString());
}

// 3. Accrued interest & existing position increase
{
  const base = math.computeLongOpenPreview({
    marginUsdc: 100n * USDC,
    leverageBps: 20_000n,
    assetDecimals: 8,
    spotPrice18: 200n * PRICE_18,
    longOpenFeeBps: 10n,
    longMaxLtvBps: 6000n,
    longLiqLtvBps: 8000n,
    quotedSharesOut: 99_900_000n,
  });
  const combined = math.computeLongOpenPreview({
    marginUsdc: 100n * USDC,
    leverageBps: 20_000n,
    assetDecimals: 8,
    spotPrice18: 200n * PRICE_18,
    longOpenFeeBps: 10n,
    longMaxLtvBps: 6000n,
    longLiqLtvBps: 8000n,
    quotedSharesOut: 99_900_000n,
    existingShares: 1n * SHARES_8,
    existingDebtUsdc: 120n * USDC, // includes principal + accrued interest
  });
  assert.equal(combined.combinedShares, 199_900_000n);
  assert.equal(combined.combinedDebtUsdc, 220_000_000n);
  assert.ok(combined.liquidationPrice18 > base.liquidationPrice18, "Higher existing debt/interest increases liq price");
  console.log("PASS [3] Position increase with accrued interest -> liquidationPrice18 =", combined.liquidationPrice18.toString());
}

// 4. SHORT liquidation price: collateral + proceeds - fee - interest, rounded downward (floor)
{
  const shortRes = math.computeShortOpenPreview({
    marginUsdc: 100n * USDC,
    leverageBps: 20_000n,
    assetDecimals: 8,
    spotPrice18: 200n * PRICE_18,
    shortOpenFeeBps: 10n,
    shortLiqMarginBps: 1500n, // 15% maintenance margin => 1.15x
    quotedSharesIn: 100_000_000n, // 1.0 share borrowed & sold for $200
  });
  // TotalCollateral = 100 - 0.20 + 200 = 299.80 USDC = 299_800_000
  // LiqPrice = floor(299_800_000 * 10^20 * 10000 / (100_000_000 * 11500)) = 260695652173913043478n
  assert.equal(shortRes.openFeeUsdc, 200_000n);
  assert.equal(shortRes.combinedCollateralUsdc, 299_800_000n);
  assert.equal(shortRes.liquidationPrice18, 260695652173913043478n, "SHORT liquidationPrice18 must round downward (floor)");

  const withInterest = math.computeShortOpenPreview({
    marginUsdc: 100n * USDC,
    leverageBps: 20_000n,
    assetDecimals: 8,
    spotPrice18: 200n * PRICE_18,
    shortOpenFeeBps: 10n,
    shortLiqMarginBps: 1500n,
    quotedSharesIn: 100_000_000n,
    existingAccruedInterestUsdc: 10n * USDC,
  });
  assert.ok(withInterest.liquidationPrice18 < shortRes.liquidationPrice18, "Accrued interest lowers SHORT liq price");
  console.log("PASS [4] SHORT liquidationPrice18 (floor) =", shortRes.liquidationPrice18.toString());
}

// 5. Vault liquidity constraints: Idle + min(AaveSupplied, AaveHubAvail) - FIFO, floored at 0
{
  const avail1 = math.computeVaultAvailableLiquidity({
    idleUsdc: 500n * USDC,
    aaveSuppliedUsdc: 1000n * USDC,
    aaveHubLiquidityUsdc: 300n * USDC,
    fifoReservedUsdc: 200n * USDC,
  });
  // 500 + min(1000, 300) - 200 = 600
  assert.equal(avail1, 600n * USDC);

  const availZero = math.computeVaultAvailableLiquidity({
    idleUsdc: 100n * USDC,
    aaveSuppliedUsdc: 0n,
    aaveHubLiquidityUsdc: 0n,
    fifoReservedUsdc: 250n * USDC,
  });
  assert.equal(availZero, 0n, "Negative liquidity must floor at 0");

  // 1x LONG max margin is null (no borrowing needed), >1x LONG max margin = avail / (lev - 1)
  assert.equal(math.computeMaxLongMarginFromVault(availZero, 10_000n), null);
  assert.equal(math.computeMaxLongMarginFromVault(availZero, 20_000n), 0n);
  assert.equal(math.computeMaxLongMarginFromVault(600n * USDC, 20_000n), 600n * USDC);
  assert.equal(math.computeMaxLongMarginFromVault(600n * USDC, 15_000n), 1200n * USDC);
  console.log("PASS [5] Vault liquidity & 1x vs >1x LONG margin constraints");
}

// 6. SHORT shares borrowable cap & pending recall shares
{
  const capLimited = math.computeAvailableSharesForShort({
    totalLongShares: 1000n * SHARES_8,
    totalBorrowedShares: 200n * SHARES_8,
    pendingRecallShares: 50n * SHARES_8,
    maxShortBorrowBps: 5000n, // cap=500, capRemaining=300, physicalRemaining=750 -> min=300
  });
  assert.equal(capLimited, 300n * SHARES_8);

  const recallLimited = math.computeAvailableSharesForShort({
    totalLongShares: 1000n * SHARES_8,
    totalBorrowedShares: 200n * SHARES_8,
    pendingRecallShares: 750n * SHARES_8,
    maxShortBorrowBps: 5000n, // capRemaining=300, physicalRemaining=50 -> min=50
  });
  assert.equal(recallLimited, 50n * SHARES_8);
  console.log("PASS [6] SHORT available shares cap & recall =", capLimited.toString(), "/", recallLimited.toString());
}

console.log("ALL 6 BROKEX MATH TEST SUITES PASSED!");
