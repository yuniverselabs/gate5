import type { CSSProperties, ReactNode } from "react";
import { isFibonacciSpan, nearestFibonacci } from "../utils/fibonacci";

type BlockProps = {
  span: number;
  tabletSpan?: number;
  mobileSpan?: number;
  children: ReactNode;
  className?: string;
};

export function Block({ span, tabletSpan, mobileSpan, children, className = "" }: BlockProps) {
  const safeSpan = isFibonacciSpan(span) ? span : nearestFibonacci(span);
  const safeTablet = tabletSpan
    ? isFibonacciSpan(tabletSpan) ? tabletSpan : nearestFibonacci(tabletSpan)
    : safeSpan;
  const safeMobile = mobileSpan
    ? isFibonacciSpan(mobileSpan) ? mobileSpan : nearestFibonacci(mobileSpan)
    : safeTablet;

  return (
    <div
      className={`nacci-block ${className}`.trim()}
      style={{
        "--nacci-span": safeSpan,
        "--nacci-tablet-span": safeTablet,
        "--nacci-mobile-span": safeMobile,
      } as CSSProperties}
    >
      {children}
    </div>
  );
}
