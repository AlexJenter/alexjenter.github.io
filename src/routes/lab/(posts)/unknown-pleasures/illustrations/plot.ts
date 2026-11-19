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
