import { Attribution } from "ox/erc8021";

/**
 * Official Base Builder Code (ERC-8021), configured via environment variable.
 * Falls back to Brokex's official Builder Code so production builds never miss attribution.
 */
export const BASE_BUILDER_CODE = (
  process.env.NEXT_PUBLIC_BASE_BUILDER_CODE || "bc_68qzrjkq"
).trim();

/**
 * Precomputed ERC-8021 calldata suffix (`Attribution.toDataSuffix`).
 * Undefined only if explicitly disabled with an empty env override.
 */
export const BASE_BUILDER_DATA_SUFFIX: `0x${string}` | undefined =
  BASE_BUILDER_CODE.length > 0
    ? Attribution.toDataSuffix({ codes: [BASE_BUILDER_CODE] })
    : undefined;

/**
 * Attaches the ERC-8021 `dataSuffix` to any Viem / Wagmi contract write or simulation payload.
 * Preserves any caller-provided fields and safely no-ops if no Builder Code is configured.
 */
export function withBuilderAttribution<T extends Record<string, unknown>>(
  request: T
): T & { dataSuffix?: `0x${string}` } {
  if (!BASE_BUILDER_DATA_SUFFIX) return request;
  if ("dataSuffix" in request && request.dataSuffix != null) {
    return request as T & { dataSuffix?: `0x${string}` };
  }
  return {
    ...request,
    dataSuffix: BASE_BUILDER_DATA_SUFFIX,
  };
}
