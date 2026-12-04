"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowUpRight, Plus } from "lucide-react";

type AiProvider = "Perplexity" | "ChatGPT" | "Claude" | "Gemini";

const PROVIDERS: { name: AiProvider; buildUrl: (prompt: string) => string }[] = [
  {
    name: "Perplexity",
    buildUrl: (p) => `https://www.perplexity.ai/search?q=${encodeURIComponent(p)}`,
  },
  {
    name: "ChatGPT",
    buildUrl: (p) => `https://chatgpt.com/?q=${encodeURIComponent(p)}`,
  },
  {
    name: "Claude",
    buildUrl: (p) => `https://claude.ai/new?q=${encodeURIComponent(p)}`,
  },
  {
    name: "Gemini",
    buildUrl: (p) => `https://gemini.google.com/app?q=${encodeURIComponent(p)}`,
  },
];

interface AskAiBarProps {
  stockName: string;
  ticker: string;
}

export function AskAiBar({ stockName, ticker }: AskAiBarProps) {
  const [question, setQuestion] = useState("");
  const [provider, setProvider] = useState<AiProvider>("Perplexity");
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number }>({
    left: 2,
    width: 78,
  });

  useEffect(() => {
    const el = btnRefs.current[provider];
    if (el) {
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [provider]);

  const handleLaunch = () => {
    const baseQuestion =
      question.trim() ||
      `Analyze ${stockName} (${ticker}) price action, catalysts, and key trading levels.`;
    const fullPrompt = baseQuestion.toUpperCase().includes(ticker.toUpperCase())
      ? baseQuestion
      : `[${stockName} (${ticker})] ${baseQuestion}`;

    const target = PROVIDERS.find((p) => p.name === provider) ?? PROVIDERS[0];
    window.open(target.buildUrl(fullPrompt), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="sticky bottom-4 z-30 mt-4">
      <div className="rounded-2xl bg-[#1b1d21]/95 backdrop-blur-md border border-white/[0.1] shadow-[0_16px_48px_rgba(0,0,0,0.65)] px-3.5 pt-2.5 pb-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLaunch();
          }}
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask anything about ${stockName} (${ticker})`}
            className="w-full bg-transparent text-[13.5px] text-[#dbdee3] placeholder:text-[#dbdee3]/40 focus:outline-none pb-2.5 px-1"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-[#dbdee3]/50">
                <Plus className="w-3.5 h-3.5" />
              </span>

              <div className="relative inline-flex items-center rounded-full bg-[#15171b] border border-[#dbdee3]/[0.07] p-0.5">
                <span
                  className="absolute top-0.5 bottom-0.5 rounded-full bg-[#27292d] transition-all duration-200 ease-out pointer-events-none"
                  style={{ left: `${pillStyle.left}px`, width: `${pillStyle.width}px` }}
                />
                {PROVIDERS.map((p) => (
                  <button
                    key={p.name}
                    ref={(el) => {
                      btnRefs.current[p.name] = el;
                    }}
                    type="button"
                    onClick={() => setProvider(p.name)}
                    className={`relative z-10 px-2.5 py-1 rounded-full text-[12px] transition-colors duration-200 cursor-pointer ${
                      provider === p.name
                        ? "text-[#dbdee3] font-medium"
                        : "text-[#dbdee3]/55 hover:text-[#dbdee3]"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline text-[11.5px] text-[#dbdee3]/45 font-mono-num">
                {ticker}
              </span>
              <button
                type="submit"
                title={`Open in ${provider}`}
                className="w-7 h-7 rounded-full bg-[#dbdee3] hover:bg-white text-[#101216] flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
