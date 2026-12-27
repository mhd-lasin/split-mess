import React from 'react';
import { BrandMark } from './BrandMark.tsx';

interface AppLoaderProps {
  isExiting?: boolean;
  statusText?: string;
}

export const AppLoader: React.FC<AppLoaderProps> = ({
  isExiting = false,
  statusText = 'Preparing your ledger...',
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Split Mess"
      className={`fixed inset-0 z-50 bg-[#E8ECF0] dark:bg-[#0B141D] flex justify-center transition-opacity duration-300 ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-[430px] min-h-screen bg-white dark:bg-[#0F1B26] flex flex-col items-center justify-between py-12 px-6 shadow-[0_12px_48px_-8px_rgba(15,27,38,0.16)] sm:border-x sm:border-[#DCDFE3]/70 dark:sm:border-[#32414F] select-none">
        <div />

        <div className="flex flex-col items-center text-center animate-loader-pop">
          {/* Bespoke Split Mess App Emblem */}
          <BrandMark size={92} />

          <h1 className="mt-5 text-[30px] font-bold text-[#242D35] dark:text-[#F5F6F7] tracking-[-0.03em] leading-none">
            Split <span className="text-[#0E33F3] dark:text-[#2FDAFF]">Mess</span>
          </h1>
          <p className="mt-2 text-[13px] font-medium text-[#6B7580] dark:text-[#9BA1A8]">
            Shared Room Expense Ledger
          </p>

          {/* Indeterminate brand progress track */}
          <div className="mt-8 w-40 h-1.5 rounded-full bg-[#EBEEF0] dark:bg-[#242D35] overflow-hidden relative">
            <div className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-monex-cta animate-loader-bar" />
          </div>
        </div>

        <p className="text-[11.5px] font-medium tracking-[0.02em] text-[#9BA1A8] dark:text-[#6B7580]">
          {statusText}
        </p>
      </div>
    </div>
  );
};
