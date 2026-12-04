import { BASE_USDC_ADDRESS } from "./assets";

export const AERODROME_QUOTER_V2_ADDRESS =
  "0x254cF9E1E6e233aa1AC962CB9B05b2cfeAaE15b0" as const;

export const AERODROME_QUOTER_V2_ABI = [
  {
    name: "quoteExactInputSingle",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "amountIn", type: "uint256" },
          { name: "tickSpacing", type: "int24" },
          { name: "sqrtPriceLimitX96", type: "uint160" },
        ],
      },
    ],
    outputs: [
      { name: "amountOut", type: "uint256" },
      { name: "sqrtPriceX96After", type: "uint160" },
      { name: "initializedTicksCrossed", type: "uint32" },
      { name: "gasEstimate", type: "uint256" },
    ],
  },
  {
    name: "quoteExactOutputSingle",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "tokenIn", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "tickSpacing", type: "int24" },
          { name: "sqrtPriceLimitX96", type: "uint160" },
        ],
      },
    ],
    outputs: [
      { name: "amountIn", type: "uint256" },
      { name: "sqrtPriceX96After", type: "uint160" },
      { name: "initializedTicksCrossed", type: "uint32" },
      { name: "gasEstimate", type: "uint256" },
    ],
  },
] as const;

export const BROKEX_CHAIN_ID = 8453 as const;

export const BROKEX_CONTRACTS = {
  usdc: BASE_USDC_ADDRESS,
  vault: (process.env.NEXT_PUBLIC_BROKEX_VAULT_ADDRESS ||
    "0x7a463b9fB2488c485ee494b43fFDf20448F89148") as `0x${string}`,
  lpToken: (process.env.NEXT_PUBLIC_BROKEX_VAULT_ADDRESS ||
    "0x7a463b9fB2488c485ee494b43fFDf20448F89148") as `0x${string}`,
  registry: (process.env.NEXT_PUBLIC_BROKEX_REGISTRY_ADDRESS ||
    "0x9fF053AD0A45AD2E237bc7E203eaa272D231F298") as `0x${string}`,
  router: (process.env.NEXT_PUBLIC_BROKEX_ROUTER_ADDRESS ||
    "0xCC3841B1F06105614F8FCB21911f311348Fb1d26") as `0x${string}`,
  longManager: (process.env.NEXT_PUBLIC_BROKEX_LONG_MANAGER_ADDRESS ||
    "0x9fa2C73dD528Fd8A448ea8aE282b304cf8f7D24e") as `0x${string}`,
  shortManager: (process.env.NEXT_PUBLIC_BROKEX_SHORT_MANAGER_ADDRESS ||
    "0x9Dbc429A4E0B5C45F6b1Df10fD6eD496028148b2") as `0x${string}`,
  treasury: (process.env.NEXT_PUBLIC_BROKEX_TREASURY_ADDRESS ||
    "0x22249D0e6c013aa6d7E183b56e9f31835c763Ce6") as `0x${string}`,
} as const;

export const ORDER_TYPE = {
  LIMIT_OPEN_LONG: 0,
  LIMIT_OPEN_SHORT: 1,
  LIMIT_CLOSE_LONG: 2,
  LIMIT_CLOSE_SHORT: 3,
  STOP_LOSS_LONG: 4,
  TAKE_PROFIT_LONG: 5,
  STOP_LOSS_SHORT: 6,
  TAKE_PROFIT_SHORT: 7,
} as const;

export type OrderTypeCode = (typeof ORDER_TYPE)[keyof typeof ORDER_TYPE];

export const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint8" }],
  },
  {
    name: "totalSupply",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

export const BROKEX_ROUTER_ABI = [
  {
    name: "openLong",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "marginUsdc", type: "uint128" },
      { name: "leverageBps", type: "uint16" },
      { name: "minSharesOut", type: "uint128" },
      { name: "deadline", type: "uint48" },
    ],
    outputs: [{ name: "sharesReceived", type: "uint128" }],
  },
  {
    name: "closeLong",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "sharesToClose", type: "uint128" },
      { name: "minUsdcOut", type: "uint128" },
      { name: "deadline", type: "uint48" },
    ],
    outputs: [{ name: "usdcProceeds", type: "uint256" }],
  },
  {
    name: "requestLongClose",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "sharesToClose", type: "uint128" },
      { name: "minUsdcOut", type: "uint128" },
      { name: "deadline", type: "uint48" },
    ],
    outputs: [],
  },
  {
    name: "addLongMargin",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amountUsdc", type: "uint128" },
    ],
    outputs: [{ name: "debtRepaid", type: "uint256" }],
  },
  {
    name: "openShort",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "marginUsdc", type: "uint128" },
      { name: "leverageBps", type: "uint16" },
      { name: "maxSharesIn", type: "uint128" },
      { name: "deadline", type: "uint48" },
    ],
    outputs: [{ name: "sharesBorrowed", type: "uint128" }],
  },
  {
    name: "closeShort",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "sharesToClose", type: "uint128" },
      { name: "maxUsdcIn", type: "uint128" },
      { name: "deadline", type: "uint48" },
    ],
    outputs: [{ name: "usdcCost", type: "uint256" }],
  },
  {
    name: "addShortMargin",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amountUsdc", type: "uint128" },
    ],
    outputs: [],
  },
  {
    name: "createLimitOpenOrder",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "isLong", type: "bool" },
      { name: "marginUsdc", type: "uint128" },
      { name: "leverageBps", type: "uint16" },
      { name: "limitPrice18", type: "uint128" },
      { name: "expiry", type: "uint48" },
    ],
    outputs: [{ name: "orderId", type: "uint256" }],
  },
  {
    name: "createCloseOrder",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "orderType", type: "uint8" },
      { name: "shares", type: "uint128" },
      { name: "triggerPrice18", type: "uint128" },
      { name: "maxSlippageBps", type: "uint16" },
      { name: "expiry", type: "uint48" },
    ],
    outputs: [{ name: "orderId", type: "uint256" }],
  },
  {
    name: "cancelOrder",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "orderId", type: "uint256" }],
    outputs: [],
  },
  {
    name: "orders",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "orderId", type: "uint256" }],
    outputs: [
      { name: "trader", type: "address" },
      { name: "asset", type: "address" },
      { name: "orderType", type: "uint8" },
      { name: "leverageBps", type: "uint16" },
      { name: "maxSlippageBps", type: "uint16" },
      { name: "expiry", type: "uint48" },
      { name: "positionEpoch", type: "uint64" },
      { name: "amount", type: "uint128" },
      { name: "triggerPrice18", type: "uint128" },
      { name: "active", type: "bool" },
    ],
  },
] as const;

