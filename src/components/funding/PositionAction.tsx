"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SpiceWithdraw, useSpiceSupply, type BuildActionCallsContext } from "@spicenet-io/spiceflow-ui";
import { encodeFunctionData, formatUnits, isAddressEqual, type Address, type Hex } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { BROKEX_CONTRACTS, BROKEX_ROUTER_ABI } from "../../config/brokexContracts";
import { fundedCalls } from "../../lib/brokexFunding";
import { useBrokexFundingSession } from "../BrokexFundingProvider";

const usdc = { chainId: 8453, address: BROKEX_CONTRACTS.usdc, decimals: 6, symbol: "USDC" };

type Props = {
  owner: Address;
  label: string;
  onConfirmed: (hash: string) => Promise<void>;
} & ({ close: true; asset: Address; shares: bigint } | { close?: false; data?: Hex });

// A long is keyed by msg.sender. Keep its management calls on the same
// signer even when the connected wallet also has a position in this market.
export function PositionAction(props: Props) {
  const { owner, label, onConfirmed } = props;
  const client = usePublicClient({ chainId: usdc.chainId });
  const { embeddedAddress } = useBrokexFundingSession();
  const asset = props.close ? props.asset : undefined;
  const shares = props.close ? props.shares : 0n;
  const close = useMemo(() => asset && shares > 0n ? {
    address: BROKEX_CONTRACTS.router, abi: BROKEX_ROUTER_ABI, functionName: "closeLong",
    args: [asset, shares, 0n, Math.floor(Date.now() / 1000) + 600],
  } as const : undefined, [asset, shares]);
  const data = props.close ? close && encodeFunctionData(close) : props.data;
  const proceeds = useMemo(() => close && client ? {
    token: usdc.address,
    resolve: async () => (await client.simulateContract({ ...close, account: owner })).result,
  } : undefined, [client, close, owner]);
  const buildActionCalls = useCallback((_amount: bigint, context: BuildActionCallsContext) => {
    if (!data || !context.executorAddress || !isAddressEqual(context.executorAddress, owner)) {
      throw new Error("Reconnect the wallet that owns this position.");
    }
    return fundedCalls({ net: 0n, allowance: 0n, spender: BROKEX_CONTRACTS.router,
      calls: [{ to: BROKEX_CONTRACTS.router, data, value: 0n }] });
  }, [data, owner]);
  // Fee-only quotes cache the original calls, but the SDK quote key omits
  // Brokex shares and order terms. Start a fresh quote when the call changes.
  const [preparedData, setPreparedData] = useState(data);
  const sdk = useSpiceSupply({
    enabled: !!data && owner === embeddedAddress && preparedData === data,
    feeOnlyAction: true, actionProceeds: proceeds,
    destinationToken: usdc, selectedAsset: null, buildActionCalls, onSuccess: onConfirmed,
  });
  const { status, fees } = sdk;
  const busy = status.isExecuting || status.pending || status.finalizing;
  const refresh = !!status.finalizationError;
  useEffect(() => {
    if (preparedData === data || busy || refresh) return;
    sdk.retrySupply();
    setPreparedData(data);
  }, [preparedData, data, busy, refresh, sdk.retrySupply]);
  const error = status.error || status.finalizationError || fees.error || sdk.quote.quoteError;
  return <span className="text-[11px] text-[#dbdee3]/75">
    {fees.preview?.totalFee != null && <>Fee {formatUnits(fees.preview.totalFee, 6)} USDC </>}
    <button type="button" className="px-3 py-1.5 rounded-lg bg-[#27292d] text-[#f1f3f5] disabled:opacity-40"
      disabled={!refresh && (!data || busy || !sdk.canExecute)}
      onClick={() => refresh ? sdk.retryFinalization() : void sdk.submit()}>
      {refresh ? "Refresh position" : busy ? status.statusMsg || "Confirming…" : label}
    </button>
    {error && <span role="alert" className="text-[#db6973]">{error}</span>}
  </span>;
}

export function PositionWallet() {
  const { address } = useAccount();
  const session = useBrokexFundingSession();
  const [withdraw, setWithdraw] = useState(false);
  const [error, setError] = useState("");
  if (!session.configured || !address) return null;
  return <div className="px-4 py-2 text-[12px] text-[#dbdee3]/75">
    {session.embeddedAddress ? <>
      <button type="button" onClick={() => setWithdraw(true)}>Withdraw trading proceeds</button>
      {withdraw && <SpiceWithdraw isOpen recipient={address} onClose={() => setWithdraw(false)} />}
    </> : <button type="button" disabled={!session.ready} onClick={async () => {
      setError("");
      try { await session.authenticate(); } catch { setError("Sign in to view your trading wallet."); }
    }}>View trading wallet positions</button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
