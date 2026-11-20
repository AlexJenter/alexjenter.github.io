import type { Sheet } from "../plot";
import data from "../../cp1919.json" with { type: "json" };

/** Your parameters. Add fields here, and a control for each in +page@.svelte. */
export interface Params {
  amplitude: number;
}

export const defaults: Params = { amplitude: 0.75 };

const f = (n: number) => n.toFixed(2);

export function buildPaths(sheet: Sheet, p: Params): string[] {
  const { width: w, height: h } = sheet;
  const x0 = sheet.margin;
  const x1 = w - sheet.margin;
  const y0 = sheet.margin + 25 * p.amplitude;
  const y1 = h - sheet.margin;
  const yIncrement = (y1 - y0) / data.pulses.length;
  const xIncrement = (x1 - x0) / (data.pulses[0].length - 1);
  const history = Array.from(data.pulses[0], () => Infinity);

  return data.pulses.toReversed().map((pulse, pulseIndex) => {
    const yPulse = y1 - pulseIndex * yIncrement;
    return (
      `M ${x0} ${yPulse}` +
      pulse
        .map((value, valueIndex) => {
          const xCurrent = valueIndex * xIncrement + x0;
          const yCurrent = yPulse - value * p.amplitude;
          const yMin = Math.min(yCurrent, history[valueIndex]);

          history[valueIndex] = yMin;

          const yNext = yPulse - pulse[valueIndex - 1] * p.amplitude;
          const yNextMin = Math.min(yNext, history[valueIndex - 1]);

          if (yCurrent > yMin && yNext > yNextMin) {
            return ` M ${f(xCurrent)} ${f(yMin)}`;
          } else {
            return ` L ${f(xCurrent)} ${f(yMin)}`;
          }
        })
        .join("")
    );
  });
}
