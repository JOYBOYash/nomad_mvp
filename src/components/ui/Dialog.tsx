import * as React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/src/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export function Modal({ isOpen, onClose, title, children, className, size = "md" }: ModalProps) {
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const sizes = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl"
  };

  return (
    <AnimatePresence>
      {isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Content Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className={cn(
                "relative w-full bg-surface-primary border border-border-primary rounded-3xl shadow-2xl p-6 overflow-hidden z-10",
                sizes[size],
                className
              )}
            >
              <div className="flex items-center justify-between mb-4 border-b border-border-primary pb-3">
                {title ? (
                  <h3 className="text-xl font-bold tracking-wide text-text-primary uppercase">{title}</h3>
                ) : (
                  <div />
                )}
                <button
                  onClick={onClose}
                  className="p-1 rounded-full text-text-muted hover:bg-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="max-h-[75vh] overflow-y-auto pr-1">
                {children}
              </div>
            </motion.div>
          </div>,
          document.body
        )}
    </AnimatePresence>
  );
}

// Reusable Drawer / Bottom Sheet component for detail overlays on tablets/mobiles
export function Drawer({ isOpen, onClose, title, children, className, position = "right" }: ModalProps & { position?: "left" | "right" | "bottom" }) {
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const directionStyles = {
    right: "top-0 right-0 h-full w-full max-w-md border-l",
    left: "top-0 left-0 h-full w-full max-w-md border-r",
    bottom: "bottom-0 left-0 right-0 h-auto max-h-[85vh] w-full border-t rounded-t-3xl"
  };

  const animationVariants = {
    right: { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } },
    left: { initial: { x: "-100%" }, animate: { x: 0 }, exit: { x: "-100%" } },
    bottom: { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
  };

  return (
    <AnimatePresence>
      {isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Slide-out Drawer Panel */}
            <motion.div
              variants={animationVariants[position]}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
              className={cn(
                "relative bg-surface-primary border-border-primary shadow-2xl flex flex-col z-10",
                directionStyles[position],
                className
              )}
            >
              <div className="flex items-center justify-between p-6 border-b border-border-primary">
                {title ? (
                  <h3 className="text-lg font-bold tracking-wide text-text-primary uppercase">{title}</h3>
                ) : (
                  <div />
                )}
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-full text-text-muted hover:bg-surface-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                {children}
              </div>
            </motion.div>
          </div>,
          document.body
        )}
    </AnimatePresence>
  );
}
