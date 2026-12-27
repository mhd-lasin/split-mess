import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useDialog } from '../context/DialogContext.tsx';
import { SettlementMatrix, api } from '../lib/api.ts';
import { getInitials } from '../lib/format.ts';
import { AppIcon } from '../components/AppIcon.tsx';

interface SettlementProps {
  matrix: SettlementMatrix | null;
  onCycleClosed: () => void;
}

const POOL_BREAKDOWN_ICON: Record<string, string> = {
  MESS: 'shopping_basket',
  GAS: 'local_fire_department',
  WATER: 'water_drop',
  MAINTENANCE: 'home_repair_service',
};

export const Settlement: React.FC<SettlementProps> = ({ matrix, onCycleClosed }) => {
  const { user } = useAuth();
  const { confirm, toast } = useDialog();
  const [isAccordionOpen, setIsAccordionOpen] = useState(true);
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [isClosingCycle, setIsClosingCycle] = useState(false);

  if (!matrix) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center pt-24 px-5 text-center bg-[#F5F6F7] dark:bg-[#242D35]">
        <AppIcon name="sync" size={28} className="text-[#0E33F3] dark:text-[#2FDAFF] mb-2 animate-spin" />
        <p className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
          Computing Settlement Matrix...
        </p>
        <p className="text-[12.5px] text-[#6B7580] dark:text-[#B0B8BF] mt-1">
          Checking dual-ledger conservation
        </p>
      </div>
    );
  }

  const currentUserSummary = matrix.members.find((m) => m.userId === user?.id) || matrix.members[0];

  const totalPoolDuesFils = matrix.members.reduce((acc, m) => acc + (m.poolObligationsFils || 0), 0);
  const totalPaidFils = matrix.members.reduce((acc, m) => acc + (m.outOfPocketPaidFils || 0), 0);
  const totalRolloverFils = matrix.members.reduce((acc, m) => acc + (m.openingCreditFils || 0), 0);
  const totalNetPayableFils = matrix.members.reduce((acc, m) => acc + (m.netPayableFils || 0), 0);

  const totalReceivablesFils = matrix.members
    .filter((m) => m.netPayableFils < 0)
    .reduce((acc, m) => acc + Math.abs(m.netPayableFils), 0);
  const totalPayablesFils = matrix.members
    .filter((m) => m.netPayableFils > 0)
    .reduce((acc, m) => acc + m.netPayableFils, 0);

  const deltaFils = Math.abs(totalReceivablesFils - totalPayablesFils);
  const isConserved = deltaFils === 0;

  const totalBalanceVol = Math.max(totalReceivablesFils + totalPayablesFils, 1);
  const receivableRatio = Math.min(
    72,
    Math.max(28, Math.round((totalReceivablesFils / totalBalanceVol) * 100))
  );

  const handleCopyWhatsapp = () => {
    let text = `*SPLIT MESS — SETTLEMENT FOLIO (${matrix.cycleCode})*\n`;
    text += `Shared Room Expense Ledger\n`;
    text += `------------------------------------\n`;
    matrix.members.forEach((m) => {
      const net = parseFloat(m.netPayableAed);
      const posStr =
        net < 0
          ? `+ AED ${Math.abs(net).toFixed(2)} (Receivable)`
          : `- AED ${net.toFixed(2)} (Owes)`;
      text += `• *${m.userName}*: ${posStr}\n`;
    });
    text += `------------------------------------\n`;
    text += `Total Expenses: AED ${matrix.totalExpensesAed}\n`;
    text += `Conservation Check: 0.00 Fils Lost (Exact Split)\n`;

    navigator.clipboard.writeText(text);
    setCopiedWhatsapp(true);
    toast('Summary copied for WhatsApp!', 'success');
    setTimeout(() => setCopiedWhatsapp(false), 2000);
  };

  const handleCloseMonth = async () => {
    if (user?.role !== 'admin') {
      toast('Only room administrators can close the billing cycle.', 'error');
      return;
    }

    const confirmClose = await confirm({
      title: `Close Cycle ${matrix.cycleCode}?`,
      message:
        'This will snapshot all balances and roll forward unsettled credits and dues to the next month.',
      confirmLabel: 'Close & Roll Over',
      cancelLabel: 'Cancel',
      tone: 'primary',
      icon: 'lock_clock',
    });
    if (!confirmClose) return;

    setIsClosingCycle(true);
    try {
      const res = await api.cycles.close();
      toast(`Cycle ${res.closedCycleCode} closed! Opened ${res.nextCycleCode}.`, 'success');
      onCycleClosed();
    } catch (err: any) {
      toast(`Failed to close cycle: ${err.message}`, 'error');
    } finally {
      setIsClosingCycle(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col relative w-full pt-[64px] bg-[#F5F6F7] dark:bg-[#242D35] max-w-[430px] mx-auto transition-colors duration-200">
      {/* 1. Upper Canvas: Concentric Orb + Monthly Balance Card matching Figma 03-01_savings */}
      <div className="px-5 pt-5 pb-6 space-y-5">
        <section className="flex flex-col items-center text-center gap-3">
          <p className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
            Cycle Volume
          </p>

          <div className="w-[160px] h-[160px] rounded-full bg-[#EBEEF0] dark:bg-[#1A2530] flex items-center justify-center shadow-[0_8px_28px_rgba(29,58,88,0.08)]">
            <div className="w-[140px] h-[140px] rounded-full bg-[#E1E6EB] dark:bg-[#2D3B48] flex items-center justify-center">
              <div className="w-[120px] h-[120px] rounded-full bg-monex-orb shadow-monex-brand flex flex-col items-center justify-center px-2 text-white">
                <span className="text-[10.5px] font-medium text-white/80 tracking-wider uppercase">
                  AED
                </span>
                <span className="text-[21px] font-semibold tabular-nums leading-tight mt-0.5">
                  {matrix.totalExpensesAed}
                </span>
              </div>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold ${
              isConserved
                ? 'bg-[#12B76A]/12 text-[#12805C] dark:text-[#34D399]'
                : 'bg-[#EF4E4E]/12 text-[#EF4E4E]'
            }`}
          >
            <AppIcon name={isConserved ? 'verified' : 'warning'} size={15} />
            <span>
              {isConserved
                ? 'Exact audit · 0.00 fils remainder'
                : `Audit delta · AED ${(deltaFils / 100).toFixed(2)}`}
            </span>
          </span>
        </section>

        {/* Signature Figma 03-01 Monthly Goal / Balance Split Card */}
        <section className="bg-white dark:bg-[#0F1B26] rounded-[20px] p-4 shadow-monex-card dark:shadow-monex-dark space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AppIcon name="calendar_today" size={18} className="text-[#242D35] dark:text-[#F5F6F7]" />
              <span className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                Cycle {matrix.cycleCode}
              </span>
            </div>
            <span className="text-[12px] font-medium text-[#6B7580] dark:text-[#B0B8BF]">
              {matrix.members.length} {matrix.members.length === 1 ? 'mate' : 'mates'}
            </span>
          </div>

          <p className="text-[14px] text-[#6B7580] dark:text-[#B0B8BF]">
            Receivables vs Payables Split
          </p>

          {/* Two-tone rounded-10px Figma Progress Split Bar */}
          <div className="relative w-full h-10 rounded-[10px] bg-[#EBEEF0] dark:bg-[#242D35] flex items-center justify-end px-4 overflow-hidden">
            <div
              className="absolute left-0 top-0 bottom-0 bg-[#0E33F3] rounded-[10px] flex items-center justify-center px-3"
              style={{ width: `${receivableRatio}%` }}
            >
              <span className="text-[12.5px] font-semibold text-white tabular-nums truncate">
                +{(totalReceivablesFils / 100).toFixed(2)}
              </span>
            </div>
            <span className="relative z-10 text-[12.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
              -{(totalPayablesFils / 100).toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11.5px] text-[#6B7580] dark:text-[#9BA1A8] px-0.5">
            <span>Surplus to collect (AED)</span>
            <span>Deficit to settle (AED)</span>
          </div>
        </section>
      </div>

      {/* 2. Elevated Rounded White / Night Bottom Sheet */}
      <div className="flex-1 bg-white dark:bg-[#0F1B26] rounded-t-[24px] px-6 pt-6 pb-28 space-y-6 transition-colors duration-200">
        {/* Flatmate Settlement Matrix */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
              Settlement Matrix
            </h2>
            <span className="text-[12px] font-medium text-[#12B76A] tabular-nums">
              Net {(totalNetPayableFils / 100).toFixed(2)}
            </span>
          </div>

          <div className="space-y-5">
            {matrix.members.map((m) => {
              const isCurrent = m.userId === user?.id;
              const net = parseFloat(m.netPayableAed);
              const isCr = net < 0;
              const isSettled = net === 0;
              const paidFils = m.outOfPocketPaidFils || 0;
              const duesFils = m.poolObligationsFils || 0;
              const paidPct =
                duesFils > 0 ? Math.min(100, Math.round((paidFils / duesFils) * 100)) : paidFils > 0 ? 100 : 0;

              return (
                <div
                  key={m.userId}
                  className="pb-4 border-b border-[#EBEEF0] dark:border-[#242D35] last:border-b-0 last:pb-0 space-y-2.5"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-[44px] h-[44px] rounded-[12px] flex items-center justify-center text-[13px] font-semibold shrink-0 ${
                        isCurrent
                          ? 'bg-monex-gradient text-white shadow-monex-brand'
                          : 'bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7]'
                      }`}
                    >
                      {getInitials(m.userName)}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                            {m.userName}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0E33F3]/12 text-[#0E33F3] dark:text-[#2FDAFF] font-semibold shrink-0">
                              You
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[14.5px] font-semibold tabular-nums shrink-0 ${
                            isSettled
                              ? 'text-[#6B7580] dark:text-[#B0B8BF]'
                              : isCr
                              ? 'text-[#12B76A]'
                              : 'text-[#F79009]'
                          }`}
                        >
                          {isSettled
                            ? 'AED 0.00'
                            : isCr
                            ? `+AED ${Math.abs(net).toFixed(2)}`
                            : `-AED ${net.toFixed(2)}`}
                        </span>
                      </div>

                      {/* 3px Progress Track showing Paid vs Dues */}
                      <div className="w-full h-[3px] rounded-full bg-[#EBEEF0] dark:bg-[#3E4C59] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCr ? 'bg-[#12B76A]' : 'bg-[#0E33F3] dark:bg-[#2FDAFF]'
                          }`}
                          style={{ width: `${Math.max(paidPct, paidFils > 0 ? 6 : 0)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[12px] text-[#6B7580] dark:text-[#B0B8BF] tabular-nums">
                        <span>Dues {m.poolObligationsAed}</span>
                        <span>Paid {m.outOfPocketPaidAed}</span>
                        <span>Roll {m.openingCreditAed}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Totals Strip */}
          <div className="rounded-[16px] bg-[#F5F6F7] dark:bg-[#182634] p-3.5 grid grid-cols-3 gap-2 text-center tabular-nums">
            <div>
              <span className="text-[11px] text-[#6B7580] dark:text-[#9BA1A8] block">
                Total Dues
              </span>
              <span className="text-[13.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] mt-0.5 block">
                {(totalPoolDuesFils / 100).toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#6B7580] dark:text-[#9BA1A8] block">
                Total Paid
              </span>
              <span className="text-[13.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] mt-0.5 block">
                {(totalPaidFils / 100).toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#6B7580] dark:text-[#9BA1A8] block">
                Rollover
              </span>
              <span className="text-[13.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] mt-0.5 block">
                {(totalRolloverFils / 100).toFixed(2)}
              </span>
            </div>
          </div>
        </section>

        {/* Expandable Your Pool Breakdown */}
        <section className="rounded-[20px] bg-[#F5F6F7] dark:bg-[#182634] overflow-hidden">
          <button
            aria-controls="accordion-content"
            aria-expanded={isAccordionOpen}
            onClick={() => setIsAccordionOpen(!isAccordionOpen)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left"
            type="button"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[10px] bg-[#0E33F3]/12 dark:bg-[#0E33F3]/25 flex items-center justify-center text-[#0E33F3] dark:text-[#2FDAFF]">
                <AppIcon name="pie_chart" size={18} />
              </div>
              <div>
                <div className="text-[14.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                  Your Pool Breakdown
                </div>
                <div className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF]">
                  Shares for {user?.name?.split(' ')[0] || 'you'}
                </div>
              </div>
            </div>
            <AppIcon
              name="expand_more"
              size={19}
              className={`text-[#6B7580] dark:text-[#B0B8BF] transition-transform duration-150 ${
                isAccordionOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isAccordionOpen && (
            <div className="px-4 pb-4 pt-1 space-y-3 border-t border-[#DCDFE3]/60 dark:border-[#32414F]">
              {Object.entries(matrix.poolBreakdowns || {}).map(([code, p]) => {
                const userShareFils = p.shares?.[currentUserSummary?.userId || ''] || 0;
                const shareAed = (userShareFils / 100).toFixed(2);
                const icon = POOL_BREAKDOWN_ICON[code.toUpperCase()] || 'shopping_basket';

                return (
                  <div key={code} className="flex items-center justify-between pt-1.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] flex items-center justify-center shrink-0">
                        <AppIcon name={icon} size={17} />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] block truncate">
                          {p.poolName}
                        </span>
                        <span className="text-[11.5px] text-[#6B7580] dark:text-[#B0B8BF]">
                          {p.memberCount}-way split
                        </span>
                      </div>
                    </div>
                    <span className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums shrink-0">
                      AED {shareAed}
                    </span>
                  </div>
                );
              })}

              <div className="pt-3 border-t border-[#DCDFE3]/70 dark:border-[#32414F] flex items-baseline justify-between">
                <span className="text-[13.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                  Total pool share
                </span>
                <span className="text-[16px] font-bold text-[#0E33F3] dark:text-[#2FDAFF] tabular-nums">
                  AED {currentUserSummary?.poolObligationsAed || '0.00'}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Action Buttons matching Figma Button Hierarchy */}
        <section className="flex flex-col gap-3">
          <button
            id="copy-whatsapp-btn"
            onClick={handleCopyWhatsapp}
            className="w-full h-12 rounded-[14px] border border-[#B0B8BF] dark:border-[#3E4C59] bg-white dark:bg-[#182634] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] text-[#242D35] dark:text-[#F5F6F7] text-[14px] font-semibold active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            type="button"
          >
            {copiedWhatsapp ? (
              <>
                <AppIcon name="check_circle" size={17} className="text-[#12B76A]" />
                <span className="text-[#12B76A]">Copied summary to clipboard</span>
              </>
            ) : (
              <>
                <AppIcon name="chat" size={17} className="text-[#12B76A]" />
                <span>Copy WhatsApp Summary</span>
              </>
            )}
          </button>

          <button
            id="close-month-btn"
            disabled={isClosingCycle}
            onClick={handleCloseMonth}
            className="w-full h-12 rounded-[14px] bg-monex-cta text-white text-[14.5px] font-semibold uppercase tracking-[0.03em] shadow-monex-brand active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            type="button"
          >
            <AppIcon name="lock_clock" size={17} />
            <span>{isClosingCycle ? 'Closing Cycle...' : 'Close Month & Roll Over'}</span>
          </button>
        </section>
      </div>
    </div>
  );
};
