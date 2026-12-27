import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AppIcon } from '../components/AppIcon.tsx';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  icon?: string;
}

type ToastType = 'success' | 'error' | 'info';

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  toast: (message: string, type?: ToastType) => void;
}

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const [toastState, setToastState] = useState<{ message: string; type: ToastType } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    setConfirmState(options);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const handleCloseConfirm = (result: boolean) => {
    setConfirmState(null);
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  };

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    setToastState({ message, type });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastState(null);
    }, 3200);
  }, []);

  const isDanger = confirmState?.tone === 'danger';

  return (
    <DialogContext.Provider value={{ confirm, toast }}>
      {children}

      {/* Floating Toast Notification */}
      {toastState && (
        <div className="fixed top-[72px] left-0 right-0 z-[70] flex justify-center px-4 pointer-events-none">
          <div
            role="status"
            className={`pointer-events-auto max-w-sm w-full px-4 py-3 rounded-[14px] shadow-monex-card dark:shadow-monex-dark border flex items-center gap-2.5 text-xs font-semibold transition-all ${
              toastState.type === 'error'
                ? 'bg-[#FFF5F5] dark:bg-[#2C1618] border-[#EF4E4E]/30 text-[#EF4E4E]'
                : toastState.type === 'success'
                ? 'bg-[#0F1B26] dark:bg-white border-[#242D35] dark:border-[#DCDFE3] text-white dark:text-[#242D35]'
                : 'bg-white dark:bg-[#182634] border-[#DCDFE3] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7]'
            }`}
          >
            <AppIcon
              name={
                toastState.type === 'error'
                  ? 'error'
                  : toastState.type === 'success'
                  ? 'check_circle'
                  : 'info'
              }
              size={18}
              className={toastState.type === 'success' ? 'text-[#2FDAFF] dark:text-[#0E33F3]' : ''}
            />
            <span className="flex-1 leading-snug">{toastState.message}</span>
            <button
              type="button"
              onClick={() => setToastState(null)}
              className="opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <AppIcon name="close" size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[60] bg-[#0F1B26]/60 backdrop-blur-[3px] flex items-center justify-center p-5"
          onClick={() => handleCloseConfirm(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            className="w-full max-w-xs bg-white dark:bg-[#0F1B26] rounded-[24px] shadow-monex-card dark:shadow-monex-dark border border-[#DCDFE3] dark:border-[#3E4C59] p-5 flex flex-col items-center text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`w-12 h-12 rounded-[14px] flex items-center justify-center mb-3.5 ${
                isDanger
                  ? 'bg-[#EF4E4E]/15 text-[#EF4E4E]'
                  : 'bg-[#0E33F3]/12 dark:bg-[#0E33F3]/25 text-[#0E33F3] dark:text-[#2FDAFF]'
              }`}
            >
              <AppIcon name={confirmState.icon || (isDanger ? 'delete_forever' : 'help')} size={22} />
            </div>

            <h3
              id="confirm-dialog-title"
              className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7]"
            >
              {confirmState.title}
            </h3>
            <p
              id="confirm-dialog-message"
              className="text-[13px] text-[#6B7580] dark:text-[#B0B8BF] mt-1.5 leading-relaxed whitespace-pre-line"
            >
              {confirmState.message}
            </p>

            <div className="w-full grid grid-cols-2 gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => handleCloseConfirm(false)}
                className="h-11 rounded-[14px] bg-[#F5F6F7] dark:bg-[#242D35] hover:bg-[#EBEEF0] dark:hover:bg-[#32414F] text-[#242D35] dark:text-[#F5F6F7] border border-[#DCDFE3] dark:border-[#3E4C59] text-[13px] font-semibold transition-colors active:scale-[0.98]"
              >
                {confirmState.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleCloseConfirm(true)}
                className={`h-11 rounded-[14px] text-[13px] font-semibold shadow-sm transition-all active:scale-[0.98] ${
                  isDanger
                    ? 'bg-[#EF4E4E] text-white hover:brightness-95'
                    : 'bg-monex-cta text-white shadow-monex-brand'
                }`}
              >
                {confirmState.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
};

export const useDialog = () => {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return ctx;
};
