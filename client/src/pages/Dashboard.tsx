import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { BillingCycle, ExpensePool, MemberSettlement, Expense } from '../lib/api.ts';
import { getInitials } from '../lib/format.ts';
import { AppIcon } from '../components/AppIcon.tsx';

interface DashboardProps {
  cycle: BillingCycle | null;
  pools: ExpensePool[];
  memberSummary: MemberSettlement | null;
  recentExpenses: Expense[];
  onOpenAddExpense: () => void;
  onNavigateToExpenses: () => void;
  onNavigateToSettlement: () => void;
}

const POOL_ICON: Record<string, { icon: string; badgeClass: string }> = {
  MESS: {
    icon: 'shopping_basket',
    badgeClass: 'bg-[#0E33F3]/10 text-[#0E33F3] dark:bg-[#0E33F3]/25 dark:text-[#2FDAFF]',
  },
  GAS: {
    icon: 'local_fire_department',
    badgeClass: 'bg-[#F79009]/12 text-[#D97706] dark:bg-[#F79009]/20 dark:text-[#FBBF24]',
  },
  WATER: {
    icon: 'water_drop',
    badgeClass: 'bg-[#37ABFF]/15 text-[#0284C7] dark:bg-[#37ABFF]/20 dark:text-[#2FDAFF]',
  },
  MAINTENANCE: {
    icon: 'build',
    badgeClass: 'bg-[#12B76A]/12 text-[#12805C] dark:bg-[#12B76A]/20 dark:text-[#34D399]',
  },
};

