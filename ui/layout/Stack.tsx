import type { CSSProperties, ReactNode } from "react";

type StackProps = { children: ReactNode; gap?: string; className?: string };

export function Stack({ children, gap = "var(--nacci-space-4)", className = "" }: StackProps) {
  return (
    <div
      className={`nacci-stack ${className}`.trim()}
      style={{ "--nacci-stack-gap": gap } as CSSProperties}
    >
      {children}
    </div>
  );
}
