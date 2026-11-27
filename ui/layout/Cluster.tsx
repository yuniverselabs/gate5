import type { CSSProperties, ReactNode } from "react";

type ClusterProps = { children: ReactNode; gap?: string; className?: string };

export function Cluster({ children, gap = "var(--nacci-space-3)", className = "" }: ClusterProps) {
  return (
    <div
      className={`nacci-cluster ${className}`.trim()}
      style={{ "--nacci-cluster-gap": gap } as CSSProperties}
    >
      {children}
    </div>
  );
}
