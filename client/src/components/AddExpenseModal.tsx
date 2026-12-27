import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { Expense, ExpensePool, api, User } from '../lib/api.ts';
import { getInitials } from '../lib/format.ts';
import { AppIcon } from './AppIcon.tsx';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  pools: ExpensePool[];
  onExpenseAdded: () => void;
  expenseToEdit?: Expense | null;
}

const POOL_ICON: Record<string, string> = {
  MESS: 'shopping_basket',
  GAS: 'local_fire_department',
  WATER: 'water_drop',
  MAINTENANCE: 'build',
};

const WEEK_DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fri', 'Sa', 'Su'];

const toLocalIso = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  pools,
  onExpenseAdded,
  expenseToEdit,
}) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const payerMenuRef = useRef<HTMLDivElement>(null);

  const [poolCode, setPoolCode] = useState<string>('MESS');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [date, setDate] = useState<string>(toLocalIso(new Date()));
  const [payerId, setPayerId] = useState<string>(user?.id || '');
  const [isPayerMenuOpen, setIsPayerMenuOpen] = useState<boolean>(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  useEffect(() => {
    if (!isPayerMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (payerMenuRef.current && !payerMenuRef.current.contains(event.target as Node)) {
        setIsPayerMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPayerMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPayerMenuOpen]);

  useEffect(() => {
    if (isOpen) {
      setIsPayerMenuOpen(false);
      if (expenseToEdit) {
        setPoolCode(expenseToEdit.poolCode || 'MESS');
        setAmount(expenseToEdit.amountAed || '');
        setDescription(expenseToEdit.description || '');
        setDate(
          expenseToEdit.expenseDate
            ? expenseToEdit.expenseDate.split('T')[0]
            : toLocalIso(new Date())
        );
        setPayerId(expenseToEdit.payerId || user?.id || '');
        setReceiptFile(null);
        setError(null);
      } else {
        setPoolCode('MESS');
        setAmount('');
        setDescription('');
        setDate(toLocalIso(new Date()));
        setPayerId(user?.id || '');
        setReceiptFile(null);
        setError(null);
      }
    }
  }, [isOpen, expenseToEdit, user]);

  useEffect(() => {
    if (isOpen && user?.role === 'admin') {
      api.auth
        .getUsers()
        .then((res) => {
          if (res.users && res.users.length > 0) {
            setAllUsers(res.users);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, user?.role]);

  // Build Mon-Sun week strip around the selected date (matches Figma 02-06_add expense date picker!)
  const { weekDates, monthTitle } = useMemo(() => {
    const parsed = date ? new Date(`${date}T12:00:00`) : new Date();
    const base = isNaN(parsed.getTime()) ? new Date() : parsed;
    const dayOfWeek = (base.getDay() + 6) % 7; // Monday = 0
    const monday = new Date(base);
    monday.setDate(base.getDate() - dayOfWeek);

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        iso: toLocalIso(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === base.getMonth(),
      };
    });

    const label = base.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return { weekDates: days, monthTitle: label.replace(' ', ' - ') };
  }, [date]);

  const shiftWeek = (deltaDays: number) => {
    const base = date ? new Date(`${date}T12:00:00`) : new Date();
    const next = isNaN(base.getTime()) ? new Date() : base;
    next.setDate(next.getDate() + deltaDays);
    setDate(toLocalIso(next));
  };

  if (!isOpen) return null;

  const selectedPool =
    pools.find((p) => p.code.toUpperCase() === poolCode.toUpperCase()) ||
    pools[0] || { id: '', code: 'MESS', name: 'Mess' };

  const numericAmount = parseFloat(amount) || 0;
  const enrolledMembers = selectedPool?.members || [];
  const enrolledCount = enrolledMembers.length || selectedPool?.enrolledCount || 0;
  const perPersonShare = enrolledCount > 0 ? (numericAmount / enrolledCount).toFixed(2) : '0.00';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setReceiptFile(file);
      if (!description.trim()) {
        setDescription('Supermarket Receipt');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPool.id) {
      setError('Please select a valid expense pool.');
      return;
    }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!description.trim()) {
      setError('Please enter a merchant or description.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('poolId', selectedPool.id);
      formData.append('amountAed', amount);
      formData.append('description', description.trim());
      formData.append('expenseDate', date);
      formData.append('payerId', payerId || user?.id || '');
      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      if (expenseToEdit) {
        await api.expenses.update(expenseToEdit.id, formData);
      } else {
        await api.expenses.create(formData);
      }
      onExpenseAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save expense.');
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = user?.role === 'admin';
  const activePayer = (isAdmin ? allUsers.find((u) => u.id === payerId) : user) || user;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1B26]/60 backdrop-blur-[3px] flex items-end justify-center"
      onClick={onClose}
    >
      <article
        className="relative w-full max-w-[430px] max-h-[94vh] bg-[#F5F6F7] dark:bg-[#242D35] rounded-t-[28px] shadow-[0_-12px_40px_-8px_rgba(15,27,38,0.35)] border-t border-white/80 dark:border-[#3E4C59] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Navigation matching Figma 02-06_add expense */}
        <header className="px-5 pt-4 pb-3.5 bg-white/85 dark:bg-[#0F1B26]/90 backdrop-blur-md border-b border-[#DCDFE3]/60 dark:border-[#3E4C59]/60 flex items-center justify-between shrink-0">
          <button
            aria-label="Cancel expense"
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full border border-[#B0B8BF]/80 dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] flex items-center justify-center hover:bg-[#EBEEF0] dark:hover:bg-[#242D35] active:scale-95 transition-all"
          >
            <AppIcon name="chevron_left" size={18} />
          </button>

          <h2 className="text-[18px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tracking-[0.01em]">
            {expenseToEdit ? 'Update Expense' : 'Add Expense'}
          </h2>

          <div className="w-8" />
        </header>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="px-5 pt-5 pb-28 overflow-y-auto no-scrollbar space-y-5">
            {error && (
              <div className="px-4 py-3 rounded-[14px] bg-[#EF4E4E]/10 border border-[#EF4E4E]/25 text-[#EF4E4E] text-xs font-semibold flex items-center gap-2">
                <AppIcon name="error" size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Signature Figma Elevated Date Picker Card */}
            <section className="bg-white dark:bg-[#0F1B26] rounded-[24px] p-4 shadow-monex-card dark:shadow-monex-dark">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  aria-label="Previous week"
                  onClick={() => shiftWeek(-7)}
                  className="w-8 h-8 rounded-[10px] border border-[#B0B8BF]/70 dark:border-[#3E4C59] flex items-center justify-center text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-95 transition-all"
                >
                  <AppIcon name="chevron_left" size={18} />
                </button>

                <label className="relative flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-[8px] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] transition-colors">
                  <span className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                    {monthTitle}
                  </span>
                  <input
                    id="expense-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    aria-label="Select date"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  aria-label="Next week"
                  onClick={() => shiftWeek(7)}
                  className="w-8 h-8 rounded-[10px] border border-[#B0B8BF]/70 dark:border-[#3E4C59] flex items-center justify-center text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-95 transition-all"
                >
                  <AppIcon name="chevron_right" size={17} />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {WEEK_DAYS.map((day) => (
                  <span
                    key={day}
                    className="text-[12px] font-semibold text-[#242D35] dark:text-[#B0B8BF] py-1"
                  >
                    {day}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {weekDates.map((item) => {
                  const isSelected = item.iso === date;
                  return (
                    <button
                      key={item.iso}
                      type="button"
                      onClick={() => setDate(item.iso)}
                      className={`h-9 rounded-[12px] text-[14px] tabular-nums flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-[#0E33F3] text-white font-semibold shadow-[0_4px_12px_rgba(14,51,243,0.32)]'
                          : item.inMonth
                          ? 'text-[#242D35] dark:text-[#F5F6F7] font-normal hover:bg-[#F5F6F7] dark:hover:bg-[#242D35]'
                          : 'text-[#B0B8BF] dark:text-[#6B7580] font-normal'
                      }`}
                    >
                      {item.dayNum}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Expense Title Input (exact Figma form field style) */}
            <section className="space-y-2.5">
              <label
                htmlFor="expense-desc"
                className="block text-[15px] font-semibold text-[#9BA1A8] dark:text-[#B0B8BF]"
              >
                Expense Title
              </label>
              <input
                id="expense-desc"
                type="text"
                placeholder="e.g. Carrefour Groceries, Gas Refill"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="monex-input w-full h-12 px-4 bg-white dark:bg-[#0F1B26] text-[15px]"
              />
            </section>

            {/* Amount Input with AED Suffix */}
            <section className="space-y-2.5">
              <label
                htmlFor="expense-amount"
                className="block text-[15px] font-semibold text-[#9BA1A8] dark:text-[#B0B8BF]"
              >
                Amount
              </label>
              <div className="relative flex items-center">
                <input
                  id="expense-amount"
                  aria-label="Total amount in AED"
                  inputMode="decimal"
                  type="text"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="monex-input w-full h-12 pl-4 pr-14 bg-white dark:bg-[#0F1B26] text-[16px] font-semibold tabular-nums"
                />
                <span className="absolute right-4 text-[14px] font-semibold text-[#9BA1A8] pointer-events-none">
                  AED
                </span>
              </div>
            </section>

            {/* Expense Pool 4-Column Grid + Full-Width Receipt Attachment (Zero Horizontal Scroll) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-[#9BA1A8] dark:text-[#B0B8BF]">
                  Expense Pool
                </span>
                <span className="text-[12px] font-medium text-[#6B7580] dark:text-[#9BA1A8]">
                  {enrolledCount}-way equal split
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {pools.map((pool) => {
                  const code = pool.code.toUpperCase();
                  const isSelected = poolCode.toUpperCase() === code;
                  const icon = POOL_ICON[code] || 'shopping_basket';
                  const shortName =
                    code === 'MESS'
                      ? 'Mess'
                      : code === 'GAS'
                      ? 'Gas'
                      : code === 'WATER'
                      ? 'Water'
                      : code === 'MAINTENANCE'
                      ? 'Maint'
                      : pool.name.split('/')[0].split(' ')[0];

                  return (
                    <button
                      key={pool.id}
                      type="button"
                      onClick={() => setPoolCode(pool.code)}
                      className={`pool-btn min-w-0 px-2 py-3 rounded-[16px] flex flex-col items-center justify-center gap-1 text-center transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-monex-gradient text-white shadow-monex-brand'
                          : 'bg-white dark:bg-[#0F1B26] text-[#242D35] dark:text-[#F5F6F7] shadow-monex-card-sm dark:shadow-monex-dark border border-[#EBEEF0] dark:border-[#32414F]'
                      }`}
                    >
                      <AppIcon
                        name={icon}
                        size={18}
                        className={isSelected ? 'text-white' : 'text-[#0E33F3] dark:text-[#2FDAFF]'}
                      />
                      <span className="text-[12px] font-semibold leading-tight truncate w-full">
                        {shortName}
                      </span>
                      <span
                        className={`text-[10px] leading-tight ${
                          isSelected ? 'text-white/85' : 'text-[#6B7580] dark:text-[#9BA1A8]'
                        }`}
                      >
                        {pool.members?.length ?? pool.enrolledCount ?? 0} mates
                      </span>
                    </button>
                  );
                })}
              </div>

              <input
                id="camera-input"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Compact Full-Width Dashed Receipt Attachment Bar */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full px-3.5 py-2.5 rounded-[14px] border border-dashed flex items-center justify-between gap-2.5 transition-all active:scale-[0.99] ${
                  receiptFile
                    ? 'bg-[#12B76A]/10 border-[#12B76A] text-[#12B76A]'
                    : 'bg-[#FAFAFB] dark:bg-[#182634] border-[#B0B8BF] dark:border-[#3E4C59] text-[#6B7580] dark:text-[#B0B8BF] hover:border-[#0E33F3]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                      receiptFile
                        ? 'bg-[#12B76A]/15 text-[#12B76A]'
                        : 'bg-[#EBEEF0] dark:bg-[#242D35] text-[#242D35] dark:text-[#F5F6F7]'
                    }`}
                  >
                    <AppIcon name={receiptFile ? 'verified' : 'add_a_photo'} size={16} />
                  </div>
                  <span className="text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                    {receiptFile ? receiptFile.name : 'Attach Receipt Photo'}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#9BA1A8] shrink-0">
                  {receiptFile ? 'Change' : 'Optional'}
                </span>
              </button>
            </section>

            {/* Paid By Selector & Live Equal Split Summary */}
            <section className="bg-white dark:bg-[#0F1B26] rounded-[20px] p-4 shadow-monex-card-sm dark:shadow-monex-dark border border-[#EBEEF0] dark:border-[#32414F] space-y-3.5">
              <div ref={payerMenuRef} className="relative flex items-center justify-between gap-3">
                <span className="text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF]">
                  Paid By
                </span>

                {isAdmin ? (
                  <div className="relative">
                    <button
                      id="expense-payer"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={isPayerMenuOpen}
                      onClick={() => setIsPayerMenuOpen((prev) => !prev)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-[12px] bg-[#F5F6F7] dark:bg-[#242D35] border border-[#DCDFE3] dark:border-[#3E4C59] text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7]"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#0E33F3] text-white text-[10px] font-semibold flex items-center justify-center">
                        {getInitials(activePayer?.name)}
                      </span>
                      <span className="max-w-[130px] truncate">{activePayer?.name}</span>
                      <AppIcon name="expand_more" size={15} className="text-[#6B7580]" />
                    </button>

                    {isPayerMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Select who paid"
                        className="absolute right-0 bottom-[calc(100%+6px)] z-30 min-w-[210px] bg-white dark:bg-[#182634] rounded-[16px] border border-[#DCDFE3] dark:border-[#3E4C59] shadow-monex-card dark:shadow-monex-dark p-1.5"
                      >
                        <div className="max-h-44 overflow-y-auto no-scrollbar space-y-0.5">
                          {(allUsers.length > 0 ? allUsers : user ? [user] : []).map((u) => {
                            const isSelected = u.id === activePayer?.id;
                            return (
                              <button
                                key={u.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setPayerId(u.id);
                                  setIsPayerMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] text-left transition-colors ${
                                  isSelected
                                    ? 'bg-[#0E33F3]/10 text-[#0E33F3] dark:text-[#2FDAFF]'
                                    : 'text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35]'
                                }`}
                              >
                                <span className="text-xs font-semibold truncate">{u.name}</span>
                                {isSelected && (
                                  <AppIcon name="check" size={15} />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    id="expense-payer"
                    className="flex items-center gap-2 text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7]"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#0E33F3] text-white text-[10px] font-semibold flex items-center justify-center">
                      {getInitials(activePayer?.name)}
                    </span>
                    <span>{activePayer?.name}</span>
                  </div>
                )}
              </div>

              <div className="h-px bg-[#EBEEF0] dark:bg-[#242D35]" />

              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-[#6B7580] dark:text-[#B0B8BF]">
                  Per flatmate ({selectedPool.name})
                </span>
                <span className="text-[16px] font-bold text-[#0E33F3] dark:text-[#2FDAFF] tabular-nums">
                  AED {perPersonShare}
                </span>
              </div>

              {enrolledMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {enrolledMembers.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                        m.id === activePayer?.id
                          ? 'bg-[#0E33F3] text-white'
                          : 'bg-[#EBEEF0] dark:bg-[#242D35] text-[#242D35] dark:text-[#F5F6F7]'
                      }`}
                    >
                      <span>{m.name.split(' ')[0]}</span>
                      <span className="opacity-80 tabular-nums">{perPersonShare}</span>
                    </span>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Sticky Bottom Signature Gradient CTA Footer */}
          <footer className="absolute inset-x-0 bottom-0 bg-white/90 dark:bg-[#0F1B26]/95 backdrop-blur-md px-5 py-4 border-t border-[#DCDFE3]/60 dark:border-[#3E4C59]/60">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-monex-cta text-white font-semibold rounded-[14px] shadow-monex-brand active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-[15px] uppercase tracking-[0.03em] disabled:opacity-50"
            >
              <span>
                {loading
                  ? expenseToEdit
                    ? 'Updating...'
                    : 'Saving...'
                  : expenseToEdit
                  ? `Update Expense · AED ${numericAmount.toFixed(2)}`
                  : `Add Expense${numericAmount > 0 ? ` · AED ${numericAmount.toFixed(2)}` : ''}`}
              </span>
            </button>
          </footer>
        </form>
      </article>
    </div>
  );
};
