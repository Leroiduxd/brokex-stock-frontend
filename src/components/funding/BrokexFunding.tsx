"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  assetPositionId, isExternalSource, useSpiceSupply,
  type Asset, type BuildActionCallsContext, type Call, type SupplySubmissionReview,
} from "@spicenet-io/spiceflow-ui";
import { erc20Abi, formatUnits, isAddressEqual, keccak256, stringToHex, parseUnits, type Address } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { BASE_USDC_ADDRESS } from "../../config/assets";
import { fundedCalls } from "../../lib/brokexFunding";
import { useBrokexFundingSession } from "../BrokexFundingProvider";
import { FundingAssetPicker } from "./FundingAssetPicker";

const destination = { chainId: 8453, address: BASE_USDC_ADDRESS, decimals: 6, symbol: "USDC" };

function isBaseUsdc(asset: Asset) {
  return asset.chainId === destination.chainId && isAddressEqual(asset.address, destination.address);
}

interface FundingOptions {
  actionKey: string;
  // Existing longs can only be modified by their original caller.
  positionOwner?: Address;
  quoteScope?: string;
  enabled?: boolean;
  amount: string;
  onAssetChange?: () => void;
  spender: Address;
  buildCalls: (amount: bigint) => Promise<Call[]>;
  onConfirmed: (hash: string) => Promise<void>;
}

function outsideInputBudget({ selectedAsset, feeQuote }: SupplySubmissionReview) {
  if (!selectedAsset || !feeQuote) return false;
  if (feeQuote.externalGasReserve?.fundingSource) return true;
  if (feeQuote.sourceSpendCap === undefined) return false;
  try {
    // Fractional input below one source unit cannot authorize rounding up.
    const decimals = selectedAsset.asset.decimals;
    const [whole, fraction = ""] = selectedAsset.amount.split(".");
    const inputCap = parseUnits(whole + "." + fraction.slice(0, decimals), decimals);
    return feeQuote.sourceSpendCap > inputCap;
  } catch {
    return true;
  }
}

