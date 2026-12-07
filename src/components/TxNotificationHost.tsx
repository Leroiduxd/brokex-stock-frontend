"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  dismissTxNotification,
  subscribeTxNotifications,
  type TxNotification,
} from "../lib/txNotifications";

export function TxNotificationHost() {
  const [items, setItems] = useState<TxNotification[]>([]);

  useEffect(() => {
    return subscribeTxNotifications(setItems);
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-2.5 md:right-4 z-50 flex flex-col gap-2 w-[calc(100vw-20px)] max-w-[340px] pointer-events-none"
    >
      {items.map((item) => {
        const isError = item.type === "error";
        return (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto rounded-xl bg-[#1b1d21]/95 backdrop-blur-md border border-white/[0.1] px-3.5 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.65)] flex items-start gap-2.5 animate-reveal-1"
          >
            <span
              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                isError ? "bg-[#db6973]" : "bg-[#549e55]"
              }`}
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-[12.5px] font-medium text-[#f1f3f5] leading-snug">
                {item.title}
              </div>
              {item.message && (
                <p className="text-[11.5px] text-[#e8e8e6]/60 leading-snug break-words">
                  {item.message}
                </p>
              )}
              {item.txHash && (
                <a
                  href={`https://basescan.org/tx/${item.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[11px] font-mono-num text-[#549e55] hover:underline pt-0.5"
                >
                  View on BaseScan ↗
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissTxNotification(item.id)}
              aria-label="Close notification"
              className="text-[#e8e8e6]/40 hover:text-[#f1f3f5] transition-colors cursor-pointer shrink-0 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
