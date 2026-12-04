export const BPS = 10_000n;
export const WAD = 10n ** 18n;
export const RAY = 10n ** 27n;
export const USDC_DECIMALS = 6;

export function mulDivFloor(a: bigint, b: bigint, c: bigint): bigint {
  if (c === 0n) return 0n;
  return (a * b) / c;
}

export function mulDivCeil(a: bigint, b: bigint, c: bigint): bigint {
  if (c === 0n) return 0n;
  const prod = a * b;
  if (prod === 0n) return 0n;
  return (prod + c - 1n) / c;
}

export function priceScaleFactor(assetDecimals: number): bigint {
  if (assetDecimals >= USDC_DECIMALS) {
    return 10n ** BigInt(18 + assetDecimals - USDC_DECIMALS);
  }
  return 10n ** BigInt(18 - (USDC_DECIMALS - assetDecimals));
}

export function sharesToUsdcFloor(
  shares: bigint,
  price18: bigint,
  assetDecimals: number
): bigint {
  if (shares === 0n || price18 === 0n) return 0n;
  return mulDivFloor(shares, price18, priceScaleFactor(assetDecimals));
}

export function sharesToUsdcCeil(
  shares: bigint,
  price18: bigint,
  assetDecimals: number
): bigint {
  if (shares === 0n || price18 === 0n) return 0n;
  return mulDivCeil(shares, price18, priceScaleFactor(assetDecimals));
}

export function calcExecPrice18(
  usdcAmount: bigint,
  stockAmount: bigint,
  assetDecimals: number
): bigint {
  if (stockAmount === 0n) return 0n;
  return mulDivFloor(usdcAmount, priceScaleFactor(assetDecimals), stockAmount);
}

export interface LongOpenPreviewInput {
  marginUsdc: bigint; // 6 dec
  leverageBps: bigint; // 10000 = 1x, 20000 = 2x
  assetDecimals: number;
  longOpenFeeBps: bigint;
  longMaxLtvBps: bigint;
  longLiqLtvBps: bigint;
  spotPrice18: bigint; // reference Aerodrome spot/risk price (18 dec)
  quotedSharesOut?: bigint | null; // live Aerodrome QuoterV2 exactInput output
  existingShares?: bigint;
  existingDebtUsdc?: bigint;
}

export interface LongOpenPreviewResult {
  borrowedUsdc: bigint;
  grossNotionalUsdc: bigint;
  openFeeUsdc: bigint;
  usdcToSwap: bigint;
  sharesReceived: bigint;
  execPrice18: bigint;
  priceImpactBps: bigint;
  combinedShares: bigint;
  combinedDebtUsdc: bigint;
  openingLtvBps: bigint;
  ltvExceedsMax: boolean;
  marginTooSmallForFee: boolean;
  liquidationPrice18: bigint | null; // null = No liquidation (0 debt)
}