export const BROKEX_VAULT_ABI = [
  {
    name: "totalAssets",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "totalSupply",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "totalQueuedShares",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "queueHead",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "queueTail",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "totalUnclaimedUsdc",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "claimableUsdc",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "queuedWithdrawalAssets",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "availableLiquidityForNewLongs",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "maxWithdraw",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "maxRedeem",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "previewDeposit",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "assets", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "previewRedeem",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "shares", type: "uint256" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "deposit",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "assets", type: "uint256" },
      { name: "receiver", type: "address" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
  },
  {
    name: "mint",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "shares", type: "uint256" },
      { name: "receiver", type: "address" },
    ],
    outputs: [{ name: "assets", type: "uint256" }],
  },
  {
    name: "withdraw",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "assets", type: "uint256" },
      { name: "receiver", type: "address" },
      { name: "owner", type: "address" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
  },
  {
    name: "redeem",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "shares", type: "uint256" },
      { name: "receiver", type: "address" },
      { name: "owner", type: "address" },
    ],
    outputs: [{ name: "assets", type: "uint256" }],
  },
  {
    name: "requestRedeem",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "shares", type: "uint256" }],
    outputs: [{ name: "requestId", type: "uint256" }],
  },
  {
    name: "claimWithdrawal",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export const LONG_MANAGER_ABI = [
  {
    name: "totalLongDebtUsdc",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "availableSharesForShort",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "asset", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "totalLongShares",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "asset", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "totalBorrowedShares",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "asset", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "pendingRecallShares",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "asset", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "currentLongAprBps",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "getPosition",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "trader", type: "address" },
      { name: "asset", type: "address" },
    ],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "shares", type: "uint128" },
          { name: "debtShares", type: "uint128" },
          { name: "reservedCloseShares", type: "uint128" },
          { name: "positionEpoch", type: "uint64" },
        ],
      },
    ],
  },
  {
    name: "getLongHealth",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "trader", type: "address" },
      { name: "asset", type: "address" },
    ],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "price18", type: "uint256" },
          { name: "positionValueUsdc", type: "uint256" },
          { name: "totalDebtUsdc", type: "uint256" },
          { name: "ltvBps", type: "uint256" },
          { name: "maintenanceMarginBps", type: "uint256" },
          { name: "healthFactorWad", type: "uint256" },
          { name: "liquidationPrice18", type: "uint256" },
          { name: "liquidatable", type: "bool" },
        ],
      },
    ],
  },
] as const;

export const SHORT_MANAGER_ABI = [
  {
    name: "getPosition",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "trader", type: "address" },
      { name: "asset", type: "address" },
    ],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "sharesOwed", type: "uint128" },
          { name: "collateralUsdc", type: "uint128" },
          { name: "debtNotionalUsdc", type: "uint128" },
          { name: "accruedInterestUsdc", type: "uint128" },
          { name: "reservedCloseShares", type: "uint128" },
          { name: "positionEpoch", type: "uint64" },
          { name: "lastAccrualTime", type: "uint48" },
          { name: "aprBps", type: "uint16" },
        ],
      },
    ],
  },
  {
    name: "getShortHealth",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "trader", type: "address" },
      { name: "asset", type: "address" },
    ],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "price18", type: "uint256" },
          { name: "buybackValueUsdc", type: "uint256" },
          { name: "collateralUsdc", type: "uint256" },
          { name: "accruedInterestUsdc", type: "uint256" },
          { name: "remainingEquityUsdc", type: "uint256" },
          { name: "marginRatioBps", type: "uint256" },
          { name: "healthFactorWad", type: "uint256" },
          { name: "liquidationPrice18", type: "uint256" },
          { name: "liquidatable", type: "bool" },
        ],
      },
    ],
  },
] as const;
