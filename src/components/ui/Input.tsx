import * as React from "react";
import { cn } from "@/src/lib/utils";

// Reusable Input Component
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-border-primary bg-bg-secondary px-4 py-2 text-sm text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

// Reusable TextArea Component
export const TextArea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[100px] w-full rounded-xl border border-border-primary bg-bg-secondary px-4 py-3 text-sm text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary disabled:cursor-not-allowed disabled:opacity-50 resize-y",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
TextArea.displayName = "TextArea";

// Reusable Select Component
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }>(
  ({ className, options, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          className={cn(
            "flex h-11 w-full appearance-none rounded-xl border border-border-primary bg-bg-secondary px-4 py-2 pr-10 text-sm text-text-primary transition-all focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
            className
          )}
          ref={ref}
          {...props}
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value} className="bg-bg-secondary text-text-primary">
              {opt.label}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-text-muted">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    );
  }
);
Select.displayName = "Select";

// Reusable Checkbox Component
export const Checkbox = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { label?: string }>(
  ({ className, label, ...props }, ref) => {
    return (
      <label className="flex items-center space-x-3 cursor-pointer select-none">
        <input
          type="checkbox"
          className={cn(
            "h-5 w-5 rounded border border-border-primary bg-bg-secondary text-brand-primary focus:ring-brand-primary transition-all cursor-pointer accent-brand-primary",
            className
          )}
          ref={ref}
          {...props}
        />
        {label && <span className="text-sm text-text-secondary">{label}</span>}
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";

// Reusable Radio Component
export const Radio = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { label?: string }>(
  ({ className, label, ...props }, ref) => {
    return (
      <label className="flex items-center space-x-3 cursor-pointer select-none">
        <input
          type="radio"
          className={cn(
            "h-5 w-5 border border-border-primary bg-bg-secondary text-brand-primary focus:ring-brand-primary transition-all cursor-pointer accent-brand-primary",
            className
          )}
          ref={ref}
          {...props}
        />
        {label && <span className="text-sm text-text-secondary">{label}</span>}
      </label>
    );
  }
);
Radio.displayName = "Radio";

// Reusable Toggle Component
export const Toggle = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { label?: string, checked?: boolean, onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void }>(
  ({ className, label, checked, onChange, ...props }, ref) => {
    return (
      <label className="flex items-center space-x-3 cursor-pointer select-none">
        <div className="relative">
          <input
            type="checkbox"
            className="sr-only"
            checked={checked}
            onChange={onChange}
            ref={ref}
            {...props}
          />
          <div className={cn(
            "w-11 h-6 rounded-full transition-colors",
            checked ? "bg-brand-primary" : "bg-surface-secondary border border-border-primary"
          )}></div>
          <div className={cn(
            "absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform",
            checked ? "translate-x-5 bg-black" : "translate-x-0"
          )}></div>
        </div>
        {label && <span className="text-sm text-text-secondary">{label}</span>}
      </label>
    );
  }
);
Toggle.displayName = "Toggle";
