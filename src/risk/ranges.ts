export type Range = { low: number; high: number };
export type RangeKind = 'bound' | 'outer' | 'sampled';
export type ClassifiedRange = Range & { kind: RangeKind };

export function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new RangeError(`${label} exceeds the supported numeric range. Check the inputs and units.`);
  return value;
}

export function extent(values: number[], label: string): Range {
  return { low: finite(Math.min(...values), label), high: finite(Math.max(...values), label) };
}

export function scale(range: Range, factor: number, label: string): Range {
  return { low: finite(range.low * factor, label), high: finite(range.high * factor, label) };
}

export function endpoints({ low, high }: Range): number[] {
  return low === high ? [low] : [low, high];
}

export function samples({ low, high }: Range, intervals = 16): number[] {
  if (low === high) return [low];
  return Array.from({ length: intervals + 1 }, (_, i) => i === intervals ? high : low + (high - low) * (i / intervals));
}

export function quadraticPoints(range: Range, delta: number, gamma: number): number[] {
  const vertex = gamma === 0 ? NaN : -delta / gamma;
  return vertex > range.low && vertex < range.high ? [...endpoints(range), vertex] : endpoints(range);
}
