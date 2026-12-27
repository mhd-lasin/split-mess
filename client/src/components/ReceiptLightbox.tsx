import React, { useState } from 'react';
import { Expense } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useDialog } from '../context/DialogContext.tsx';
import { getInitials } from '../lib/format.ts';
import { AppIcon } from './AppIcon.tsx';

interface ReceiptLightboxProps {
  expense: Expense | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onEdit?: (expense: Expense) => void;
}

export const ReceiptLightbox: React.FC<ReceiptLightboxProps> = ({
  expense,
  onClose,
  onDelete,
  onEdit,
}) => {
  const { user } = useAuth();
  const { confirm } = useDialog();
  const [isExporting, setIsExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(true);

  if (!expense) return null;

  const canModify = user?.role === 'admin' || user?.id === expense.payerId;

  const formattedDate = (() => {
    try {
      const d = new Date(expense.expenseDate);
      if (isNaN(d.getTime())) return expense.expenseDate;
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return expense.expenseDate;
    }
  })();

  const handleExport = () => {
    setIsExporting(true);
    try {
      const a = document.createElement('a');
      if (expense.receiptUrl) {
        a.href = expense.receiptUrl;
        a.download = `receipt-${expense.id.slice(0, 8)}.jpg`;
      } else {
        const slipText = [
          `SPLIT MESS — EXPENSE SLIP #${expense.id.slice(0, 8)}`,
          `Date: ${expense.expenseDate}`,
          `Pool: ${expense.poolName} (${expense.poolCode})`,
          `Paid By: ${expense.payerName}`,
          `Description: ${expense.description}`,
          `Total: AED ${expense.amountAed}`,
        ].join('\n');
        const blob = new Blob([slipText], { type: 'text/plain;charset=utf-8' });
        a.href = URL.createObjectURL(blob);
        a.download = `expense-slip-${expense.id.slice(0, 8)}.txt`;
      }
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setExported(true);
      setTimeout(() => setExported(false), 2000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F1B26]/65 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[430px] max-h-[90vh] bg-[#F5F6F7] dark:bg-[#242D35] rounded-t-[28px] shadow-2xl flex flex-col border-t border-white/70 dark:border-[#3E4C59] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header */}
        <div className="pt-3 pb-3 px-5 flex flex-col items-center border-b border-[#DCDFE3]/70 dark:border-[#3E4C59]/70 bg-white dark:bg-[#0F1B26] rounded-t-[28px] shrink-0">
          <div className="w-10 h-1 bg-[#DCDFE3] dark:bg-[#3E4C59] rounded-full mb-2.5" />
          <div className="w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                Expense Slip
              </h2>
              <span className="text-[11px] font-semibold text-[#0E33F3] dark:text-[#2FDAFF] bg-[#0E33F3]/10 dark:bg-[#0E33F3]/25 px-2.5 py-0.5 rounded-full font-mono">
                #{expense.id.slice(0, 6).toUpperCase()}
              </span>
            </div>
            <button
              aria-label="Close modal"
              onClick={onClose}
              className="w-8 h-8 rounded-full border border-[#B0B8BF]/70 dark:border-[#3E4C59] text-[#6B7580] dark:text-[#B0B8BF] flex items-center justify-center hover:bg-[#EBEEF0] dark:hover:bg-[#242D35] transition"
            >
              <AppIcon name="close" size={17} />
            </button>
          </div>
        </div>

        {/* Scrollable Digital Receipt Body */}
        <div className="overflow-y-auto no-scrollbar px-5 pt-4 pb-24 space-y-4">
          <div className="relative bg-white dark:bg-[#0F1B26] rounded-[20px] shadow-monex-card dark:shadow-monex-dark border border-[#EBEEF0] dark:border-[#32414F] overflow-hidden">
            {/* Top Signature Brand Gradient Accent */}
            <div className="h-1.5 w-full bg-monex-gradient" />

            <div className="p-5 pb-4">
              <div className="flex items-center justify-between mb-3">
                <div className="inline-flex items-center gap-1.5 bg-[#0E33F3]/10 dark:bg-[#0E33F3]/25 text-[#0E33F3] dark:text-[#2FDAFF] px-2.5 py-1 rounded-[10px] text-[11px] font-semibold">
                  <span>{expense.poolName}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#12B76A] bg-[#12B76A]/10 px-2.5 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                  Verified
                </span>
              </div>

              <div className="text-center my-4">
                <div className="text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF]">
                  {expense.description}
                </div>
                <div className="text-[30px] font-bold text-[#242D35] dark:text-[#F5F6F7] tracking-tight mt-1.5 flex items-baseline justify-center gap-1.5 tabular-nums">
                  <span className="text-[16px] font-semibold text-[#6B7580] dark:text-[#9BA1A8]">
                    AED
                  </span>
                  <span>{expense.amountAed}</span>
                </div>
                <div className="text-[11.5px] text-[#9BA1A8] mt-1">
                  Exact integer fils ledger entry
                </div>
              </div>

              {/* Dashed Perforation Divider */}
              <div className="my-4 relative flex items-center justify-center">
                <div className="w-full border-t border-dashed border-[#DCDFE3] dark:border-[#3E4C59]" />
                <div className="absolute -left-7 w-4 h-4 bg-[#F5F6F7] dark:bg-[#242D35] rounded-full" />
                <div className="absolute -right-7 w-4 h-4 bg-[#F5F6F7] dark:bg-[#242D35] rounded-full" />
                <span className="absolute bg-white dark:bg-[#0F1B26] px-2.5 text-[10px] font-semibold text-[#9BA1A8] uppercase tracking-wider">
                  Slip Details
                </span>
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="flex items-center justify-between py-1 border-b border-[#F5F6F7] dark:border-[#242D35]">
                  <span className="text-[#6B7580] dark:text-[#9BA1A8]">Date</span>
                  <span className="font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
                    {formattedDate}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-[#F5F6F7] dark:border-[#242D35]">
                  <span className="text-[#6B7580] dark:text-[#9BA1A8]">Paid By</span>
                  <div className="flex items-center gap-2 font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                    <span className="w-6 h-6 rounded-full bg-[#0E33F3] text-white text-[10px] flex items-center justify-center font-semibold">
                      {getInitials(expense.payerName)}
                    </span>
                    <span>{expense.payerName}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-[#6B7580] dark:text-[#9BA1A8]">Expense Pool</span>
                  <span className="font-semibold text-[#242D35] dark:text-[#F5F6F7] font-mono">
                    {expense.poolCode}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {expense.receiptUrl && (
            <div className="bg-white dark:bg-[#0F1B26] rounded-[20px] border border-[#EBEEF0] dark:border-[#32414F] shadow-monex-card-sm dark:shadow-monex-dark p-4">
              <button
                type="button"
                onClick={() => setShowImagePreview(!showImagePreview)}
                className="w-full flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] flex items-center justify-center">
                    <AppIcon name="photo_camera" size={19} />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                      Physical Receipt Scan
                    </div>
                    <div className="text-[12px] text-[#6B7580] dark:text-[#9BA1A8]">
                      {showImagePreview ? 'Tap to collapse' : 'Tap to view scan'}
                    </div>
                  </div>
                </div>
                <AppIcon
                  name="expand_more"
                  size={19}
                  className={`text-[#0E33F3] dark:text-[#2FDAFF] transition-transform ${
                    showImagePreview ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showImagePreview && (
                <div className="mt-3 pt-3 border-t border-[#EBEEF0] dark:border-[#242D35] rounded-[14px] overflow-hidden max-h-60 flex items-center justify-center bg-[#F5F6F7] dark:bg-[#242D35]">
                  <img
                    src={expense.receiptUrl}
                    alt="Receipt Scan"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Row */}
        <div className="absolute bottom-0 inset-x-0 bg-white/90 dark:bg-[#0F1B26]/95 backdrop-blur-md border-t border-[#DCDFE3]/70 dark:border-[#3E4C59]/70 p-4 px-5 z-50">
          <div className="grid grid-cols-3 gap-2.5">
            {canModify && onEdit ? (
              <button
                type="button"
                onClick={() => {
                  onEdit(expense);
                  onClose();
                }}
                className="flex items-center justify-center gap-1.5 h-11 px-3 rounded-[14px] border border-[#B0B8BF] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] font-semibold text-[13px] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-[0.98] transition"
              >
                <AppIcon name="edit" size={15} />
                <span>Edit</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-1.5 h-11 px-3 rounded-[14px] border border-[#B0B8BF] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] font-semibold text-[13px] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-[0.98] transition"
            >
              <AppIcon name={exported ? 'check' : 'file_download'} size={15} />
              <span>{isExporting ? '...' : exported ? 'Saved' : 'Export'}</span>
            </button>

            {canModify && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  const confirmed = await confirm({
                    title: 'Delete Expense Slip?',
                    message: `Remove "${expense.description}" (AED ${expense.amountAed}) from this cycle? This cannot be undone.`,
                    confirmLabel: 'Delete',
                    cancelLabel: 'Keep It',
                    tone: 'danger',
                    icon: 'delete_forever',
                  });
                  if (confirmed) {
                    onDelete(expense.id);
                    onClose();
                  }
                }}
                className="flex items-center justify-center gap-1.5 h-11 px-3 rounded-[14px] border border-[#EF4E4E]/30 bg-[#EF4E4E]/10 text-[#EF4E4E] font-semibold text-[13px] hover:bg-[#EF4E4E]/20 active:scale-[0.98] transition"
              >
                <AppIcon name="delete" size={15} />
                <span>Delete</span>
              </button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
