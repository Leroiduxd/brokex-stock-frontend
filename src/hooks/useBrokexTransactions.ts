"use client";

import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { parseUnits } from "viem";
import { base } from "wagmi/chains";
import {
  useAccount,
  useChainId,
  usePublicClient,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import {
  BROKEX_CHAIN_ID,
  BROKEX_CONTRACTS,
  BROKEX_ROUTER_ABI,
  BROKEX_VAULT_ABI,
  ERC20_ABI,
  type OrderTypeCode,
} from "../config/brokexContracts";
import {
  emitTxNotification,
  parseBrokexTxError,
} from "../lib/txNotifications";
import { withBuilderAttribution } from "../lib/builderAttribution";

export type TxStage =
  | "idle"
  | "switching_chain"
  | "approving"
  | "awaiting_signature"
  | "confirming"
  | "success"
  | "error";

export function useBrokexTransactions() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync: rawWriteContractAsync } = useWriteContract();
  const publicClient = usePublicClient({ chainId: BROKEX_CHAIN_ID });
  const qc = useQueryClient();

  /**
   * Centralized contract writer ensuring every wallet transaction (approvals, trading,
   * orders, and vault operations) appends the ERC-8021 Base Builder Code `dataSuffix`.
   */
  const writeContractAsync = useCallback(
    (variables: Parameters<typeof rawWriteContractAsync>[0]) =>
      rawWriteContractAsync(
        withBuilderAttribution(variables) as Parameters<
          typeof rawWriteContractAsync
        >[0]
      ),
    [rawWriteContractAsync]
  );

  const [stage, setStage] = useState<TxStage>("idle");
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetTx = useCallback(() => {
    setStage("idle");
    setTxHash(null);
    setErrorMsg(null);
  }, []);

  const ensureReadyAndApprove = useCallback(
    async (spender: `0x${string}` | null, requiredUsdcRaw: bigint) => {
      if (!isConnected || !address) {
        throw new Error("Connect your wallet with RainbowKit first.");
      }
      if (chainId !== BROKEX_CHAIN_ID) {
        setStage("switching_chain");
        await switchChainAsync({ chainId: base.id });
      }
      if (spender && requiredUsdcRaw > BigInt(0) && publicClient) {
        const currentAllowance = (await publicClient.readContract({
          address: BROKEX_CONTRACTS.usdc,
          abi: ERC20_ABI,
          functionName: "allowance",
          args: [address, spender],
        })) as bigint;

        if (currentAllowance < requiredUsdcRaw) {
          setStage("approving");
          const approveHash = await writeContractAsync({
            address: BROKEX_CONTRACTS.usdc,
            abi: ERC20_ABI,
            functionName: "approve",
            args: [spender, requiredUsdcRaw],
            chainId: BROKEX_CHAIN_ID,
          });
          await publicClient.waitForTransactionReceipt({ hash: approveHash });
        }
      }
    },
    [address, chainId, isConnected, publicClient, switchChainAsync, writeContractAsync]
  );

  const runContractWrite = useCallback(
    async (
      approveSpender: `0x${string}` | null,
      requiredUsdcRaw: bigint,
      simulateConfig: {
        address: `0x${string}`;
        abi: readonly unknown[];
        functionName: string;
        args: readonly unknown[];
      } | null,
      fn: () => Promise<`0x${string}`>
    ) => {
      setErrorMsg(null);
      setTxHash(null);
      try {
        await qc.refetchQueries({ queryKey: ["brokex-config"] });
        await ensureReadyAndApprove(approveSpender, requiredUsdcRaw);
        if (simulateConfig && publicClient && address) {
          await publicClient.simulateContract(
            withBuilderAttribution({
              address: simulateConfig.address,
              abi: simulateConfig.abi as never,
              functionName: simulateConfig.functionName as never,
              args: simulateConfig.args as never,
              account: address,
            }) as never
          );
        }
        setStage("awaiting_signature");
        const hash = await fn();
        setTxHash(hash);
        setStage("confirming");
        if (publicClient) {
          await publicClient.waitForTransactionReceipt({ hash });
        }
        setStage("success");
        emitTxNotification({
          type: "success",
          title: "Transaction confirmed",
          txHash: hash,
        });
        qc.invalidateQueries({ queryKey: ["brokex-trading-overview"] });
        qc.invalidateQueries({ queryKey: ["brokex-trading-asset"] });
        qc.invalidateQueries({ queryKey: ["brokex-trading-positions"] });
        qc.invalidateQueries({ queryKey: ["brokex-trading-orders"] });
        qc.invalidateQueries({ queryKey: ["brokex-trading-history"] });
        qc.invalidateQueries({ queryKey: ["brokex-vault-overview"] });
        qc.invalidateQueries({ queryKey: ["brokex-vault-liquidity"] });
        qc.invalidateQueries({ queryKey: ["brokex-vault-balance-sheet"] });
        qc.invalidateQueries({ queryKey: ["brokex-fifo-overview"] });
        qc.invalidateQueries({ queryKey: ["brokex-fifo-queue"] });
        qc.invalidateQueries({ queryKey: ["brokex-protocol-activity"] });
        return hash;
      } catch (err) {
        const parsed = parseBrokexTxError(err);
        setErrorMsg(parsed.message);
        setStage("error");
        emitTxNotification({
          type: "error",
          title: parsed.title,
          message: parsed.message,
        });
        throw err;
      }
    },
    [address, ensureReadyAndApprove, publicClient, qc]
  );

  // --- BrokexRouter Actions ---

  const openLong = useCallback(
    async (params: {
      asset: `0x${string}`;
      marginUsdcRaw: bigint;
      leverageBps: number;
      minSharesOutRaw?: bigint;
      deadlineSeconds?: number;
    }) => {
      const deadline =
        Math.floor(Date.now() / 1000) + (params.deadlineSeconds ?? 600);
      const args = [
        params.asset,
        params.marginUsdcRaw,
        params.leverageBps,
        params.minSharesOutRaw ?? BigInt(0),
        deadline,
      ] as const;
      return runContractWrite(
        BROKEX_CONTRACTS.router,
        params.marginUsdcRaw,
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "openLong",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "openLong",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const closeLong = useCallback(
    async (params: {
      asset: `0x${string}`;
      sharesToCloseRaw: bigint;
      minUsdcOutRaw?: bigint;
      deadlineSeconds?: number;
    }) => {
      const deadline =
        Math.floor(Date.now() / 1000) + (params.deadlineSeconds ?? 600);
      const args = [
        params.asset,
        params.sharesToCloseRaw,
        params.minUsdcOutRaw ?? BigInt(0),
        deadline,
      ] as const;
      return runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "closeLong",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "closeLong",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const addLongMargin = useCallback(
    async (params: { asset: `0x${string}`; amountUsdcRaw: bigint }) => {
      const args = [params.asset, params.amountUsdcRaw] as const;
      return runContractWrite(
        BROKEX_CONTRACTS.router,
        params.amountUsdcRaw,
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "addLongMargin",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "addLongMargin",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const openShort = useCallback(
    async (params: {
      asset: `0x${string}`;
      marginUsdcRaw: bigint;
      leverageBps: number;
      maxSharesInRaw?: bigint;
      deadlineSeconds?: number;
    }) => {
      const deadline =
        Math.floor(Date.now() / 1000) + (params.deadlineSeconds ?? 600);
      const args = [
        params.asset,
        params.marginUsdcRaw,
        params.leverageBps,
        params.maxSharesInRaw ?? BigInt(0),
        deadline,
      ] as const;
      return runContractWrite(
        BROKEX_CONTRACTS.router,
        params.marginUsdcRaw,
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "openShort",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "openShort",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const closeShort = useCallback(
    async (params: {
      asset: `0x${string}`;
      sharesToCloseRaw: bigint;
      maxUsdcInRaw?: bigint;
      deadlineSeconds?: number;
    }) => {
      const deadline =
        Math.floor(Date.now() / 1000) + (params.deadlineSeconds ?? 600);
      const args = [
        params.asset,
        params.sharesToCloseRaw,
        params.maxUsdcInRaw ?? BigInt(0),
        deadline,
      ] as const;
      return runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "closeShort",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "closeShort",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const addShortMargin = useCallback(
    async (params: { asset: `0x${string}`; amountUsdcRaw: bigint }) => {
      const args = [params.asset, params.amountUsdcRaw] as const;
      return runContractWrite(
        BROKEX_CONTRACTS.router,
        params.amountUsdcRaw,
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "addShortMargin",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "addShortMargin",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const createLimitOpenOrder = useCallback(
    async (params: {
      asset: `0x${string}`;
      isLong: boolean;
      marginUsdcRaw: bigint;
      leverageBps: number;
      limitPrice18: bigint;
      expiry?: number;
    }) => {
      const args = [
        params.asset,
        params.isLong,
        params.marginUsdcRaw,
        params.leverageBps,
        params.limitPrice18,
        params.expiry ?? 0,
      ] as const;
      return runContractWrite(
        BROKEX_CONTRACTS.router,
        params.marginUsdcRaw,
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "createLimitOpenOrder",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "createLimitOpenOrder",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const createCloseOrder = useCallback(
    async (params: {
      asset: `0x${string}`;
      orderType: OrderTypeCode;
      sharesRaw: bigint;
      triggerPrice18: bigint;
      maxSlippageBps?: number;
      expiry?: number;
    }) => {
      const args = [
        params.asset,
        params.orderType,
        params.sharesRaw,
        params.triggerPrice18,
        params.maxSlippageBps ?? 200,
        params.expiry ?? 0,
      ] as const;
      return runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "createCloseOrder",
          args,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "createCloseOrder",
            args,
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const cancelOrder = useCallback(
    async (orderId: bigint) =>
      runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.router,
          abi: BROKEX_ROUTER_ABI,
          functionName: "cancelOrder",
          args: [orderId] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.router,
            abi: BROKEX_ROUTER_ABI,
            functionName: "cancelOrder",
            args: [orderId],
            chainId: BROKEX_CHAIN_ID,
          })
      ),
    [runContractWrite, writeContractAsync]
  );

  // --- BrokexVault Actions ---

  const depositVault = useCallback(
    async (amountUsdc: number) => {
      if (!address) throw new Error("Connect wallet first");
      const assetsRaw = parseUnits(amountUsdc.toFixed(6), 6);
      return runContractWrite(
        BROKEX_CONTRACTS.vault,
        assetsRaw,
        {
          address: BROKEX_CONTRACTS.vault,
          abi: BROKEX_VAULT_ABI,
          functionName: "deposit",
          args: [assetsRaw, address] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.vault,
            abi: BROKEX_VAULT_ABI,
            functionName: "deposit",
            args: [assetsRaw, address],
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [address, runContractWrite, writeContractAsync]
  );

  const mintVault = useCallback(
    async (shares: number, maxAssetsUsdc: number) => {
      if (!address) throw new Error("Connect wallet first");
      const sharesRaw = parseUnits(shares.toFixed(9), 9);
      const approveRaw = parseUnits((maxAssetsUsdc * 1.02).toFixed(6), 6);
      return runContractWrite(
        BROKEX_CONTRACTS.vault,
        approveRaw,
        {
          address: BROKEX_CONTRACTS.vault,
          abi: BROKEX_VAULT_ABI,
          functionName: "mint",
          args: [sharesRaw, address] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.vault,
            abi: BROKEX_VAULT_ABI,
            functionName: "mint",
            args: [sharesRaw, address],
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [address, runContractWrite, writeContractAsync]
  );

  const withdrawVault = useCallback(
    async (amountUsdc: number) => {
      if (!address) throw new Error("Connect wallet first");
      const assetsRaw = parseUnits(amountUsdc.toFixed(6), 6);
      return runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.vault,
          abi: BROKEX_VAULT_ABI,
          functionName: "withdraw",
          args: [assetsRaw, address, address] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.vault,
            abi: BROKEX_VAULT_ABI,
            functionName: "withdraw",
            args: [assetsRaw, address, address],
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [address, runContractWrite, writeContractAsync]
  );

  const redeemVault = useCallback(
    async (shares: number) => {
      if (!address) throw new Error("Connect wallet first");
      const sharesRaw = parseUnits(shares.toFixed(9), 9);
      return runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.vault,
          abi: BROKEX_VAULT_ABI,
          functionName: "redeem",
          args: [sharesRaw, address, address] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.vault,
            abi: BROKEX_VAULT_ABI,
            functionName: "redeem",
            args: [sharesRaw, address, address],
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [address, runContractWrite, writeContractAsync]
  );

  const requestRedeemVault = useCallback(
    async (shares: number) => {
      const sharesRaw = parseUnits(shares.toFixed(9), 9);
      return runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.vault,
          abi: BROKEX_VAULT_ABI,
          functionName: "requestRedeem",
          args: [sharesRaw] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.vault,
            abi: BROKEX_VAULT_ABI,
            functionName: "requestRedeem",
            args: [sharesRaw],
            chainId: BROKEX_CHAIN_ID,
          })
      );
    },
    [runContractWrite, writeContractAsync]
  );

  const claimWithdrawalVault = useCallback(
    async () =>
      runContractWrite(
        null,
        BigInt(0),
        {
          address: BROKEX_CONTRACTS.vault,
          abi: BROKEX_VAULT_ABI,
          functionName: "claimWithdrawal",
          args: [] as const,
        },
        () =>
          writeContractAsync({
            address: BROKEX_CONTRACTS.vault,
            abi: BROKEX_VAULT_ABI,
            functionName: "claimWithdrawal",
            args: [],
            chainId: BROKEX_CHAIN_ID,
          })
      ),
    [runContractWrite, writeContractAsync]
  );

  return {
    stage,
    txHash,
    errorMsg,
    resetTx,
    isPending:
      stage === "switching_chain" ||
      stage === "approving" ||
      stage === "awaiting_signature" ||
      stage === "confirming",
    openLong,
    closeLong,
    addLongMargin,
    openShort,
    closeShort,
    addShortMargin,
    createLimitOpenOrder,
    createCloseOrder,
    cancelOrder,
    depositVault,
    mintVault,
    withdrawVault,
    redeemVault,
    requestRedeemVault,
    claimWithdrawalVault,
  };
}
