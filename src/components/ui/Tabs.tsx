import * as React from "react";
import { cn } from "@/src/lib/utils";
import { motion } from "motion/react";

interface TabOption {
  id: string;
  label: string;
  icon?: React.ComponentType<any>;
}

interface TabsProps {
  tabs: TabOption[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
  variant?: "pills" | "underlined";
}

export function Tabs({ tabs, activeTab, onChange, className, variant = "underlined" }: TabsProps) {
  return (
    <div className={cn("flex space-x-1 border-b border-border-primary overflow-x-auto scrollbar-none", className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative flex items-center space-x-2 px-5 py-3 text-sm font-medium transition-all focus:outline-none whitespace-nowrap cursor-pointer",
              variant === "underlined"
                ? isActive ? "text-brand-primary" : "text-text-secondary hover:text-text-primary"
                : isActive ? "bg-brand-primary text-black rounded-xl" : "text-text-secondary hover:text-text-primary hover:bg-surface-secondary rounded-xl"
            )}
          >
            {Icon && <Icon size={16} />}
            <span>{tab.label}</span>
            {variant === "underlined" && isActive && (
              <motion.div
                layoutId="activeUnderline"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
