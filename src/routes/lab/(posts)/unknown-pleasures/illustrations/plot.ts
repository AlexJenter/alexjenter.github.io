/** Preset sizes in mm, portrait (width, height). */
export const PAPERS = {
  A5: [148, 210],
  A4: [210, 297],
  A3: [297, 420],
  Small: [100, 150],
} as const;

export type Paper = keyof typeof PAPERS;

export interface Sheet {
  /** Sheet size, mm. Landscape is simply width > height. */
  width: number;
  height: number;
  /** Distance from the sheet edge to the drawing, mm. */
  margin: number;
}

/** The preset this size is (in either orientation), or "Custom". */
export function presetOf(width: number, height: number): Paper | "Custom" {
  const hit = (
    Object.entries(PAPERS) as [Paper, readonly [number, number]][]
  ).find(
    ([, [a, b]]) =>
      (width === a && height === b) || (width === b && height === a),
  );
  return hit ? hit[0] : "Custom";
}

const n = (v: number) => +v.toFixed(2);

/** Crop mark geometry, mm: distance from the sheet corner, tick length. */
export const MARK_GAP = 3;
export const MARK_LEN = 6;

/** Extra room the marks need around the sheet, so the pen width fits too. */
export function markSlug(pen: number): number {
  return n(MARK_GAP + MARK_LEN + pen);
}

/**
 * Crop marks as one path `d`: two ticks per corner of the sheet itself, in the
 * slug outside it, pointing away from the corner. The margin box is not
 * involved, so the art keeps its margin. Meant for a sheet that is cut out of
 * larger paper: the page grows its viewBox by `markSlug` to show them.
 */
export function cropMarks({ width, height }: Sheet): string {
  const d = MARK_GAP + MARK_LEN;
  const corners: [number, number, number, number][] = [
    [0, 0, -1, -1],
    [width, 0, 1, -1],
    [0, height, -1, 1],
    [width, height, 1, 1],
  ];
  return corners
    .map(
      ([cx, cy, sx, sy]) =>
        `M ${n(cx + sx * d)} ${n(cy)} H ${n(cx + sx * MARK_GAP)} ` +
        `M ${n(cx)} ${n(cy + sy * d)} V ${n(cy + sy * MARK_GAP)}`,
    )
    .join(" ");
}
