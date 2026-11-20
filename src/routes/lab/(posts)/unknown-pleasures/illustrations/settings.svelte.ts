import { on } from "svelte/events";
import { replaceState } from "$app/navigation";

/**
 * Drawer settings <-> URL hash. A field is a number (with its range) or a
 * boolean. The hash only holds the values that differ from their defaults, so
 * a bare URL is the defaults and `#m=20&marks=0` is "margin 20, no marks".
 * Unknown keys and values that don't parse are ignored; numbers are clamped
 * to their range.
 */
export type Field =
  | { default: number; min: number; max: number }
  | { default: boolean };
export type Fields = Record<string, Field>;
export type Values<F extends Fields> = {
  [K in keyof F]: F[K]["default"] extends boolean ? boolean : number;
};

/** Slider steps leave float noise (215.9 as 215.90000000000001). */
const round = (v: number) => +v.toFixed(3);

/** Every field, from the hash where it is there and valid, else its default. */
export function fromHash<F extends Fields>(hash: string, fields: F): Values<F> {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const out: Record<string, number | boolean> = {};
  for (const [key, field] of Object.entries(fields)) {
    const raw = params.get(key);
    if (typeof field.default === "boolean") {
      out[key] = raw === "1" ? true : raw === "0" ? false : field.default;
    } else {
      const n = raw === null || raw === "" ? NaN : Number(raw);
      const { min, max } = field as { min: number; max: number };
      out[key] = Number.isFinite(n)
        ? Math.min(max, Math.max(min, n))
        : field.default;
    }
  }
  return out as Values<F>;
}

/** "#k=v&…" with only the non-default values, or "" when all are defaults. */
export function toHash<F extends Fields>(values: Values<F>, fields: F): string {
  const params = new URLSearchParams();
  for (const [key, field] of Object.entries(fields)) {
    const v = values[key];
    if (typeof v === "boolean") {
      if (v !== field.default) params.set(key, v ? "1" : "0");
    } else if (round(v as number) !== round(field.default as number)) {
      params.set(key, String(round(v as number)));
    }
  }
  const s = params.toString();
  return s ? `#${s}` : "";
}

/**
 * One reactive object with a value per field (`s.m`, `s.marks`, …), kept in
 * sync with the URL hash: read after mount and on `hashchange` (a pasted or
 * edited URL), written when an interaction ends. Call it while a component
 * initialises. Bind controls straight to its properties.
 *
 * It writes on pointer up, key up and change, not on every drag step:
 * browsers cap history.replaceState calls (Safari throws past ~100 per 30 s).
 * Our own replaceState does not fire `hashchange`.
 */
export function hashState<F extends Fields>(fields: F): Values<F> {
  const s = $state(fromHash("", fields));

  // The hash is applied in full: a key that is missing means its default.
  const apply = () => Object.assign(s, fromHash(location.hash, fields));

  function save() {
    const hash = toHash(s, fields);
    if (hash === location.hash) return;
    try {
      replaceState(`${location.pathname}${location.search}${hash}`, {});
    } catch {
      // router not ready yet: nothing worth saving then
    }
  }

  // Effects only run in the browser, after mount.
  $effect(() => {
    apply();
    const offs = [
      on(window, "hashchange", apply),
      on(window, "pointerup", save),
      on(window, "keyup", save),
      on(window, "change", save),
    ];
    return () => offs.forEach((off) => off());
  });

  return s;
}
