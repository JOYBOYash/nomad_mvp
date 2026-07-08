import React, { createContext, useContext, useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, CheckCircle, Info, XCircle, ArrowUpRight } from 'lucide-react';

export interface PopupConfig {
  title: string;
  message: string;
  type?: 'warning' | 'error' | 'success' | 'info';
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  customAction?: {
    text: string;
    onClick?: () => void;
    href?: string;
  };
}

interface PopupContextType {
  showPopup: (config: PopupConfig) => void;
  hidePopup: () => void;
}

const PopupContext = createContext<PopupContextType | undefined>(undefined);

export function PopupProvider({ children }: { children: ReactNode }) {
  const [popup, setPopup] = useState<PopupConfig | null>(null);

  const showPopup = (config: PopupConfig) => {
    setPopup(config);
  };

  const hidePopup = () => {
    if (popup?.onCancel) {
      popup.onCancel();
    }
    setPopup(null);
  };

  const handleConfirm = () => {
    if (popup?.onConfirm) {
      popup.onConfirm();
    }
    setPopup(null);
  };

  const getTypeStyles = (type: string = 'info') => {
    switch (type) {
      case 'warning':
        return {
          icon: <AlertTriangle className="text-brand-500 w-5 h-5" />,
          borderColor: 'border-brand-500/20',
          glow: 'shadow-[0_0_60px_rgba(201,255,0,0.04)]',
          badgeBorder: 'border-brand-500/20 text-brand-500',
        };
      case 'error':
        return {
          icon: <XCircle className="text-red-500 w-5 h-5" />,
          borderColor: 'border-red-500/20',
          glow: 'shadow-[0_0_60px_rgba(239,68,68,0.03)]',
          badgeBorder: 'border-red-500/20 text-red-500',
        };
      case 'success':
        return {
          icon: <CheckCircle className="text-brand-500 w-5 h-5" />,
          borderColor: 'border-brand-500/20',
          glow: 'shadow-[0_0_60px_rgba(201,255,0,0.04)]',
          badgeBorder: 'border-brand-500/20 text-brand-500',
        };
      default:
        return {
          icon: <Info className="text-zinc-400 w-5 h-5" />,
          borderColor: 'border-zinc-800',
          glow: 'shadow-[0_0_60px_rgba(255,255,255,0.01)]',
          badgeBorder: 'border-zinc-800 text-zinc-400',
        };
    }
  };

  const styles = popup ? getTypeStyles(popup.type) : null;

  return (
    <PopupContext.Provider value={{ showPopup, hidePopup }}>
      {children}
      <AnimatePresence>
        {popup && styles && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            {/* Backdrop with elegant micro blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={hidePopup}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Popup Container (NOMAD Definitively Polished Theme) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ type: 'spring', damping: 28, stiffness: 400 }}
              className={`relative w-full max-w-sm bg-[#080808] border ${styles.borderColor} rounded-2xl p-6 overflow-hidden z-10 text-center ${styles.glow} flex flex-col items-center shadow-2xl`}
            >
              {/* Glowing Minimal Badge for Type Icon */}
              <div className={`w-12 h-12 flex items-center justify-center rounded-xl border ${styles.badgeBorder} mb-4 relative z-10 bg-black`}>
                {styles.icon}
              </div>

              {/* Heading / Title */}
              <h3 className="text-2xl font-bebas text-white tracking-widest mb-2 leading-none uppercase">
                {popup.title}
              </h3>

              {/* Message */}
              <p className="text-zinc-400 text-sm leading-relaxed mb-6 font-sans max-w-[280px]">
                {popup.message}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 w-full relative z-10">
                {popup.customAction && (
                  popup.customAction.href ? (
                    <a
                      href={popup.customAction.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 bg-brand-500 hover:bg-brand-400 text-black font-bebas text-lg tracking-widest transition-all cursor-pointer rounded-xl flex items-center justify-center gap-2 font-bold shadow-[0_0_15px_rgba(201,255,0,0.1)] active:scale-[0.98]"
                      onClick={() => {
                        if (popup.customAction?.onClick) popup.customAction.onClick();
                        setPopup(null);
                      }}
                    >
                      {popup.customAction.text.toUpperCase()} <ArrowUpRight size={16} />
                    </a>
                  ) : (
                    <button
                      onClick={() => {
                        if (popup.customAction?.onClick) popup.customAction.onClick();
                        setPopup(null);
                      }}
                      className="w-full py-3 bg-brand-500 hover:bg-brand-400 text-black font-bebas text-lg tracking-widest transition-all cursor-pointer rounded-xl font-bold shadow-[0_0_15px_rgba(201,255,0,0.1)] active:scale-[0.98]"
                    >
                      {popup.customAction.text.toUpperCase()}
                    </button>
                  )
                )}

                {popup.confirmText && (
                  <button
                    onClick={handleConfirm}
                    className="w-full py-3 bg-white hover:bg-zinc-200 text-black font-bebas text-lg tracking-widest transition-all cursor-pointer rounded-xl font-bold active:scale-[0.98]"
                  >
                    {popup.confirmText.toUpperCase()}
                  </button>
                )}

                <button
                  onClick={hidePopup}
                  className="w-full py-2.5 border border-zinc-800 hover:bg-zinc-900/40 text-zinc-400 hover:text-white font-display text-xs uppercase tracking-widest transition-all cursor-pointer rounded-xl"
                >
                  {popup.cancelText ? popup.cancelText.toUpperCase() : 'CLOSE'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PopupContext.Provider>
  );
}

export function usePopup() {
  const context = useContext(PopupContext);
  if (context === undefined) {
    throw new Error('usePopup must be used within a PopupProvider');
  }
  return context;
}