function useConfiguredFunding({
  actionKey, positionOwner, quoteScope = actionKey, enabled = true, amount, onAssetChange, spender, buildCalls, onConfirmed,
}: FundingOptions) {
  const { address } = useAccount();
  const client = usePublicClient({ chainId: destination.chainId });
  const session = useBrokexFundingSession();
  const [source, setSource] = useState<Asset | null>(null);
  const preferred = useRef<{ owner: Address; position: string } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState(false);

  const owned = source?.owner && address && isAddressEqual(source.owner, address) ? source : null;
  const selectedAsset = useMemo(() => owned ? { asset: owned, amount } : null, [owned, amount]);

  // A matching Base USDC balance can execute natively. Routed deposits and
  // new longs put both approval and protocol calls into the signed Base batch.
  const external = positionOwner
    ? !!address && isAddressEqual(positionOwner, address)
    : !!owned && isBaseUsdc(owned);
  const executor = external ? address : session.embeddedAddress;
  const scope = [quoteScope, address, positionOwner, executor].join(":");
  const [preparedScope, setPreparedScope] = useState(scope);
  const sameScope = scope === preparedScope;
  const buildActionCalls = useCallback(async (net: bigint, context: BuildActionCallsContext) => {
    if (!client || !executor || !context.executorAddress || !isAddressEqual(context.executorAddress, executor) ||
        (positionOwner && !isAddressEqual(positionOwner, executor))) {
      throw new Error("Reconnect the wallet that will own this position.");
    }
    const [allowance, calls] = await Promise.all([
      client.readContract({ address: destination.address, abi: erc20Abi, functionName: "allowance", args: [executor, spender] }),
      buildCalls(net),
    ]);
    return fundedCalls({ net, allowance, spender, calls });
  }, [client, executor, positionOwner, spender, buildCalls]);

  const active = session.configured && enabled && !!address;
  // The transaction API accepts at most 128 characters, including for stock-specific actions.
  const recoveryKey = keccak256(stringToHex(
    `brokex:8453:${spender.toLowerCase()}:${actionKey.toLowerCase()}:${address?.toLowerCase() ?? ""}`
  ));
  const sdk = useSpiceSupply({
    enabled: active && sameScope,
    destinationToken: destination,
    includeExternalWalletAssets: true,
    includeCrossChainEmbeddedAssets: false,
    selectedAsset: sameScope ? selectedAsset : null,
    amountDirection: "input-inclusive",
    recipient: executor,
    actionExecution: external ? { wallet: "external", recoveryKey } : undefined,
    buildActionCalls,
    beforeSubmit(review) {
      if (outsideInputBudget(review)) throw new Error("The quote exceeds the selected funding amount.");
    },
    onSuccess: onConfirmed,
  });

  // Leverage and protocol slippage are host inputs outside the SDK's quote key.
  // Close the old quote scope before requesting calls for the new terms.
  useEffect(() => {
    if (!sameScope) {
      sdk.retrySupply();
      setPreparedScope(scope);
    }
  }, [sameScope, scope, sdk.retrySupply]);

  const assets = useMemo(() => sdk.assets.selectable.filter(asset =>
    address && asset.owner && isAddressEqual(asset.owner, address) &&
    isExternalSource(asset) && !asset.balanceError && !asset.balanceStatus && asset.balance > 0n
  ), [sdk.assets.selectable, address]);
  const selectedId = owned ? assetPositionId(owned) : "";
  const current = assets.find(asset => assetPositionId(asset) === selectedId);
  // The SDK keeps a failed position on the selection but omits it from selectable assets.
  const balanceError = sdk.selectedAsset?.asset.balanceError;
  const staleSelection = !current && balanceError ? owned : null;

  useEffect(() => {
    if (!active || !address || !sameScope || authenticating) return;
    if (current) {
      if (owned !== current) setSource(current);
    } else if (!staleSelection && !sdk.assets.loading && !sdk.assets.refreshing) {
      // Direct USDC preserves the existing default. Choosing a routed asset is
      // the user gesture that starts Privy authentication when it is required.
      const preference = preferred.current;
      const next = preference && isAddressEqual(preference.owner, address)
        ? assets.find(asset => assetPositionId(asset) === preference.position)
        : assets.find(isBaseUsdc) ?? (session.authenticated ? assets[0] : undefined);
      if (next) preferred.current = { owner: address, position: assetPositionId(next) };
      setSource(next ?? null);
    }
  }, [active, address, sameScope, current, owned, staleSelection, assets, sdk.assets.loading,
    sdk.assets.refreshing, session.authenticated, authenticating]);

  const viewIdentity = `${recoveryKey}:${selectedId}:${positionOwner}:${quoteScope}:${amount}`;
  const identity = useRef(viewIdentity);
  identity.current = viewIdentity;

  const choose = async (id: string) => {
    const asset = assets.find(row => assetPositionId(row) === id);
    if (!asset || !address) return;
    setAuthError(null);
    if (!isBaseUsdc(asset) && !session.authenticated) {
      const before = identity.current;
      setAuthenticating(true);
      try {
        await session.authenticate();
        if (before !== identity.current) return;
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "Wallet authentication failed.");
        return;
      } finally {
        setAuthenticating(false);
      }
    }
    preferred.current = { owner: address, position: id };
    if (id !== selectedId) onAssetChange?.();
    setSource(asset);
  };

  const status = sdk.status;
  const refreshOnly = !!status.finalizationError;
  const needsRequote = status.step === "error" && !status.canRetry && !status.actionId && !status.pending;
  const canRetry = active && sameScope && (refreshOnly || (status.canRetry && sdk.canExecute));
  const busy = authenticating || status.isExecuting || status.finalizing || (status.pending && !canRetry);
  const valid = !!current && !!executor && (isBaseUsdc(current) || session.authenticated);
  const overBudget = outsideInputBudget({ feeQuote: sdk.feeQuote, selectedAsset, operationKey: sdk.operationKey });
  const canExecute = canRetry || (active && sameScope && valid && !busy && !overBudget && (needsRequote || sdk.canExecute));
  const submit = async () => {
    if (!canExecute) return;
    if (refreshOnly) sdk.retryFinalization();
    else if (needsRequote && !canRetry) sdk.retrySupply();
    else await sdk.submitSupply();
  };

  const selector = (
    <FundingAssetPicker assets={assets} selected={current ?? staleSelection}
      disabled={busy || canRetry} onChoose={choose} />
  );

  return {
    statusMessage: status.statusMsg,
    confirmedHash: status.step === "success" && !status.finalizing && !status.finalizationError ? status.txHash : null,
    configured: session.configured, embeddedExecution: !external, selector, canExecute, canRetry, submit, busy,
    asset: current ?? null, symbol: current?.symbol ?? "USDC",
    netAmount: sameScope && valid && !overBudget && sdk.fees.ready ? sdk.fees.destinationAmount ?? null : null,
    maxAmount: current ? formatUnits(current.balance, current.decimals) : "",
    max: async () => {
      if (!current) return null;
      const before = identity.current;
      try {
        const result = await sdk.resolveMaxAmount(current);
        return before === identity.current ? result : null;
      } catch (error) {
        if (before === identity.current) setAuthError(error instanceof Error ? error.message : "Unable to calculate Max.");
        return null;
      }
    },
    error: authError || status.error || status.recoveryError || sdk.fees.error || sdk.quote.quoteError ||
      (overBudget ? "The quote exceeds the selected funding amount." : null) || balanceError || null,
  };
}


// Next inlines this public setting at build time. Native-only builds never mount
// SDK wallet hooks or initiate discovery in the absence of a Privy provider.
function useNativeFunding(_options: FundingOptions): ReturnType<typeof useConfiguredFunding> {
  return {
    configured: false, embeddedExecution: false, selector: <></>, canExecute: false, canRetry: false, busy: false,
    submit: async () => {}, asset: null, symbol: "USDC", netAmount: null, maxAmount: "",
    max: async () => null, error: null, statusMessage: "", confirmedHash: null,
  };
}

export const useBrokexFunding = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim()
  ? useConfiguredFunding : useNativeFunding;
