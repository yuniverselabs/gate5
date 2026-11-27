import type { CSSProperties, ReactNode } from "react";

type FlowProps = { children: ReactNode; gap?: string; className?: string };

export function Flow({ children, gap, className = "" }: FlowProps) {
  return (
    <div
      className={`nacci-flow ${className}`.trim()}
      style={gap ? ({ "--nacci-flow-gap": gap } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