export function computeLongOpenPreview(
  input: LongOpenPreviewInput
): LongOpenPreviewResult {
  const {
    marginUsdc,
    leverageBps,
    assetDecimals,
    longOpenFeeBps,
    longMaxLtvBps,
    longLiqLtvBps,
    spotPrice18,
    quotedSharesOut,
    existingShares = 0n,
    existingDebtUsdc = 0n,
  } = input;

  const borrowedUsdc =
    leverageBps > BPS
      ? mulDivFloor(marginUsdc, leverageBps - BPS, BPS)
      : 0n;
  const grossNotionalUsdc = marginUsdc + borrowedUsdc;
  const openFeeUsdc = mulDivFloor(grossNotionalUsdc, longOpenFeeBps, BPS);
  const marginTooSmallForFee = marginUsdc > 0n && marginUsdc <= openFeeUsdc;
  const usdcToSwap =
    grossNotionalUsdc > openFeeUsdc ? grossNotionalUsdc - openFeeUsdc : 0n;

  const scale = priceScaleFactor(assetDecimals);
  const sharesReceived =
    quotedSharesOut != null && quotedSharesOut > 0n
      ? quotedSharesOut
      : spotPrice18 > 0n && usdcToSwap > 0n
      ? mulDivFloor(usdcToSwap, scale, spotPrice18)
      : 0n;

  const execPrice18 =
    sharesReceived > 0n
      ? calcExecPrice18(usdcToSwap, sharesReceived, assetDecimals)
      : spotPrice18;

  const priceImpactBps =
    spotPrice18 > 0n && execPrice18 > spotPrice18
      ? mulDivFloor(execPrice18 - spotPrice18, BPS, spotPrice18)
      : 0n;

  const combinedShares = existingShares + sharesReceived;
  const combinedDebtUsdc = existingDebtUsdc + borrowedUsdc;

  const combinedValueUsdc = sharesToUsdcFloor(
    combinedShares,
    execPrice18,
    assetDecimals
  );

  const openingLtvBps =
    combinedDebtUsdc === 0n
      ? 0n
      : combinedValueUsdc === 0n
      ? BPS
      : mulDivFloor(combinedDebtUsdc, BPS, combinedValueUsdc);

  const ltvExceedsMax =
    combinedDebtUsdc > 0n &&
    (combinedValueUsdc === 0n || openingLtvBps > longMaxLtvBps);

  const liquidationPrice18 =
    combinedDebtUsdc === 0n || combinedShares === 0n || longLiqLtvBps === 0n
      ? null
      : mulDivCeil(
          combinedDebtUsdc * BPS,
          scale,
          combinedShares * longLiqLtvBps
        );

  return {
    borrowedUsdc,
    grossNotionalUsdc,
    openFeeUsdc,
    usdcToSwap,
    sharesReceived,
    execPrice18,
    priceImpactBps,
    combinedShares,
    combinedDebtUsdc,
    openingLtvBps,
    ltvExceedsMax,
    marginTooSmallForFee,
    liquidationPrice18,
  };
}

export interface ShortOpenPreviewInput {
  marginUsdc: bigint; // 6 dec
  leverageBps: bigint; // 10000 = 1x, 20000 = 2x
  assetDecimals: number;
  shortOpenFeeBps: bigint;
  shortLiqMarginBps: bigint;
  spotPrice18: bigint;
  quotedSharesIn?: bigint | null; // live Aerodrome QuoterV2 exactOutput input
  existingSharesOwed?: bigint;
  existingCollateralUsdc?: bigint;
  existingAccruedInterestUsdc?: bigint;
}

export interface ShortOpenPreviewResult {
  targetNotionalUsdc: bigint;
  openFeeUsdc: bigint;
  sharesBorrowed: bigint;
  execPrice18: bigint;
  priceImpactBps: bigint;
  addedCollateralUsdc: bigint;
  combinedSharesOwed: bigint;
  combinedCollateralUsdc: bigint;
  marginTooSmallForFee: boolean;
  liquidationPrice18: bigint | null; // rounded downward per ShortManager.getShortHealth
}

