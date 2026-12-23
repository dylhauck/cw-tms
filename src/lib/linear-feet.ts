type FreightDimensions = { pallets?: unknown; lengthIn?: unknown; widthIn?: unknown };

// Estimate trailer floor length using a 96-inch usable width. Each line item
// is packed in rows in the more efficient of its two floor orientations.
export function calculateLinearFeet(items: readonly FreightDimensions[]): number | null {
  if (!items.length) return null;
  let inches = 0;
  for (const item of items) {
    const count = Number(item.pallets);
    const length = Number(item.lengthIn);
    const width = Number(item.widthIn);
    if (!Number.isSafeInteger(count) || count <= 0 || !Number.isFinite(length) || length <= 0 || !Number.isFinite(width) || width <= 0) return null;
    const across = Math.floor(96 / width);
    const rotatedAcross = Math.floor(96 / length);
    const straight = across > 0 ? Math.ceil(count / across) * length : Infinity;
    const rotated = rotatedAcross > 0 ? Math.ceil(count / rotatedAcross) * width : Infinity;
    const rowLength = Math.min(straight, rotated);
    if (!Number.isFinite(rowLength)) return null;
    inches += rowLength;
  }
  // Round the total, not each line item, up to a whole linear foot.
  return Number.isFinite(inches) ? Math.ceil(inches / 12) : null;
}
