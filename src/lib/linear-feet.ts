type FreightDimensions = { pallets?: unknown; lengthIn?: unknown; widthIn?: unknown };

const TRAILER_WIDTH = 96;

// Pool identical footprints across all line items before allocating trailer rows.
// A pallet's description, weight and original orientation do not prevent it from
// sharing floor space with an identical pallet on another line.
export function calculateLinearFeet(items: readonly FreightDimensions[]): number | null {
  if (!items.length) return null;
  const footprints = new Map<string, { count: number; length: number; width: number }>();
  for (const item of items) {
    const count = Number(item.pallets);
    const l = Number(item.lengthIn);
    const w = Number(item.widthIn);
    if (!Number.isSafeInteger(count) || count <= 0 || !Number.isFinite(l) || l <= 0 || !Number.isFinite(w) || w <= 0) return null;
    const length = Math.max(l, w);
    const width = Math.min(l, w);
    if (width > TRAILER_WIDTH) return null;
    const key = length + "x" + width;
    const previous = footprints.get(key);
    const total = (previous?.count ?? 0) + count;
    if (!Number.isSafeInteger(total)) return null;
    footprints.set(key, { count: total, length, width });
  }
  let inches = 0;
  for (const { count, length, width } of footprints.values()) {
    const across = Math.floor(TRAILER_WIDTH / width);
    const rotatedAcross = Math.floor(TRAILER_WIDTH / length);
    const straight = Math.ceil(count / across) * length;
    const rotated = rotatedAcross > 0 ? Math.ceil(count / rotatedAcross) * width : Infinity;
    inches += Math.min(straight, rotated);
  }
  return Number.isFinite(inches) ? Math.ceil(inches / 12) : null;
}