export function computeShortOpenPreview(
  input: ShortOpenPreviewInput
): ShortOpenPreviewResult {
  const {
    marginUsdc,
    leverageBps,
    assetDecimals,
    shortOpenFeeBps,
    shortLiqMarginBps,
    spotPrice18,
    quotedSharesIn,
    existingSharesOwed = 0n,
    existingCollateralUsdc = 0n,
    existingAccruedInterestUsdc = 0n,
  } = input;

  const targetNotionalUsdc = mulDivFloor(marginUsdc, leverageBps, BPS);
  const openFeeUsdc = mulDivFloor(targetNotionalUsdc, shortOpenFeeBps, BPS);
  const marginTooSmallForFee = marginUsdc > 0n && marginUsdc <= openFeeUsdc;

  const scale = priceScaleFactor(assetDecimals);
  const sharesBorrowed =
    quotedSharesIn != null && quotedSharesIn > 0n
      ? quotedSharesIn
      : spotPrice18 > 0n && targetNotionalUsdc > 0n
      ? mulDivCeil(targetNotionalUsdc, scale, spotPrice18)
      : 0n;

  const execPrice18 =
    sharesBorrowed > 0n
      ? calcExecPrice18(targetNotionalUsdc, sharesBorrowed, assetDecimals)
      : spotPrice18;

  const priceImpactBps =
    spotPrice18 > 0n && execPrice18 < spotPrice18
      ? mulDivFloor(spotPrice18 - execPrice18, BPS, spotPrice18)
      : 0n;

  const netMarginUsdc = marginUsdc > openFeeUsdc ? marginUsdc - openFeeUsdc : 0n;
  const addedCollateralUsdc = netMarginUsdc + targetNotionalUsdc;

  const combinedSharesOwed = existingSharesOwed + sharesBorrowed;
  const combinedCollateralUsdc = existingCollateralUsdc + addedCollateralUsdc;

  const netCollat =
    combinedCollateralUsdc > existingAccruedInterestUsdc
      ? combinedCollateralUsdc - existingAccruedInterestUsdc
      : 0n;

  const liquidationPrice18 =
    combinedSharesOwed === 0n
      ? null
      : mulDivFloor(
          netCollat * BPS,
          scale,
          combinedSharesOwed * (BPS + shortLiqMarginBps)
        );

  return {
    targetNotionalUsdc,
    openFeeUsdc,
    sharesBorrowed,
    execPrice18,
    priceImpactBps,
    addedCollateralUsdc,
    combinedSharesOwed,
    combinedCollateralUsdc,
    marginTooSmallForFee,
    liquidationPrice18,
  };
}

export function computeVaultAvailableLiquidity(params: {
  idleUsdc: bigint;
  aaveSuppliedUsdc: bigint;
  aaveHubLiquidityUsdc: bigint;
  fifoReservedUsdc: bigint;
}): bigint {
  const withdrawableAave =
    params.aaveSuppliedUsdc < params.aaveHubLiquidityUsdc
      ? params.aaveSuppliedUsdc
      : params.aaveHubLiquidityUsdc;
  const liquid = params.idleUsdc + withdrawableAave;
  return liquid > params.fifoReservedUsdc
    ? liquid - params.fifoReservedUsdc
    : 0n;
}

export function computeMaxLongMarginFromVault(
  availableLiquidityUsdc: bigint,
  leverageBps: bigint
): bigint | null {
  if (leverageBps <= BPS) return null; // 1x requires 0 borrowing
  return mulDivFloor(availableLiquidityUsdc, BPS, leverageBps - BPS);
}

export function computeMaxLongNotionalFromVault(
  maxMarginUsdc: bigint,
  leverageBps: bigint
): bigint {
  return mulDivFloor(maxMarginUsdc, leverageBps, BPS);
}

export function computeAvailableSharesForShort(params: {
  totalLongShares: bigint;
  totalBorrowedShares: bigint;
  pendingRecallShares: bigint;
  maxShortBorrowBps: bigint;
}): bigint {
  const {
    totalLongShares,
    totalBorrowedShares,
    pendingRecallShares,
    maxShortBorrowBps,
  } = params;
  if (totalLongShares === 0n) return 0n;

  const capLimit = mulDivFloor(totalLongShares, maxShortBorrowBps, BPS);
  const capRemaining =
    capLimit > totalBorrowedShares ? capLimit - totalBorrowedShares : 0n;

  const reservedAndBorrowed = totalBorrowedShares + pendingRecallShares;
  const physicalRemaining =
    totalLongShares > reservedAndBorrowed
      ? totalLongShares - reservedAndBorrowed
      : 0n;

  return capRemaining < physicalRemaining ? capRemaining : physicalRemaining;
}
