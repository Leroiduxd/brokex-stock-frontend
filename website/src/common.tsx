import { ArrowUpRight } from "lucide-react";
import { APP_URL } from "./config";
export function Brand() {
  return (
    <a className="brand" href="#top" aria-label="brokex protocol home">
      <span
        className="ink"
        aria-hidden="true"
        style={{ maskImage: "url(/logos/brokex.svg)" }}
      />
      brokex protocol
    </a>
  );
}
export function Launch({ children = "Launch App" }: { children?: string }) {
  return (
    <a className="btn primary" href={APP_URL} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={17} strokeWidth={2} />
    </a>
  );
}
export function Logo({ ticker }: { ticker: string }) {
  return (
    <span
      className={"ink mark " + ticker}
      aria-hidden="true"
      style={{ maskImage: "url(/logos/" + ticker.toLowerCase() + "-mono.png)" }}
    />
  );
}
