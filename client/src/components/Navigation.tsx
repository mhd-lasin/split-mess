import React from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { BillingCycle } from '../lib/api.ts';
import { getInitials } from '../lib/format.ts';
import { AppIcon } from './AppIcon.tsx';
import { BrandMark } from './BrandMark.tsx';

export type TabType = 'dashboard' | 'expenses' | 'settlement' | 'profile';

interface NavigationProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onOpenAddExpense: () => void;
  activeCycle?: BillingCycle | null;
}

const formatCycleLabel = (cycleCode?: string) => {
  if (!cycleCode) return 'Current Cycle';
  const match = /^(\d{4})-(\d{2})$/.exec(cycleCode.trim());
  if (!match) return cycleCode;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return cycleCode;
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
};

export const TopBar: React.FC<{
  activeCycle?: BillingCycle | null;
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onBack?: () => void;
  showBack?: boolean;
}> = ({ activeCycle, currentTab, onSelectTab, onBack, showBack }) => {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const getTabTitle = () => {
    switch (currentTab) {
      case 'dashboard':
        return 'Overview';
      case 'expenses':
        return 'Total Expenses';
      case 'settlement':
        return 'Settlement';
      case 'profile':
        return 'Profile & Room';
      default:
        return 'Overview';
    }
  };

  const cycleLabel = formatCycleLabel(activeCycle?.cycleCode);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 w-full pt-safe">
      <div className="max-w-[430px] mx-auto h-[64px] px-5 bg-white/80 dark:bg-[#0F1B26]/85 backdrop-blur-md border-b border-[#DCDFE3]/60 dark:border-[#3E4C59]/50 flex items-center justify-between gap-3 transition-colors duration-200">
        {showBack ? (
          <>
            <button
              aria-label="Navigate Back"
              type="button"
              onClick={onBack}
              className="w-8 h-8 rounded-full border border-[#B0B8BF]/70 dark:border-[#3E4C59] bg-white/60 dark:bg-[#182634]/70 flex items-center justify-center text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#EBEEF0] dark:hover:bg-[#3E4C59] active:scale-95 transition-all shrink-0"
            >
              <AppIcon name="chevron_left" size={18} />
            </button>

            <div className="flex-1 min-w-0 text-center">
              <h1 className="text-[18px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tracking-[0.01em] leading-tight truncate">
                {getTabTitle()}
              </h1>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-8 h-8 rounded-full border border-[#B0B8BF]/70 dark:border-[#3E4C59] bg-white/60 dark:bg-[#182634]/70 flex items-center justify-center text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#EBEEF0] dark:hover:bg-[#3E4C59] active:scale-95 transition-all shrink-0"
            >
              <AppIcon name={isDark ? 'light_mode' : 'dark_mode'} size={16} />
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandMark size={36} showShadow={false} />
              <div className="flex flex-col min-w-0">
                <h1 className="text-[17px] font-bold text-[#242D35] dark:text-[#F5F6F7] tracking-[-0.02em] leading-tight truncate">
                  Split <span className="text-[#0E33F3] dark:text-[#2FDAFF]">Mess</span>
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A] shrink-0" />
                  <p className="text-[11px] font-medium text-[#6B7580] dark:text-[#B0B8BF] leading-tight truncate">
                    {cycleLabel}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-9 h-9 rounded-full border border-[#DCDFE3] dark:border-[#3E4C59] bg-[#F5F6F7] dark:bg-[#242D35] flex items-center justify-center text-[#6B7580] dark:text-[#B0B8BF] hover:text-[#242D35] dark:hover:text-[#F5F6F7] active:scale-95 transition-all"
              >
                <AppIcon name={isDark ? 'light_mode' : 'dark_mode'} size={17} />
              </button>

              <button
                aria-label="User Profile"
                type="button"
                onClick={() => onSelectTab('profile')}
                className="w-10 h-10 rounded-full bg-[#0E33F3] text-white font-semibold text-[13px] flex items-center justify-center overflow-hidden shadow-[0_4px_14px_rgba(14,51,243,0.28)] ring-2 ring-white dark:ring-[#242D35] active:scale-95 transition-transform shrink-0"
                title={user ? `${user.name} (${user.role})` : 'Profile'}
              >
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{getInitials(user?.name)}</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

export const BottomNav: React.FC<NavigationProps> = ({
  currentTab,
  onSelectTab,
  onOpenAddExpense,
}) => {
  const leftTabs: Array<{ id: TabType; label: string; icon: string }> = [
    { id: 'dashboard', label: 'Home', icon: 'home' },
    { id: 'expenses', label: 'Expenses', icon: 'receipt_long' },
  ];

  const rightTabs: Array<{ id: TabType; label: string; icon: string }> = [
    { id: 'settlement', label: 'Settle', icon: 'account_balance_wallet' },
    { id: 'profile', label: 'Settings', icon: 'settings' },
  ];

  const renderTab = (tab: { id: TabType; label: string; icon: string }) => {
    const isActive = currentTab === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        data-path={tab.id}
        aria-label={tab.label}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onSelectTab(tab.id)}
        className={`flex flex-col items-center justify-center h-full transition-colors ${
          isActive
            ? 'text-[#0E33F3] dark:text-[#2F80FF]'
            : 'text-[#9BA1A8] dark:text-[#6B7580] hover:text-[#242D35] dark:hover:text-[#F5F6F7]'
        }`}
      >
        <AppIcon name={tab.icon} size={22} filled={isActive} />
        <span
          className={`text-[10px] mt-1 tracking-[0.01em] ${
            isActive ? 'font-semibold' : 'font-medium'
          }`}
        >
          {tab.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 w-full pointer-events-none"
    >
      <div className="max-w-[430px] mx-auto pointer-events-auto relative bg-white/85 dark:bg-[#0F1B26]/90 backdrop-blur-md border-t border-[#D9DBDE]/75 dark:border-[#3E4C59]/60 pb-safe shadow-monex-nav dark:shadow-monex-dark transition-colors duration-200">
        <div className="grid grid-cols-5 items-center h-[64px] px-2">
          {leftTabs.map(renderTab)}

          {/* Center Protruding Signature Gradient FAB */}
          <div className="flex items-center justify-center relative">
            <button
              id="add-ledger-btn"
              type="button"
              aria-label="Add Expense"
              onClick={onOpenAddExpense}
              className="w-[60px] h-[60px] -mt-7 rounded-full bg-monex-fab text-white shadow-monex-fab flex items-center justify-center active:scale-95 hover:brightness-105 transition-all ring-4 ring-[#F5F6F7]/80 dark:ring-[#242D35]/90"
            >
              <AppIcon name="add" size={28} strokeWidth={2.2} />
            </button>
          </div>

          {rightTabs.map(renderTab)}
        </div>
      </div>
    </nav>
  );
};
