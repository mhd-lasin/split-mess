import React, { useState, useMemo } from 'react';
import { BillingCycle, Expense, ExpensePool } from '../lib/api.ts';
import { ReceiptLightbox } from '../components/ReceiptLightbox.tsx';
import { AppIcon } from '../components/AppIcon.tsx';

interface ExpensesProps {
  expenses: Expense[];
  pools: ExpensePool[];
  cycle?: BillingCycle | null;
  onDeleteExpense: (id: string) => Promise<void>;
  onEditExpense?: (expense: Expense) => void;
}

const POOL_ICON: Record<string, { icon: string; color: string }> = {
  MESS: { icon: 'shopping_basket', color: '#0E33F3' },
  GAS: { icon: 'local_fire_department', color: '#1262FB' },
  WATER: { icon: 'water_drop', color: '#37ABFF' },
  MAINTENANCE: { icon: 'build', color: '#2FDAFF' },
};

const WEEK_DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fri', 'Sa', 'Su'];

const toLocalIso = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const Expenses: React.FC<ExpensesProps> = ({
  expenses,
  pools,
  cycle: _cycle,
  onDeleteExpense,
  onEditExpense,
}) => {
  const [viewTab, setViewTab] = useState<'spends' | 'categories'>('spends');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  const expenseDatesSet = useMemo(() => {
    const s = new Set<string>();
    expenses.forEach((e) => {
      if (e.expenseDate) s.add(e.expenseDate.split('T')[0]);
    });
    return s;
  }, [expenses]);

  const { weekDates, monthTitle } = useMemo(() => {
    const base = weekAnchor;
    const dayOfWeek = (base.getDay() + 6) % 7;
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
  }, [weekAnchor]);

  const shiftWeek = (deltaDays: number) => {
    setWeekAnchor((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + deltaDays);
      return next;
    });
  };

  const getShortPoolLabel = (code: string, name: string) => {
    switch (code.toUpperCase()) {
      case 'MESS':
        return 'Mess';
      case 'GAS':
        return 'Gas';
      case 'WATER':
        return 'Water';
      case 'MAINTENANCE':
        return 'Maintenance';
      default:
        return name.split('/')[0].split(' ')[0];
    }
  };

  const categories = useMemo(() => {
    const counts: Record<string, number> = { all: expenses.length };
    expenses.forEach((e) => {
      const code = e.poolCode.toUpperCase();
      counts[code] = (counts[code] || 0) + 1;
    });
    return [
      { id: 'all', name: 'All', count: counts.all || 0, code: 'ALL' },
      ...pools.map((p) => {
        const code = p.code.toUpperCase();
        return {
          id: code,
          name: getShortPoolLabel(code, p.name),
          count: counts[code] || 0,
          code,
        };
      }),
    ];
  }, [expenses, pools]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((e) => {
      const matchCat =
        activeCategory === 'all' || e.poolCode.toUpperCase() === activeCategory.toUpperCase();
      const matchDate = !selectedDateFilter || (e.expenseDate || '').startsWith(selectedDateFilter);
      const matchSearch =
        !q ||
        e.description.toLowerCase().includes(q) ||
        e.payerName.toLowerCase().includes(q) ||
        e.poolName.toLowerCase().includes(q) ||
        e.poolCode.toLowerCase().includes(q);
      return matchCat && matchDate && matchSearch;
    });
  }, [expenses, activeCategory, selectedDateFilter, searchQuery]);

  const totalFils = filteredExpenses.reduce((acc, e) => acc + (e.amountFils || 0), 0);
  const totalAed = (totalFils / 100).toFixed(2);
  const allCycleFils = expenses.reduce((acc, e) => acc + (e.amountFils || 0), 0);

  const uniqueMembersCount = useMemo(() => {
    const set = new Set<string>();
    pools.forEach((p) => p.members?.forEach((m) => set.add(m.id)));
    return set.size;
  }, [pools]);

  const groupedExpenses = useMemo(() => {
    const groups: Record<string, Expense[]> = {};
    filteredExpenses.forEach((exp) => {
      const d = exp.expenseDate || 'Recent';
      if (!groups[d]) groups[d] = [];
      groups[d].push(exp);
    });
    return groups;
  }, [filteredExpenses]);

  // Pool category breakdown for the Figma "Categories" Semi-Donut Tab
  const categoryBreakdown = useMemo(() => {
    const byCode = new Map<string, number>();
    filteredExpenses.forEach((e) => {
      const code = e.poolCode.toUpperCase();
      byCode.set(code, (byCode.get(code) || 0) + (e.amountFils || 0));
    });

    const baseTotal = Math.max(totalFils, 1);
    const palette = ['#0E33F3', '#1262FB', '#37ABFF', '#2FDAFF'];

    return pools.map((p, idx) => {
      const code = p.code.toUpperCase();
      const fils = byCode.get(code) || 0;
      const pct = totalFils > 0 ? Math.round((fils / baseTotal) * 100) : 0;
      return {
        id: p.id,
        code,
        name: p.name,
        shortName: getShortPoolLabel(code, p.name),
        fils,
        aed: (fils / 100).toFixed(2),
        pct,
        color: POOL_ICON[code]?.color || palette[idx % palette.length],
        icon: POOL_ICON[code]?.icon || 'shopping_basket',
      };
    });
  }, [pools, filteredExpenses, totalFils]);

  const formatDateHeader = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      const today = new Date();
      const isToday =
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear();
      const formatted = date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      return isToday ? `Today · ${formatted}` : formatted;
    } catch {
      return dateStr;
    }
  };

  const hasActiveFilters =
    activeCategory !== 'all' || searchQuery.trim().length > 0 || Boolean(selectedDateFilter);

  // Build SVG semi-circle arc segments matching Figma 02-03_total expense (categories)
  const semiArcRadius = 82;
  const semiArcCirc = Math.PI * semiArcRadius;
  let runningRatio = 0;
  const arcSegments = categoryBreakdown
    .filter((c) => c.fils > 0)
    .map((c) => {
      const ratio = c.fils / Math.max(totalFils, 1);
      const length = Math.max(ratio * semiArcCirc - 4, 4);
      const offset = -(runningRatio * semiArcCirc);
      runningRatio += ratio;
      return { ...c, length, offset };
    });

  return (
    <div className="flex-1 flex flex-col relative w-full pt-[64px] bg-[#F5F6F7] dark:bg-[#242D35] max-w-[430px] mx-auto transition-colors duration-200">
      {/* 1. Upper Canvas: Interactive Week Picker + Concentric Gradient Orb */}
      <div className="px-5 pt-5 pb-6 space-y-6">
        {/* Elevated Date Picker Card matching Figma 02-02 */}
        <section className="bg-white dark:bg-[#0F1B26] rounded-[24px] p-4 shadow-monex-card dark:shadow-monex-dark">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => shiftWeek(-7)}
              className="w-8 h-8 rounded-[10px] border border-[#B0B8BF]/70 dark:border-[#3E4C59] flex items-center justify-center text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-95 transition-all"
            >
              <AppIcon name="chevron_left" size={17} />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                {monthTitle}
              </span>
              {selectedDateFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedDateFilter(null)}
                  className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#0E33F3]/10 dark:bg-[#0E33F3]/25 text-[#0E33F3] dark:text-[#2FDAFF]"
                >
                  All
                </button>
              )}
            </div>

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
              const isSelected = selectedDateFilter === item.iso;
              const hasSlips = expenseDatesSet.has(item.iso);
              return (
                <button
                  key={item.iso}
                  type="button"
                  onClick={() =>
                    setSelectedDateFilter((prev) => (prev === item.iso ? null : item.iso))
                  }
                  className={`relative h-9 rounded-[12px] text-[14px] tabular-nums flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-[#0E33F3] text-white font-semibold shadow-[0_4px_12px_rgba(14,51,243,0.32)]'
                      : item.inMonth
                      ? 'text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35]'
                      : 'text-[#B0B8BF] dark:text-[#6B7580]'
                  }`}
                >
                  <span>{item.dayNum}</span>
                  {hasSlips && (
                    <span
                      className={`w-1 h-1 rounded-full mt-0.5 ${
                        isSelected ? 'bg-white' : 'bg-[#0E33F3] dark:bg-[#2FDAFF]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Signature Concentric Gradient Orb matching Figma 02-02 */}
        <section className="flex flex-col items-center text-center gap-3.5">
          <div className="w-[160px] h-[160px] rounded-full bg-[#EBEEF0] dark:bg-[#1A2530] flex items-center justify-center shadow-[0_8px_28px_rgba(29,58,88,0.08)]">
            <div className="w-[140px] h-[140px] rounded-full bg-[#E1E6EB] dark:bg-[#2D3B48] flex items-center justify-center">
              <div className="w-[120px] h-[120px] rounded-full bg-monex-orb shadow-monex-brand flex flex-col items-center justify-center px-2 text-white">
                <span className="text-[10.5px] font-medium text-white/80 tracking-wider uppercase">
                  AED
                </span>
                <span className="text-[21px] font-semibold tabular-nums leading-tight mt-0.5">
                  {totalAed}
                </span>
              </div>
            </div>
          </div>

          <p className="text-[13.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] max-w-[230px] leading-snug">
            {filteredExpenses.length} {filteredExpenses.length === 1 ? 'slip' : 'slips'} logged
            {uniqueMembersCount > 0 ? ` across ${uniqueMembersCount} flatmates` : ''}
          </p>
        </section>
      </div>

      {/* 2. Elevated Rounded White / Night Bottom Sheet with Spends | Categories Tabs */}
      <div className="flex-1 bg-white dark:bg-[#0F1B26] rounded-t-[24px] px-6 pt-5 pb-28 space-y-5 transition-colors duration-200">
        {/* Figma Tab Bar with 4px #1262FB Active Underline */}
        <div className="grid grid-cols-2 border-b border-[#DCDFE3]/80 dark:border-[#3E4C59]/70">
          <button
            type="button"
            onClick={() => setViewTab('spends')}
            className={`pb-3.5 text-[15px] font-semibold transition-colors relative ${
              viewTab === 'spends'
                ? 'text-[#242D35] dark:text-[#F5F6F7]'
                : 'text-[#9BA1A8] dark:text-[#6B7580]'
            }`}
          >
            Spends
            {viewTab === 'spends' && (
              <span className="absolute inset-x-0 bottom-0 h-[3.5px] rounded-t-full bg-[#1262FB]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setViewTab('categories')}
            className={`pb-3.5 text-[15px] font-semibold transition-colors relative ${
              viewTab === 'categories'
                ? 'text-[#242D35] dark:text-[#F5F6F7]'
                : 'text-[#9BA1A8] dark:text-[#6B7580]'
            }`}
          >
            Categories
            {viewTab === 'categories' && (
              <span className="absolute inset-x-0 bottom-0 h-[3.5px] rounded-t-full bg-[#1262FB]" />
            )}
          </button>
        </div>

        {viewTab === 'categories' ? (
          /* Categories Tab: Semi-Circular Arc Chart + Pool Breakdown matching Figma 02-03 */
          <div className="space-y-6">
            <div className="bg-[#F5F6F7] dark:bg-[#182634] rounded-[20px] p-5 flex flex-col items-center">
              <div className="relative w-[220px] h-[126px] flex items-end justify-center">
                <svg viewBox="0 0 220 120" className="w-[220px] h-[120px] overflow-visible">
                  {/* Background semi-circle track */}
                  <path
                    d="M 28 110 A 82 82 0 0 1 192 110"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="22"
                    strokeLinecap="round"
                    className="text-[#EBEEF0] dark:text-[#242D35]"
                  />
                  {arcSegments.map((seg) => (
                    <path
                      key={seg.id}
                      d="M 28 110 A 82 82 0 0 1 192 110"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="22"
                      strokeLinecap="round"
                      strokeDasharray={`${seg.length} ${semiArcCirc}`}
                      strokeDashoffset={seg.offset}
                    />
                  ))}
                </svg>

                <div className="absolute bottom-1 text-center">
                  <span className="text-[11px] font-medium text-[#6B7580] dark:text-[#B0B8BF] block">
                    Cycle Total
                  </span>
                  <span className="text-[18px] font-bold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
                    AED {(allCycleFils / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                {categoryBreakdown.map((c) => (
                  <div key={c.id} className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="text-[13px] text-[#242D35] dark:text-[#F5F6F7]">
                      {c.shortName}{' '}
                      <span className="text-[#6B7580] dark:text-[#9BA1A8] tabular-nums">
                        {c.pct}%
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Rows */}
            <div className="space-y-4">
              {categoryBreakdown.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.code);
                    setViewTab('spends');
                  }}
                  className="w-full flex items-center justify-between gap-3.5 text-left group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-[44px] h-[44px] rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] flex items-center justify-center shrink-0">
                      <AppIcon name={cat.icon} size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                        {cat.name}
                      </p>
                      <p className="text-[13px] text-[#6B7580] dark:text-[#B0B8BF]">
                        {cat.pct}% of filtered spend
                      </p>
                    </div>
                  </div>
                  <span className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums shrink-0">
                    AED {cat.aed}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Spends Tab: Search + Pool Chips + Grouped Slips */
          <div className="space-y-5">
            <section className="space-y-3">
              <div className="relative">
                <AppIcon name="search" size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9BA1A8]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search merchant, pool, or payer"
                  className="monex-input w-full h-11 pl-10 pr-9 text-[13.5px]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7580] hover:text-[#242D35] dark:hover:text-[#F5F6F7]"
                  >
                    <AppIcon name="close" size={15} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-[10px] text-[12px] font-semibold transition-all active:scale-95 ${
                        isActive
                          ? 'bg-[#0E33F3] text-white shadow-[0_4px_12px_rgba(14,51,243,0.28)]'
                          : 'bg-[#F5F6F7] dark:bg-[#242D35] text-[#242D35] dark:text-[#F5F6F7] border border-[#DCDFE3] dark:border-[#3E4C59]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          isActive ? 'text-white/80' : 'text-[#9BA1A8]'
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {filteredExpenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-5 text-center bg-[#F5F6F7] dark:bg-[#182634] rounded-[20px]">
                <div className="w-11 h-11 rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] flex items-center justify-center text-[#6B7580] dark:text-[#B0B8BF] mb-3">
                  <AppIcon name={hasActiveFilters ? 'search_off' : 'receipt_long'} size={21} />
                </div>
                <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                  {hasActiveFilters ? 'No matching expenses' : 'No expenses logged yet'}
                </h3>
                <p className="text-[12.5px] text-[#6B7580] dark:text-[#B0B8BF] max-w-[240px] mt-1">
                  {hasActiveFilters
                    ? 'Try switching pools, dates, or clearing your search.'
                    : 'Recorded slips for this billing cycle will appear here.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setSearchQuery('');
                      setSelectedDateFilter(null);
                    }}
                    className="mt-4 h-9 px-4 rounded-[12px] bg-[#0E33F3] text-white text-[12px] font-semibold"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(groupedExpenses).map(([dateStr, items]) => {
                  const headerLabel = formatDateHeader(dateStr);
                  const dayTotalFils = items.reduce((acc, i) => acc + (i.amountFils || 0), 0);

                  return (
                    <section key={dateStr} className="expense-group space-y-3.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[12.5px] font-semibold text-[#6B7580] dark:text-[#B0B8BF]">
                          {headerLabel}
                        </span>
                        <span className="text-[12.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
                          AED {(dayTotalFils / 100).toFixed(2)}
                        </span>
                      </div>

                      <div className="space-y-4">
                        {items.map((exp) => {
                          const icon =
                            POOL_ICON[exp.poolCode.toUpperCase()]?.icon || 'shopping_basket';
                          const poolObj = pools.find((p) => p.id === exp.poolId);
                          const memberCount =
                            poolObj?.members?.length ?? poolObj?.enrolledCount ?? 0;
                          const eachShare =
                            memberCount > 0 ? (exp.amountFils / 100 / memberCount).toFixed(2) : null;

                          return (
                            <article
                              key={exp.id}
                              onClick={() => setSelectedExpense(exp)}
                              className="expense-row flex items-center justify-between gap-3.5 cursor-pointer group"
                            >
                              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                <div className="w-[44px] h-[44px] rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] flex items-center justify-center shrink-0">
                                  <AppIcon name={icon} size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                                      {exp.description}
                                    </h3>
                                    {exp.receiptUrl && (
                                      <span title="Receipt attached" className="text-[#0E33F3] dark:text-[#2FDAFF] shrink-0">
                                        <AppIcon name="attach_file" size={13} />
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[13px] text-[#6B7580] dark:text-[#B0B8BF] mt-0.5 truncate">
                                    {exp.payerName} · {exp.poolName}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0 pl-2">
                                <div className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
                                  AED {exp.amountAed}
                                </div>
                                {eachShare && (
                                  <div className="text-[12.5px] text-[#6B7580] dark:text-[#B0B8BF] tabular-nums mt-0.5">
                                    AED {eachShare} /ea
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Receipt Lightbox Bottom Sheet */}
      <ReceiptLightbox
        expense={selectedExpense}
        onClose={() => setSelectedExpense(null)}
        onDelete={onDeleteExpense}
        onEdit={onEditExpense}
      />
    </div>
  );
};
