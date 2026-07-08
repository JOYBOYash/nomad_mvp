import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/src/lib/utils";

interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  className?: string;
}

export function Accordion({ items, allowMultiple = false, className }: AccordionProps) {
  const [openIds, setOpenIds] = React.useState<string[]>([]);

  const toggle = (id: string) => {
    if (allowMultiple) {
      setOpenIds(prev =>
        prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
      );
    } else {
      setOpenIds(prev => (prev.includes(id) ? [] : [id]));
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        
        return (
          <div
            key={item.id}
            className="border border-border-primary rounded-2xl bg-surface-primary overflow-hidden transition-all duration-200"
          >
            <button
              onClick={() => toggle(item.id)}
              className="flex items-center justify-between w-full p-5 text-left text-sm font-medium text-text-primary hover:bg-surface-secondary/40 transition-colors cursor-pointer"
            >
              <span>{item.title}</span>
              <ChevronDown
                size={18}
                className={cn("text-text-muted transition-transform duration-300", isOpen && "rotate-180 text-brand-primary")}
              />
            </button>
            
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: "auto" }}
                  exit={{ height: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                >
                  <div className="p-5 pt-0 text-sm text-text-secondary border-t border-border-primary/40 leading-relaxed bg-bg-secondary/20">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
