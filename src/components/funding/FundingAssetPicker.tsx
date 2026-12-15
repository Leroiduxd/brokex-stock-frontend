"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { assetPositionId, getChainName, type Asset } from "@spicenet-io/spiceflow-ui";
import { formatUnits } from "viem";

const balanceFormat = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 });

function TokenIcon({ asset }: { asset: Asset }) {
  const [failed, setFailed] = useState<string>();
  return asset.logoURI && asset.logoURI !== failed ? (
    <img src={asset.logoURI} alt="" onError={() => setFailed(asset.logoURI)}
      className="size-full rounded-full object-contain" />
  ) : (
    <span className="grid size-full place-items-center rounded-full bg-[#31343a] text-[10px] font-medium text-[#dbdee3]">
      {asset.symbol[0]}
    </span>
  );
}

export function FundingAssetPicker({ assets, selected, disabled, onChoose }: {
  assets: Asset[];
  selected: Asset | null;
  disabled: boolean;
  onChoose: (id: string) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const selectedId = selected && assetPositionId(selected);
  const open = highlight !== null && !disabled && assets.length > 0;
  const index = Math.max(0, assets.findIndex(asset => assetPositionId(asset) === highlight));

  // The order panel and vault drawer both have clipping and stacking ancestors.
  useLayoutEffect(() => {
    if (!open) {
      setHighlight(null);
      return;
    }
    const button = trigger.current!;
    const list = menu.current!;
    const place = () => {
      const rect = button.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 14;
      const above = rect.top - 14;
      const flip = below < Math.min(list.scrollHeight + 2, 300) && above > below;
      list.style.maxHeight = `${Math.min(300, flip ? above : below)}px`;
      list.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - list.offsetWidth - 8))}px`;
      list.style.top = `${flip ? rect.top - list.offsetHeight - 6 : rect.bottom + 6}px`;
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, assets.length]);

  useLayoutEffect(() => {
    if (open) menu.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [open, index]);

  function choose(asset: Asset) {
    const position = assetPositionId(asset);
    setHighlight(null);
    if (position !== selectedId) onChoose(position);
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (!assets.length) return;
    const { key } = event;
    if (key === "Escape" && open) {
      event.stopPropagation();
      setHighlight(null);
    } else if (open && (key === "Enter" || key === " ")) {
      choose(assets[index]);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      const next = Math.max(0, Math.min(assets.length - 1, index + (key === "ArrowDown" ? 1 : -1)));
      setHighlight(open ? assetPositionId(assets[next]) : selectedId ?? assetPositionId(assets[0]));
    } else if (open && (key === "Home" || key === "End")) {
      setHighlight(assetPositionId(assets[key === "Home" ? 0 : assets.length - 1]));
    } else if (key.length === 1 && /[a-z0-9]/i.test(key) && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const start = open ? index + 1 : 0;
      const match = [...assets.slice(start), ...assets.slice(0, start)]
        .find(asset => asset.symbol.toLowerCase().startsWith(key.toLowerCase()));
      if (match) setHighlight(assetPositionId(match));
    } else return;
    event.preventDefault();
  }

  return (
    <>
      <button type="button" ref={trigger} role="combobox" aria-label="Funding asset" aria-expanded={open}
        aria-controls={open ? id : undefined} aria-activedescendant={open ? `${id}-${index}` : undefined}
        disabled={disabled} onKeyDown={handleKey} onBlur={() => setHighlight(null)}
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setHighlight(open || !assets.length ? null : selectedId ?? assetPositionId(assets[0]));
        }}
        className="inline-flex h-6 min-w-0 max-w-full items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#15171b] px-1.5 align-middle text-[11.5px] font-medium text-[#f1f3f5] transition-colors hover:bg-[#27292d] aria-expanded:border-white/20 aria-expanded:bg-[#27292d] focus-visible:outline-1 focus-visible:outline-white/60 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
        {selected && <span className="size-3.5 shrink-0"><TokenIcon asset={selected} /></span>}
        <span className="truncate">
          {selected ? <>{selected.symbol} <span className="font-normal text-[#e8e8e6]/60">· {getChainName(selected.chainId)}</span></>
            : assets.length ? "Select asset" : "USDC"}
        </span>
        <ChevronDown aria-hidden className={`size-3 shrink-0 text-[#e8e8e6]/60 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && createPortal(
        <div ref={menu} id={id} role="listbox" aria-label="Funding asset" onMouseDown={event => event.preventDefault()}
          className="fixed z-[100] w-[264px] max-w-[calc(100vw-16px)] overflow-y-auto overscroll-contain rounded-xl border border-white/[0.1] bg-[#15171b] p-1 shadow-xl">
          {assets.map((asset, i) => {
            const position = assetPositionId(asset);
            const chosen = position === selectedId;
            const amount = formatUnits(asset.balance, asset.decimals);
            return (
              <div role="option" aria-selected={chosen} key={position} id={`${id}-${i}`}
                onClick={() => choose(asset)} onMouseMove={() => setHighlight(position)}
                className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 ${index === i ? "bg-[#27292d]" : ""}`}>
                <span className="size-6 shrink-0"><TokenIcon asset={asset} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium leading-4 text-[#f1f3f5]">{asset.symbol}</span>
                  <span className="block truncate text-[10.5px] leading-4 text-[#e8e8e6]/55">{getChainName(asset.chainId)}</span>
                </span>
                <span className="font-mono-num max-w-[42%] truncate text-[11.5px] text-[#dbdee3]" title={amount}>
                  {balanceFormat.format(Number(amount))}
                </span>
                <span className="size-3.5 shrink-0">{chosen && <Check aria-hidden className="size-full text-[#65b569]" />}</span>
              </div>
            );
          })}
        </div>, document.body
      )}
    </>
  );
}
