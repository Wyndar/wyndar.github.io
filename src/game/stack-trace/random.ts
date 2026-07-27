export interface RandomSource {
  next(): number;
  integer(maxExclusive: number): number;
  pick<T>(values: readonly T[]): T;
  shuffle<T>(values: readonly T[]): T[];
}

export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;

  const next = (): number => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    integer(maxExclusive) {
      if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
        throw new RangeError('maxExclusive must be a positive integer.');
      }
      return Math.floor(next() * maxExclusive);
    },
    pick<T>(values: readonly T[]): T {
      if (values.length === 0) {
        throw new RangeError('Cannot pick from an empty collection.');
      }
      return values[Math.floor(next() * values.length)] as T;
    },
    shuffle<T>(values: readonly T[]): T[] {
      const result = [...values];
      for (let index = result.length - 1; index > 0; index -= 1) {
        const target = Math.floor(next() * (index + 1));
        [result[index], result[target]] = [result[target] as T, result[index] as T];
      }
      return result;
    },
  };
}

export function createRuntimeSeed(): number {
  const values = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(values);
    return values[0] ?? Date.now();
  }
  return Date.now() >>> 0;
}