export const Dashboard: React.FC<DashboardProps> = ({
  cycle: _cycle,
  pools,
  memberSummary,
  recentExpenses,
  onOpenAddExpense,
  onNavigateToExpenses,
  onNavigateToSettlement,
}) => {
  const { user } = useAuth();
  const [selectedPoolModal, setSelectedPoolModal] = useState<ExpensePool | null>(null);
  const [activePill, setActivePill] = useState<number>(0);

  const outOfPocketAed = memberSummary?.outOfPocketPaidAed || '0.00';
  const poolObligationsAed = memberSummary?.poolObligationsAed || '0.00';
  const rolloverCreditFils = memberSummary?.openingCreditFils || 0;
  const rolloverCreditAed = memberSummary?.openingCreditAed || '0.00';
  const netPayableAed = memberSummary?.netPayableAed || '0.00';

  const netNum = parseFloat(netPayableAed) || 0;
  const isCredit = netNum < 0;
  const isZero = netNum === 0;

  const totalSpendFils = pools.reduce((acc, p) => acc + (p.totalFils || 0), 0);
  const totalSpendAed = (totalSpendFils / 100).toFixed(2);
  const userPaidCount = recentExpenses.filter((e) => e.payerId === user?.id).length;

  // Unique roommates across all pools
  const allRoommatesMap = new Map<string, { id: string; name: string }>();
  pools.forEach((p) => {
    p.members?.forEach((m) => allRoommatesMap.set(m.id, { id: m.id, name: m.name }));
  });
  const allRoommates = Array.from(allRoommatesMap.values());

  const formatShortDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex-1 flex flex-col relative w-full pt-[64px] bg-[#F5F6F7] dark:bg-[#242D35] max-w-[430px] mx-auto transition-colors duration-200">
      {/* 1. Balanced 3-Column Metric Cards Grid (Zero Horizontal Scroll) */}
      <section className="w-full px-5 pt-5 pb-6">
        <div className="grid grid-cols-3 gap-2.5">
          {/* Card 1: You Paid */}
          <button
            type="button"
            onClick={onNavigateToExpenses}
            className="min-w-0 text-left bg-white dark:bg-[#0F1B26] rounded-[18px] p-3.5 shadow-monex-card dark:shadow-monex-dark flex flex-col justify-between gap-4 active:scale-[0.98] transition-transform"
          >
            <div className="space-y-1.5">
              <AppIcon
                name="account_balance_wallet"
                size={19}
                className="text-[#242D35] dark:text-[#F5F6F7]"
              />
              <span className="text-[11px] font-medium text-[#6B7580] dark:text-[#B0B8BF] leading-tight block truncate">
                You Paid{userPaidCount > 0 ? ` (${userPaidCount})` : ''}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-[#9BA1A8] dark:text-[#6B7580] uppercase tracking-wide block leading-none">
                AED
              </span>
              <p className="text-[15px] font-bold text-[#242D35] dark:text-[#F5F6F7] tabular-nums leading-tight mt-0.5 truncate">
                {outOfPocketAed}
              </p>
            </div>
          </button>

          {/* Card 2: Hero Gradient Net Balance Card */}
          <button
            type="button"
            onClick={onNavigateToSettlement}
            className="min-w-0 text-left bg-monex-gradient rounded-[18px] p-3.5 shadow-monex-brand flex flex-col justify-between gap-4 active:scale-[0.98] transition-transform"
          >
            <div className="space-y-1.5">
              <AppIcon name="account_balance_wallet" size={19} className="text-white" />
              <span className="text-[11px] font-medium text-white/90 leading-tight block truncate">
                {isZero ? 'Net Settled' : isCredit ? 'Surplus' : 'You Owe'}
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-white/80 uppercase tracking-wide block leading-none">
                {isZero ? 'AED' : isCredit ? '+AED' : '-AED'}
              </span>
              <p className="text-[15px] font-bold text-white tabular-nums leading-tight mt-0.5 truncate">
                {Math.abs(netNum).toFixed(2)}
              </p>
            </div>
          </button>

          {/* Card 3: Pool Share */}
          <button
            type="button"
            onClick={onNavigateToSettlement}
            className="min-w-0 text-left bg-white dark:bg-[#0F1B26] rounded-[18px] p-3.5 shadow-monex-card dark:shadow-monex-dark flex flex-col justify-between gap-4 active:scale-[0.98] transition-transform"
          >
            <div className="space-y-1.5">
              <AppIcon
                name="pie_chart"
                size={19}
                className="text-[#242D35] dark:text-[#F5F6F7]"
              />
              <span className="text-[11px] font-medium text-[#6B7580] dark:text-[#B0B8BF] leading-tight block truncate">
                Your Share
              </span>
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-[#9BA1A8] dark:text-[#6B7580] uppercase tracking-wide block leading-none">
                AED
              </span>
              <p className="text-[15px] font-bold text-[#242D35] dark:text-[#F5F6F7] tabular-nums leading-tight mt-0.5 truncate">
                {poolObligationsAed}
              </p>
            </div>
          </button>
        </div>

        {/* Subtle Rollover Info Line */}
        {rolloverCreditFils !== 0 && (
          <p className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF] mt-3 px-1">
            Includes{' '}
            <span className="font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
              {rolloverCreditFils > 0
                ? `+AED ${rolloverCreditAed}`
                : `-AED ${Math.abs(parseFloat(rolloverCreditAed)).toFixed(2)}`}
            </span>{' '}
            rollover from last cycle
          </p>
        )}
      </section>

      {/* 2. Elevated Rounded White / Night Sheet matching Figma bottom sheet */}
      <div className="flex-1 bg-white dark:bg-[#0F1B26] rounded-t-[24px] px-6 pt-7 pb-28 space-y-7 transition-colors duration-200">
        {/* Quick Action Pill Strip + 3-Segment Indicator */}
        <div className="flex flex-col items-center gap-4">
          <div className="grid grid-cols-3 gap-2.5 w-full">
            <button
              type="button"
              onClick={() => {
                setActivePill(0);
                onOpenAddExpense();
              }}
              className="flex items-center justify-center gap-2 py-3 px-2.5 rounded-[16px] bg-monex-gradient text-white shadow-monex-brand active:scale-[0.97] transition-transform"
            >
              <span className="w-6 h-6 rounded-[8px] bg-white/25 flex items-center justify-center shrink-0">
                <AppIcon name="add" size={15} className="text-white" />
              </span>
              <span className="text-[12px] font-semibold tracking-[0.01em] truncate">Add Slip</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActivePill(1);
                onNavigateToSettlement();
              }}
              className="flex items-center justify-center gap-2 py-3 px-2.5 rounded-[16px] bg-white dark:bg-[#182634] text-[#242D35] dark:text-[#F5F6F7] shadow-monex-card-sm dark:shadow-monex-dark border border-[#EBEEF0] dark:border-[#32414F] active:scale-[0.97] transition-transform"
            >
              <span className="w-6 h-6 rounded-[8px] bg-[#EBEEF0] dark:bg-[#3E4C59] flex items-center justify-center shrink-0">
                <AppIcon name="swap_horiz" size={14} className="text-[#242D35] dark:text-[#F5F6F7]" />
              </span>
              <span className="text-[12px] font-semibold tracking-[0.01em] truncate">Settle</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActivePill(2);
                onNavigateToExpenses();
              }}
              className="flex items-center justify-center gap-2 py-3 px-2.5 rounded-[16px] bg-white dark:bg-[#182634] text-[#242D35] dark:text-[#F5F6F7] shadow-monex-card-sm dark:shadow-monex-dark border border-[#EBEEF0] dark:border-[#32414F] active:scale-[0.97] transition-transform"
            >
              <span className="w-6 h-6 rounded-[8px] bg-[#EBEEF0] dark:bg-[#3E4C59] flex items-center justify-center shrink-0">
                <AppIcon name="receipt_long" size={14} className="text-[#242D35] dark:text-[#F5F6F7]" />
              </span>
              <span className="text-[12px] font-semibold tracking-[0.01em] truncate">Ledger</span>
            </button>
          </div>

          {/* 3-Dash Carousel Indicator matching Figma */}
          <div className="flex items-center gap-2 w-[68px]" aria-hidden="true">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-[5px] flex-1 rounded-full transition-colors ${
                  activePill === idx
                    ? 'bg-[#0E33F3]'
                    : 'bg-[#EBEEF0] dark:bg-[#3E4C59]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 3. Room Pools Progress List (Figma Goal Row Aesthetic — Tap for Roster!) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
              Room Pools
            </h2>
            <span className="text-[12.5px] font-medium text-[#6B7580] dark:text-[#B0B8BF] tabular-nums">
              AED {totalSpendAed}
            </span>
          </div>

          <div className="space-y-4">
            {pools.map((pool) => {
              const meta = POOL_ICON[pool.code.toUpperCase()] || POOL_ICON.MESS;
              const poolFils = pool.totalFils || 0;
              const pct = totalSpendFils > 0 ? Math.round((poolFils / totalSpendFils) * 100) : 0;
              const membersCount = pool.members?.length ?? pool.enrolledCount ?? 0;

              return (
                <button
                  key={pool.id}
                  type="button"
                  onClick={() => setSelectedPoolModal(pool)}
                  className="w-full flex items-center gap-3.5 text-left group active:scale-[0.99] transition-transform"
                >
                  <div className="w-[44px] h-[44px] rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] flex items-center justify-center shrink-0 text-[#242D35] dark:text-[#F5F6F7] group-hover:bg-[#0E33F3]/10 group-hover:text-[#0E33F3] dark:group-hover:text-[#2FDAFF] transition-colors">
                    <AppIcon name={meta.icon} size={20} />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                        {pool.name}
                      </span>
                      <span className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums shrink-0">
                        AED {pool.totalAed || '0.00'}
                      </span>
                    </div>

                    {/* 3px Monex Brand Progress Track */}
                    <div className="w-full h-[3px] rounded-full bg-[#EBEEF0] dark:bg-[#3E4C59] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0E33F3] dark:bg-[#2FDAFF] transition-all duration-300"
                        style={{ width: `${Math.max(poolFils > 0 ? 6 : 0, pct)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[12.5px] text-[#6B7580] dark:text-[#B0B8BF]">
                      <span>
                        {membersCount} {membersCount === 1 ? 'flatmate' : 'flatmates'} enrolled
                      </span>
                      <span className="tabular-nums">{pct}% of total</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Latest Entries Section matching Figma 02-01_overview */}
        <section className="space-y-5 pt-1">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
              Latest Entries
            </h2>
            <button
              type="button"
              onClick={onNavigateToExpenses}
              aria-label="View all entries"
              className="w-10 h-10 rounded-[12px] border border-[#B0B8BF]/70 dark:border-[#3E4C59] flex items-center justify-center text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-95 transition-all"
            >
              <AppIcon name="more_horiz" size={20} />
            </button>
          </div>

          {recentExpenses.length === 0 ? (
            <div className="py-8 px-5 rounded-[20px] bg-[#F5F6F7] dark:bg-[#182634] flex flex-col items-center text-center">
              <div className="w-11 h-11 rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] flex items-center justify-center text-[#6B7580] dark:text-[#B0B8BF] mb-3">
                <AppIcon name="receipt_long" size={21} />
              </div>
              <p className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                No entries yet
              </p>
              <p className="text-[12.5px] text-[#6B7580] dark:text-[#B0B8BF] mt-1">
                Tap the blue + button to log your first room expense
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {recentExpenses.slice(0, 5).map((exp) => {
                const meta = POOL_ICON[exp.poolCode.toUpperCase()] || POOL_ICON.MESS;
                const matchingPool = pools.find((p) => p.id === exp.poolId);
                const poolMembers = matchingPool?.members?.length ?? matchingPool?.enrolledCount ?? 0;
                const eachShare =
                  poolMembers > 0 ? (exp.amountFils / 100 / poolMembers).toFixed(2) : null;

                return (
                  <div
                    key={exp.id}
                    onClick={onNavigateToExpenses}
                    className="flex items-center justify-between gap-3.5 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-[44px] h-[44px] rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] flex items-center justify-center shrink-0">
                        <AppIcon name={meta.icon} size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate leading-snug">
                            {exp.description}
                          </h4>
                          {exp.receiptUrl && (
                            <span title="Receipt attached" className="text-[#0E33F3] dark:text-[#2FDAFF] shrink-0">
                              <AppIcon name="attach_file" size={13} />
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-[#6B7580] dark:text-[#B0B8BF] mt-0.5 truncate">
                          {formatShortDate(exp.expenseDate)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-2">
                      <span className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums block leading-snug">
                        AED {exp.amountAed}
                      </span>
                      <span className="text-[13px] text-[#6B7580] dark:text-[#B0B8BF] tabular-nums mt-0.5 block">
                        {exp.payerName.split(' ')[0]}
                        {eachShare ? ` · ${eachShare}/ea` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Pool Roster Modal */}
      {selectedPoolModal && (() => {
        const meta = POOL_ICON[selectedPoolModal.code.toUpperCase()] || POOL_ICON.MESS;
        const enrolledList = selectedPoolModal.members || [];
        const enrolledIds = new Set(enrolledList.map((m) => m.id));
        const excludedList = allRoommates.filter((m) => !enrolledIds.has(m.id));
        const poolTotalFils = selectedPoolModal.totalFils || 0;
        const perMateAed =
          enrolledList.length > 0 ? (poolTotalFils / 100 / enrolledList.length).toFixed(2) : '0.00';

        return (
          <div
            className="fixed inset-0 z-50 bg-[#0F1B26]/60 backdrop-blur-[3px] flex items-center justify-center p-5"
            onClick={() => setSelectedPoolModal(null)}
          >
            <div
              className="w-full max-w-[360px] bg-white dark:bg-[#0F1B26] rounded-[24px] shadow-monex-card dark:shadow-monex-dark border border-[#DCDFE3] dark:border-[#3E4C59] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1.5 w-full bg-monex-gradient" />

              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 ${meta.badgeClass}`}
                    >
                      <AppIcon name={meta.icon} size={21} />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7] leading-tight">
                          {selectedPoolModal.name}
                        </h3>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EBEEF0] dark:bg-[#242D35] text-[#6B7580] dark:text-[#B0B8BF]">
                          {selectedPoolModal.code}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6B7580] dark:text-[#9BA1A8] mt-0.5">
                        Shared Roster &amp; Allocation
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close modal"
                    onClick={() => setSelectedPoolModal(null)}
                    className="w-8 h-8 rounded-full border border-[#B0B8BF]/70 dark:border-[#3E4C59] text-[#6B7580] dark:text-[#B0B8BF] flex items-center justify-center"
                  >
                    <AppIcon name="close" size={17} />
                  </button>
                </div>

                {/* Cycle Spend Banner */}
                <div className="mt-4 p-4 rounded-[18px] bg-monex-gradient text-white shadow-monex-brand flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-medium text-white/80 block">
                      Current Cycle Spend
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                      <span className="text-[12px] font-semibold text-white/80">AED</span>
                      <span className="text-[20px] font-bold">
                        {selectedPoolModal.totalAed || '0.00'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-semibold">
                      {enrolledList.length} of {Math.max(allRoommates.length, enrolledList.length)}{' '}
                      Mates
                    </span>
                    <span className="text-[11px] text-white/85 block mt-1 tabular-nums">
                      AED {perMateAed} / mate
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 mb-2 px-1">
                  <span className="text-[12px] font-semibold text-[#6B7580] dark:text-[#B0B8BF]">
                    Flatmate Roster
                  </span>
                  <span className="text-[12px] text-[#9BA1A8]">Equal split</span>
                </div>

                <div className="space-y-2 max-h-[240px] overflow-y-auto no-scrollbar">
                  {enrolledList.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-3 rounded-[14px] bg-[#F5F6F7] dark:bg-[#242D35]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#0E33F3] text-white font-semibold text-xs flex items-center justify-center shrink-0">
                          {getInitials(m.name)}
                        </div>
                        <div className="truncate">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                              {m.name}
                            </span>
                            {m.id === user?.id && (
                              <span className="text-[10px] font-semibold bg-[#0E33F3]/12 text-[#0E33F3] dark:text-[#2FDAFF] px-1.5 py-0.5 rounded">
                                You
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#12B76A] font-medium block mt-0.5">
                            Enrolled (1/{enrolledList.length} split)
                          </span>
                        </div>
                      </div>
                      <span className="text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums shrink-0 pl-2">
                        AED {perMateAed}
                      </span>
                    </div>
                  ))}

                  {excludedList.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-3 rounded-[14px] bg-[#F5F6F7]/60 dark:bg-[#182634] border border-dashed border-[#DCDFE3] dark:border-[#3E4C59] opacity-75"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#6B7580] font-semibold text-xs flex items-center justify-center shrink-0">
                          {getInitials(m.name)}
                        </div>
                        <div className="truncate">
                          <span className="text-[13px] font-medium text-[#6B7580] dark:text-[#9BA1A8] truncate block">
                            {m.name}
                          </span>
                          <span className="text-[11px] text-[#9BA1A8]">Not enrolled</span>
                        </div>
                      </div>
                      <span className="text-[12px] text-[#9BA1A8] line-through tabular-nums">
                        AED 0.00
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-3 border-t border-[#EBEEF0] dark:border-[#242D35]">
                  <button
                    type="button"
                    onClick={() => setSelectedPoolModal(null)}
                    className="w-full h-11 bg-[#F5F6F7] dark:bg-[#242D35] hover:bg-[#EBEEF0] dark:hover:bg-[#32414F] text-[#242D35] dark:text-[#F5F6F7] font-semibold text-[13px] rounded-[14px] transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
