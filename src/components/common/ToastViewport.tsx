import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useITSM } from '../../context/ITSMContext';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { ToastVariant } from '../../types/itsm';
import { ENTERPRISE_EASE } from './MotionPrimitives';

const VARIANT_STYLES: Record<ToastVariant, { border: string; iconColor: string; label: string; Icon: React.FC<{ className?: string }> }> = {
  success: {
    border: 'border-emerald-700/80',
    iconColor: 'text-emerald-400',
    label: 'SUCCESS',
    Icon: CheckCircle2
  },
  error: {
    border: 'border-rose-700/80',
    iconColor: 'text-rose-400',
    label: 'ERROR',
    Icon: XCircle
  },
  warning: {
    border: 'border-amber-700/80',
    iconColor: 'text-amber-400',
    label: 'NOTICE',
    Icon: AlertTriangle
  },
  info: {
    border: 'border-sky-700/80',
    iconColor: 'text-sky-400',
    label: 'UPDATED',
    Icon: Info
  }
};

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useITSM();

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-16 left-3 right-3 sm:left-auto sm:right-4 md:bottom-12 z-50 sm:w-full sm:max-w-sm space-y-2 pointer-events-none font-sans text-xs"
    >
      <AnimatePresence initial={false}>
        {toasts.map(toast => {
          const cfg = VARIANT_STYLES[toast.variant];
          const Icon = cfg.Icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto rounded-xl border ${cfg.border} bg-neutral-950/95 backdrop-blur-md shadow-2xl p-3.5 flex items-start gap-3`}
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${cfg.iconColor}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-semibold tracking-wider ${cfg.iconColor}`}>
                    {cfg.label}
                  </span>
                  <span className="text-[10px] text-neutral-500 tabular-nums">
                    {new Date(toast.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <div className="text-neutral-100 font-semibold mt-0.5 truncate">
                  {toast.title}
                </div>
                {toast.description && (
                  <div className="text-[11px] text-neutral-400 mt-0.5 break-words">
                    {toast.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-neutral-500 hover:text-neutral-200 p-0.5 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
