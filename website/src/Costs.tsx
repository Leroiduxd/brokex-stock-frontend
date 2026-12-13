import { useState } from "react";
import { interest } from "./math";

// An optional estimate inside the simulator, using only the trader's inputs.
export function Costs({ borrowed }: { borrowed: number | undefined }) {
  const [rate, setRate] = useState("");
  const [days, setDays] = useState(30);
  const valid = rate !== "" && +rate >= 0 && +rate <= 100;
  const amount =
    valid && borrowed !== undefined ? interest(borrowed, +rate, days) : null;
  return (
    <div className="loanEstimate">
      <p>
        For a long, you can estimate simple interest on the borrowed USDC using
        your own annual rate and a 365-day year.
      </p>
      <div>
        <label>
          Annual rate (%)
          <input
            type="number"
            step="any"
            min="0"
            max="100"
            placeholder="Optional"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
          />
        </label>
        <label>
          Holding period
          <select
            value={days}
            onChange={(event) => setDays(+event.target.value)}
          >
            {[1, 7, 30, 90, 180, 365].map((d) => (
              <option value={d} key={d}>
                {d} {d === 1 ? "day" : "days"}
              </option>
            ))}
          </select>
        </label>
        <output>
          {rate && !valid
            ? "Enter a rate between 0% and 100%."
            : amount === null
              ? "Estimated interest —"
              : "Estimated interest " +
                amount.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) +
                " USDC"}
        </output>
      </div>
    </div>
  );
}
