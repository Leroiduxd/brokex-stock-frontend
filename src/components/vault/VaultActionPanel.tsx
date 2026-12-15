"use client";

import { useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import type { VaultSummary } from "../../data/vaultData";
import type { TxStage } from "../../hooks/useBrokexTransactions";
import type { useBrokexFunding } from "../funding/BrokexFunding";

export type VaultDepositFunding = ReturnType<typeof useBrokexFunding> & {
  amount: string;
  setAmount: (amount: string) => void;
  netUsdc: string | null;
};

interface VaultActionPanelProps {
  depositFunding?: VaultDepositFunding;
  summary: VaultSummary;
  usdcBalance: number | null;
  lpBalance: number | null;
  maxInstantWithdrawUsdc: number;
  claimableUsdc: number;
  isConnected: boolean;
  txStage?: TxStage;
  txHash?: `0x${string}` | null;
  txError?: string | null;
  onDeposit: (usdcAmount: number) => void;
  onMint?: (sharesAmount: number, maxUsdc: number) => void;
  onWithdrawInstant?: (usdcAmount: number) => void;
  onRedeemInstant?: (sharesAmount: number) => void;
  onRequestWithdrawal: (lpShares: number) => void;
  onClaimWithdrawal?: () => void;
}

export function VaultActionPanel({
  depositFunding,
  summary,
  usdcBalance,
  lpBalance,
  maxInstantWithdrawUsdc,
  claimableUsdc,
  isConnected,
  txStage = "idle",
  txHash,
  txError,
  onDeposit,
  onMint,
  onWithdrawInstant,
  onRedeemInstant,
  onRequestWithdrawal,
  onClaimWithdrawal,
}: VaultActionPanelProps) {
  const [mode, setMode] = useState<"deposit" | "withdraw">("deposit");
  const [depositKind, setDepositKind] = useState<"deposit" | "mint">("deposit");
  const [withdrawKind, setWithdrawKind] = useState<"fifo" | "withdraw" | "redeem">("fifo");
  const [nativeInput, setNativeInput] = useState("100");

  const funding = mode === "deposit" && depositKind === "deposit" ? depositFunding : undefined;
  const amountInput = funding ? funding.amount : nativeInput;
  const setAmountInput = funding ? funding.setAmount : setNativeInput;
  const numericAmount = Math.max(0, Number(amountInput) || 0);
  const lpPrice = summary.lpPrice > 0 ? summary.lpPrice : 1;
  const estShares = (funding ? Number(funding.netUsdc) : numericAmount) / lpPrice;
  const estUsdc = numericAmount * lpPrice;
  const depositEstimate = funding && funding.netUsdc == null ? "-" : (
    <>{estShares.toFixed(2)} {summary.lpSymbol}{funding && ` ($${funding.netUsdc})`}</>
  );

  const isBusy =
    depositFunding?.busy ||
    txStage === "switching_chain" ||
    txStage === "approving" ||
    txStage === "awaiting_signature" ||
    txStage === "confirming";

  const displayHash = funding ? funding.confirmedHash : txHash;
  const canInstantWithdraw =
    summary.queuedWithdrawalUsdc === 0 && maxInstantWithdrawUsdc > 0;

  const canSubmit = !isBusy && (funding
    ? funding.canRetry || funding.canExecute
    : numericAmount > 0 && (mode === "deposit"
      ? depositKind === "deposit"
        ? usdcBalance != null && numericAmount <= usdcBalance
        : usdcBalance != null && estUsdc <= usdcBalance
      : withdrawKind === "withdraw"
      ? canInstantWithdraw && numericAmount <= maxInstantWithdrawUsdc
      : withdrawKind === "redeem"
      ? canInstantWithdraw &&
        lpBalance != null &&
        numericAmount <= lpBalance &&
        estUsdc <= maxInstantWithdrawUsdc
      : lpBalance != null && numericAmount <= lpBalance));

  const adjust = (dir: 1 | -1) => {
    const step = mode === "deposit" && depositKind === "deposit" ? 50 : 25;
    const next = Math.max(0, numericAmount + dir * step);
    setAmountInput(String(Math.round(next * 100) / 100));
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (mode === "deposit") {
      if (funding) void funding.submit().catch(() => { /* Error is displayed below. */ });
      else if (depositKind === "deposit") onDeposit(numericAmount);
      else onMint?.(numericAmount, estUsdc);
    } else {
      if (withdrawKind === "fifo") onRequestWithdrawal(numericAmount);
      else if (withdrawKind === "withdraw") onWithdrawInstant?.(numericAmount);
      else onRedeemInstant?.(numericAmount);
    }
  };

  const maxLabel = funding
    ? (funding.maxAmount ? `${funding.maxAmount} ${funding.symbol}` : "-")
    : mode === "deposit"
      ? usdcBalance != null
        ? `$${usdcBalance.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
        : "-"
      : withdrawKind === "withdraw"
      ? `$${maxInstantWithdrawUsdc.toFixed(2)}`
      : lpBalance != null
      ? lpBalance.toFixed(2)
      : "-";

  return (
    <div className="rounded-xl bg-[#1b1d21] p-3.5 space-y-3.5">
      {/* Deposit / Withdraw Switch */}
      <div className="inline-flex w-full items-center rounded-md bg-[#15171b] p-0.5">
        {(["deposit", "withdraw"] as const).map((m) => {
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setNativeInput(m === "deposit" ? "100" : "50");
              }}
              className={`flex-1 py-1.5 rounded text-[11.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#27292d] text-[#f1f3f5]"
                  : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
              }`}
            >
              {m === "deposit" ? "DEPOSIT" : "WITHDRAW"}
            </button>
          );
        })}
      </div>

      {/* Execution Sub-mode */}
      {mode === "deposit" ? (
        <div className="inline-flex items-center rounded-md bg-[#15171b] p-0.5 text-[10.5px]">
          <button
            type="button"
            onClick={() => setDepositKind("deposit")}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              depositKind === "deposit"
                ? "bg-[#27292d] text-[#f1f3f5]"
                : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
            }`}
          >
            USDC (deposit)
          </button>
          <button
            type="button"
            onClick={() => setDepositKind("mint")}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              depositKind === "mint"
                ? "bg-[#27292d] text-[#f1f3f5]"
                : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
            }`}
          >
            Shares (mint)
          </button>
        </div>
      ) : (
        <div className="inline-flex items-center rounded-md bg-[#15171b] p-0.5 text-[10.5px]">
          <button
            type="button"
            onClick={() => setWithdrawKind("fifo")}
            className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              withdrawKind === "fifo"
                ? "bg-[#27292d] text-[#f1f3f5]"
                : "text-[#e8e8e6]/50 hover:text-[#e8e8e6]"
            }`}
          >
            FIFO (requestRedeem)
          </button>
          <button
            type="button"
            disabled={!canInstantWithdraw}
            onClick={() => setWithdrawKind("withdraw")}
            title={
              !canInstantWithdraw
                ? "Instant withdraw disabled when FIFO queue is active or idle liquidity is 0"
                : "Instant USDC withdraw"
            }
            className={`px-2 py-0.5 rounded font-medium transition-colors ${
              !canInstantWithdraw
                ? "text-[#e8e8e6]/25 cursor-not-allowed"
                : withdrawKind === "withdraw"
                ? "bg-[#27292d] text-[#f1f3f5] cursor-pointer"
                : "text-[#e8e8e6]/50 hover:text-[#e8e8e6] cursor-pointer"
            }`}
          >
            Instant USDC
          </button>
          <button
            type="button"
            disabled={!canInstantWithdraw}
            onClick={() => setWithdrawKind("redeem")}
            className={`px-2 py-0.5 rounded font-medium transition-colors ${
              !canInstantWithdraw
                ? "text-[#e8e8e6]/25 cursor-not-allowed"
                : withdrawKind === "redeem"
                ? "bg-[#27292d] text-[#f1f3f5] cursor-pointer"
                : "text-[#e8e8e6]/50 hover:text-[#e8e8e6] cursor-pointer"
            }`}
          >
            Redeem
          </button>
        </div>
      )}

      {/* Amount Input with Floating Steppers */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#e8e8e6]/55">
          <span className="inline-flex items-center gap-1.5">
            {mode === "deposit"
              ? depositKind === "deposit"
                ? (funding ? <>Amount {funding.selector}</> : "Amount (USDC)")
                : `Target (${summary.lpSymbol})`
              : withdrawKind === "withdraw"
              ? "Amount (USDC)"
              : `Shares (${summary.lpSymbol})`}
          </span>
          <button
            type="button"
            onClick={async () => {
              if (funding) {
                const max = await funding.max();
                if (max != null) funding.setAmount(max);
              } else if (mode === "deposit" && usdcBalance != null) {
                setAmountInput(
                  depositKind === "deposit"
                    ? usdcBalance.toFixed(2)
                    : (usdcBalance / lpPrice).toFixed(4)
                );
              } else if (mode === "withdraw") {
                if (withdrawKind === "withdraw") {
                  setAmountInput(maxInstantWithdrawUsdc.toFixed(2));
                } else if (lpBalance != null) {
                  setAmountInput(lpBalance.toFixed(4));
                }
              }
            }}
            className="font-mono-num text-[#e8e8e6]/65 hover:text-[#f1f3f5] transition-colors cursor-pointer"
          >
            Max {maxLabel}
          </button>
        </div>

        <div className="flex items-center h-[40px] rounded-lg bg-[#15171b] border border-white/[0.08] focus-within:border-white/[0.22] overflow-hidden transition-colors">
          <input
            type="number"
            min={0}
            step={mode === "deposit" ? 10 : 1}
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="w-full h-full bg-transparent pl-3.5 pr-2 font-mono-num text-[13.5px] text-[#f1f3f5] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <div className="flex flex-col justify-center gap-px py-1.5 pr-1.5 shrink-0">
            <button
              type="button"
              onClick={() => adjust(1)}
              aria-label="Increase value"
              className="w-5 h-[13.5px] rounded-t-[4px] bg-[#1e2127] hover:bg-[#2a2e36] border border-white/[0.06] flex items-center justify-center text-[#e8e8e6]/55 hover:text-[#f1f3f5] transition-colors cursor-pointer"
            >
              <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7.5L6 4.5L9 7.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => adjust(-1)}
              aria-label="Decrease value"
              className="w-5 h-[13.5px] rounded-b-[4px] bg-[#1e2127] hover:bg-[#2a2e36] border border-white/[0.06] flex items-center justify-center text-[#e8e8e6]/55 hover:text-[#f1f3f5] transition-colors cursor-pointer"
            >
              <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 4.5L6 7.5L9 4.5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Essential Summary */}
      <div className="divide-y divide-white/[0.06] border-t border-white/[0.07] pt-1 text-[11.5px]">
        <div className="flex items-center justify-between py-[6px]">
          <span className="text-[#e8e8e6]/55">
            {mode === "deposit"
              ? depositKind === "deposit"
                ? "Est. Receive"
                : "Est. Cost"
              : withdrawKind === "withdraw"
              ? "Est. Burn"
              : "Est. Value"}
          </span>
          <span className="font-mono-num text-[#f1f3f5] font-medium">
            {mode === "deposit"
              ? depositKind === "deposit"
                ? depositEstimate
                : `$${estUsdc.toFixed(2)}`
              : withdrawKind === "withdraw"
              ? `${estShares.toFixed(2)} ${summary.lpSymbol}`
              : `$${estUsdc.toFixed(2)}`}
          </span>
        </div>
        <div className="flex items-center justify-between py-[6px]">
          <span className="text-[#e8e8e6]/55">LP Price</span>
          <span className="font-mono-num text-[#e8e8e6]">
            ${lpPrice.toFixed(4)}
          </span>
        </div>
        <div className="flex items-center justify-between py-[6px]">
          <span className="text-[#e8e8e6]/55">Execution</span>
          <span className="font-mono-num text-[#e8e8e6]">
            {mode === "deposit"
              ? "BrokexVault"
              : withdrawKind === "fifo"
              ? "FIFO Queue"
              : "Instant"}
          </span>
        </div>
      </div>

      {/* Primary Action Button */}
      {!isConnected ? (
        <ConnectButton.Custom>
          {({ openConnectModal }) => (
            <button
              type="button"
              onClick={openConnectModal}
              className="w-full h-[36px] rounded-lg text-[12.5px] font-medium bg-[#dbdee3] hover:bg-white text-[#101216] transition-colors cursor-pointer"
            >
              Connect Wallet
            </button>
          )}
        </ConnectButton.Custom>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="w-full h-[36px] rounded-lg text-[12.5px] font-medium bg-[#dbdee3] hover:bg-white text-[#101216] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {funding?.busy
              ? funding.statusMessage || "Confirming..."
              : txStage === "switching_chain"
              ? "Switch to Base..."
              : txStage === "approving"
              ? "Approving USDC..."
              : txStage === "awaiting_signature"
              ? "Confirm in Wallet..."
              : txStage === "confirming"
              ? "Confirming..."
              : mode === "deposit"
              ? depositKind === "deposit"
                ? "Deposit USDC"
                : `Mint ${summary.lpSymbol}`
              : withdrawKind === "fifo"
              ? "Request FIFO Redeem"
              : withdrawKind === "withdraw"
              ? "Withdraw USDC"
              : `Redeem ${summary.lpSymbol}`}
          </button>

          {claimableUsdc > 0 && onClaimWithdrawal && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onClaimWithdrawal}
              className="w-full h-[32px] rounded-lg text-[12px] font-medium bg-[#549e55] hover:bg-[#4b8e4c] text-[#f3f5f4] transition-colors cursor-pointer disabled:opacity-40"
            >
              Claim ${claimableUsdc.toFixed(2)} USDC
            </button>
          )}
        </div>
      )}

      {funding?.error && <p role="alert" className="text-[11px] text-[#db6973]">{funding.error}</p>}
      {displayHash && (
        <div className="text-[11px] font-mono-num">
          <a
            href={`https://basescan.org/tx/${displayHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#549e55] hover:underline"
          >
            Tx: {displayHash.slice(0, 10)}…{displayHash.slice(-6)} ↗
          </a>
        </div>
      )}
    </div>
  );
}
