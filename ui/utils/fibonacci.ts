export const FIBONACCI = [1, 2, 3, 5, 8, 13] as const;
export type FibonacciSpan = (typeof FIBONACCI)[number];

export function isFibonacciSpan(value: number): value is FibonacciSpan {
  return FIBONACCI.includes(value as FibonacciSpan);
}

export function nearestFibonacci(value: number): FibonacciSpan {
  return FIBONACCI.reduce((closest, current) =>
    Math.abs(current - value) < Math.abs(closest - value) ? current : closest,
  ) as FibonacciSpan;
}
