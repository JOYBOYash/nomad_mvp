import * as React from "react";
import { cn } from "@/src/lib/utils";

// Reusable Spinner Component
export function Spinner({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: "w-4 h-4 border-2",
    md: "w-8 h-8 border-3",
    lg: "w-12 h-12 border-4"
  };
  return (
    <div
      className={cn(
        "animate-spin rounded-full border-t-brand-primary border-r-transparent border-b-transparent border-l-transparent",
        sizes[size],
        className
      )}
    />
  );
}

// Reusable Progress bar Component
export function Progress({ value = 0, max = 100, className }: { value?: number; max?: number; className?: string }) {
  const percent = Math.min(Math.max((value / max) * 100, 0), 100);
  return (
    <div className={cn("h-2 w-full bg-surface-secondary rounded-full overflow-hidden border border-border-primary", className)}>
      <div
        className="h-full bg-brand-primary transition-all duration-500 ease-out"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

// Reusable Empty State Component
export function EmptyState({ title, description, icon: Icon, className }: { title: string; description?: string; icon?: React.ComponentType<any>; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-8 text-center bg-surface-primary border border-dashed border-border-primary rounded-2xl min-h-[220px]", className)}>
      {Icon && <Icon className="w-12 h-12 text-text-muted mb-4 stroke-[1.5]" />}
      <h3 className="text-lg font-medium text-text-primary uppercase tracking-wide">{title}</h3>
      {description && <p className="text-sm text-text-secondary mt-1 max-w-sm mx-auto">{description}</p>}
    </div>
  );
}

// Reusable Error State Component
export function ErrorState({ message, retry, className }: { message: string; retry?: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-8 text-center bg-bg-secondary border border-state-danger/20 rounded-2xl min-h-[200px]", className)}>
      <div className="w-12 h-12 rounded-full bg-state-danger/10 flex items-center justify-center text-state-danger mb-4">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-text-primary uppercase">Operation Failed</h3>
      <p className="text-sm text-text-secondary mt-1 mb-4 max-w-md">{message}</p>
      {retry && (
        <button
          onClick={retry}
          className="px-5 py-2.5 rounded-full bg-surface-secondary text-text-primary hover:bg-surface-elevated transition-colors text-sm font-medium border border-border-primary"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

// Reusable Loading State Component
export function LoadingState({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-12 text-center min-h-[300px]", className)}>
      <Spinner size="lg" className="mb-4" />
      <span className="text-sm text-text-secondary tracking-widest uppercase animate-pulse">Loading Workspace...</span>
    </div>
  );
}
