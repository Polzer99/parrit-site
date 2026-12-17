export type MeasuredRange = { min: number; max: number };
export type MeasuredBox = { left: number; right: number; top: number; bottom: number };

export function allFontsLoaded(samples: readonly { loaded: boolean }[]) {
  return samples.length > 0 && samples.every(sample => sample.loaded);
}

export function rangesStayWithin(ranges: Readonly<Record<string, MeasuredRange>>, maximumDelta: number) {
  const measuredRanges = Object.values(ranges);
  return measuredRanges.length > 0 && measuredRanges.every(range => range.max - range.min <= maximumDelta);
}

export function overlappingPairs(items: readonly { label: string; box: MeasuredBox }[]) {
  return items.flatMap((first, index) => items.slice(index + 1).flatMap(second => {
    const width = Math.min(first.box.right, second.box.right) - Math.max(first.box.left, second.box.left);
    const height = Math.min(first.box.bottom, second.box.bottom) - Math.max(first.box.top, second.box.top);
    return width > 0 && height > 0 ? [`${first.label} / ${second.label}: ${width.toFixed(2)} × ${height.toFixed(2)}px`] : [];
  }));
}
