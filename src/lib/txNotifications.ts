export type TxNotificationType = "error" | "success";

export interface TxNotification {
  id: string;
  type: TxNotificationType;
  title: string;
  message?: string;
  txHash?: string;
}

type Listener = (notifications: TxNotification[]) => void;

let currentNotifications: TxNotification[] = [];
const listeners = new Set<Listener>();

function notify() {
  for (const listener of listeners) {
    listener(currentNotifications);
  }
}

export function subscribeTxNotifications(listener: Listener): () => void {
  listeners.add(listener);
  listener(currentNotifications);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissTxNotification(id: string) {
  currentNotifications = currentNotifications.filter((n) => n.id !== id);
  notify();
}

export function emitTxNotification(
  input: Omit<TxNotification, "id">,
  durationMs = 5000
) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const item: TxNotification = { ...input, id };
  currentNotifications = [...currentNotifications.slice(-2), item];
  notify();

  if (typeof window !== "undefined" && durationMs > 0) {
    window.setTimeout(() => {
      dismissTxNotification(id);
    }, durationMs);
  }
}

export function parseBrokexTxError(err: unknown): {
  title: string;
  message: string;
  isRejected: boolean;
} {
  const anyErr = err as {
    code?: number | string;
    name?: string;
    shortMessage?: string;
    message?: string;
    cause?: { code?: number | string; name?: string; shortMessage?: string; message?: string };
  } | null;

  const rawText = [
    anyErr?.shortMessage,
    anyErr?.cause?.shortMessage,
    anyErr?.message,
    anyErr?.cause?.message,
    err instanceof Error ? err.message : String(err ?? ""),
  ]
    .filter(Boolean)
    .join(" ");

  const lower = rawText.toLowerCase();
  const isRejected =
    anyErr?.code === 4001 ||
    anyErr?.cause?.code === 4001 ||
    anyErr?.name === "UserRejectedRequestError" ||
    anyErr?.cause?.name === "UserRejectedRequestError" ||
    lower.includes("user rejected") ||
    lower.includes("rejected the request") ||
    lower.includes("user denied") ||
    lower.includes("action_rejected");

  if (isRejected) {
    return {
      title: "Transaction cancelled",
      message: "You declined the request in your wallet.",
      isRejected: true,
    };
  }

  if (lower.includes("insufficient funds") || lower.includes("exceeds the balance")) {
    return {
      title: "Insufficient funds",
      message: "Not enough ETH for gas or USDC balance for this transaction.",
      isRejected: false,
    };
  }

  if (lower.includes("switch") && lower.includes("chain")) {
    return {
      title: "Wrong network",
      message: "Please switch your wallet to Base Mainnet.",
      isRejected: false,
    };
  }

  const candidate = (anyErr?.shortMessage || anyErr?.cause?.shortMessage || rawText)
    .split(/Request Arguments:|Contract Call:|Docs:|Version:|Raw Call Arguments:/i)[0]
    .replace(/^ContractFunctionExecutionError:\s*/i, "")
    .replace(/^TransactionExecutionError:\s*/i, "")
    .trim();

  const clean =
    candidate.length > 110
      ? `${candidate.slice(0, 107).trimEnd()}...`
      : candidate || "Transaction failed. Please try again.";

  return {
    title: "Transaction failed",
    message: clean,
    isRejected: false,
  };
}
