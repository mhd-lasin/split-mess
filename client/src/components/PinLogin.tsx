import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { api } from '../lib/api.ts';
import { getInitials } from '../lib/format.ts';
import { BrandMark } from './BrandMark.tsx';
import { AppIcon } from './AppIcon.tsx';

interface TenantProfile {
  id: string;
  name: string;
  role: string;
  avatar_url?: string | null;
}

export const PinLogin: React.FC = () => {
  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [members, setMembers] = useState<TenantProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<TenantProfile | null>(null);
  const [pin, setPin] = useState<string>('');
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [successStatus, setSuccessStatus] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  const [newName, setNewName] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [registerError, setRegisterError] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const res = await api.auth.getUsers();
        if (res.users && res.users.length > 0) {
          setMembers(res.users);
          setSelectedUser(res.users[0]);
        }
      } catch (e) {
        console.error('Error loading tenants for login:', e);
      }
    };
    loadUsers();
  }, []);

  const handleKeyPress = (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setErrorStatus(null);
      if (nextPin.length === 4) {
        verifyAndSubmit(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0) {
      setPin((prev) => prev.slice(0, -1));
      setErrorStatus(null);
    }
  };

  const verifyAndSubmit = async (pinToTest: string) => {
    if (!selectedUser) {
      setErrorStatus('Select a roommate profile first.');
      return;
    }

    setLoading(true);
    try {
      await login(selectedUser.id, pinToTest);
      setSuccessStatus('Verified. Entering ledger...');
    } catch (err: any) {
      setIsShaking(true);
      setErrorStatus(err?.message || 'Wrong PIN. Try again');
      setTimeout(() => setIsShaking(false), 450);
      setTimeout(() => {
        setPin('');
        setErrorStatus(null);
      }, 1500);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTenant = (member: TenantProfile) => {
    setSelectedUser(member);
    setPin('');
    setErrorStatus(null);
    setSuccessStatus(null);
  };

  const handleClearPin = () => {
    setPin('');
    setErrorStatus(null);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setRegisterError('Please enter your name.');
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setRegisterError('PIN must be exactly 4 digits.');
      return;
    }

    setLoading(true);
    setRegisterError(null);
    try {
      await register({
        name: newName.trim(),
        pin: newPin,
        phone: newPhone.trim() || undefined,
        role: members.length === 0 ? 'admin' : 'member',
      });
      setShowRegisterModal(false);
      setNewName('');
      setNewPin('');
      setNewPhone('');
    } catch (err: any) {
      setRegisterError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showRegisterModal || members.length === 0) return;
    const handlePhysicalKey = (event: KeyboardEvent) => {
      if (isProfileMenuOpen || loading) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        handleKeyPress(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
      } else if (event.key === 'Escape') {
        handleClearPin();
      }
    };
    window.addEventListener('keydown', handlePhysicalKey);
    return () => window.removeEventListener('keydown', handlePhysicalKey);
  }, [showRegisterModal, members.length, isProfileMenuOpen, loading, pin, selectedUser]);

  return (
    <div className="flex-1 flex flex-col justify-between max-w-[430px] mx-auto w-full min-h-screen bg-white dark:bg-[#0F1B26] select-none shadow-[0_12px_48px_-8px_rgba(15,27,38,0.16)] sm:border-x sm:border-[#DCDFE3]/70 dark:sm:border-[#32414F] transition-colors duration-200">
      {/* Top Bar Controls */}
      <div className="px-6 pt-5 pb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 rounded-full border border-[#DCDFE3] dark:border-[#3E4C59] bg-[#F5F6F7] dark:bg-[#242D35] flex items-center justify-center text-[#6B7580] dark:text-[#B0B8BF] hover:text-[#242D35] dark:hover:text-[#F5F6F7] active:scale-95 transition-all"
        >
          <AppIcon name={isDark ? 'light_mode' : 'dark_mode'} size={17} />
        </button>

        {members.length > 0 && (
          <button
            type="button"
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-[12px] font-semibold text-[#242D35] dark:text-[#F5F6F7] bg-[#F5F6F7] dark:bg-[#242D35] border border-[#DCDFE3] dark:border-[#3E4C59] rounded-[12px] hover:border-[#B0B8BF] transition-colors active:scale-95"
          >
            <AppIcon name="person_add" size={15} className="text-[#0E33F3] dark:text-[#2FDAFF]" />
            <span>Enroll Room</span>
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 px-6 flex flex-col items-center justify-between pb-6">
        <div
          className={`w-full flex flex-col items-center ${
            members.length === 0 ? 'flex-1 justify-center py-4' : 'pt-2'
          }`}
        >
          {/* Centered Bespoke Brand Stack */}
          <div className="flex flex-col items-center text-center mb-6">
            <BrandMark size={members.length === 0 ? 72 : 68} />
            <h1 className="mt-3 text-[26px] font-bold text-[#242D35] dark:text-[#F5F6F7] tracking-[-0.03em] leading-none">
              Split <span className="text-[#0E33F3] dark:text-[#2FDAFF]">Mess</span>
            </h1>
            <p className="mt-1.5 text-[12.5px] text-[#6B7580] dark:text-[#9BA1A8]">
              {members.length === 0
                ? 'Create your Room Admin account to start'
                : 'Shared room expense ledger'}
            </p>
          </div>

          {/* Zero State: No members yet */}
          {members.length === 0 ? (
            <div className="w-full space-y-5">
              <div className="w-full bg-[#F5F6F7] dark:bg-[#242D35] rounded-[20px] border border-[#DCDFE3] dark:border-[#3E4C59] p-5">
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] mb-1.5">
                      Full name
                    </label>
                    <div className="relative">
                      <AppIcon name="person" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9BA1A8]" />
                      <input
                        type="text"
                        required
                        placeholder="Enter your name"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="monex-input w-full h-12 pl-11 pr-4 text-[15px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] mb-1.5">
                      4-digit PIN
                    </label>
                    <div className="relative">
                      <AppIcon name="lock" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9BA1A8]" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        placeholder="••••"
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                        className="monex-input w-full h-12 pl-11 pr-4 font-mono text-[15px] tracking-widest"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] mb-1.5">
                      Phone (optional)
                    </label>
                    <div className="relative">
                      <AppIcon name="call" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9BA1A8]" />
                      <input
                        type="tel"
                        placeholder="+971 50 000 0000"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        className="monex-input w-full h-12 pl-11 pr-4 text-[15px]"
                      />
                    </div>
                  </div>
                  {registerError && (
                    <div className="text-[#EF4E4E] text-xs bg-[#EF4E4E]/10 border border-[#EF4E4E]/20 px-3.5 py-2.5 rounded-[12px] font-medium">
                      {registerError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 bg-monex-cta text-white rounded-[14px] text-[15px] font-semibold uppercase tracking-[0.03em] shadow-monex-brand active:scale-[0.98] transition-all disabled:opacity-50"
                  >
                    {loading ? 'Creating...' : 'Create Admin Profile'}
                  </button>
                </form>
              </div>

              <div className="w-full bg-[#F5F6F7] dark:bg-[#242D35] rounded-[20px] border border-[#DCDFE3]/80 dark:border-[#3E4C59] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#0E33F3] dark:text-[#2FDAFF] flex items-center justify-center shrink-0">
                    <AppIcon name="workspaces" size={19} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                      4 Shared Pools Ready
                    </p>
                    <p className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF] leading-snug">
                      Mess, Cooking Gas, Drinking Water &amp; Maintenance pre-configured.
                    </p>
                  </div>
                </div>
                <div className="h-px bg-[#DCDFE3]/70 dark:bg-[#3E4C59]" />
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[12px] bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#0E33F3] dark:text-[#2FDAFF] flex items-center justify-center shrink-0">
                    <AppIcon name="calculate" size={19} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                      Exact AED / Fils Settlement
                    </p>
                    <p className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF] leading-snug">
                      Instant out-of-pocket offsets and automatic monthly cycle rollovers.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Figma-Styled Input Profile Switcher */}
              <div ref={profileMenuRef} className="relative w-full max-w-[332px] mb-6">
                <button
                  type="button"
                  aria-label="Select Profile"
                  aria-haspopup="listbox"
                  aria-expanded={isProfileMenuOpen}
                  onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                  className={`w-full px-3.5 py-2.5 rounded-[14px] border flex items-center justify-between gap-3 text-left transition-all focus:outline-none ${
                    isProfileMenuOpen
                      ? 'bg-white dark:bg-[#0F1B26] border-[#37ABFF] shadow-monex-focus'
                      : 'bg-[#F5F6F7] dark:bg-[#242D35] border-[#DCDFE3] dark:border-[#3E4C59] hover:border-[#B0B8BF]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {selectedUser?.avatar_url ? (
                      <img
                        src={selectedUser.avatar_url}
                        alt={selectedUser.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-[#0E33F3]/20"
                      />
                    ) : (
                      <span className="w-10 h-10 rounded-full bg-monex-gradient text-white font-semibold text-xs flex items-center justify-center shrink-0 tracking-tight">
                        {getInitials(selectedUser?.name)}
                      </span>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] leading-tight truncate">
                        {selectedUser?.name || 'Select roommate'}
                      </span>
                      <span className="text-[12px] font-medium text-[#6B7580] dark:text-[#B0B8BF] leading-tight mt-0.5">
                        {selectedUser?.role === 'admin' ? 'Room Admin' : 'Roommate'}
                      </span>
                    </div>
                  </div>
                  <AppIcon
                    name="expand_more"
                    size={18}
                    className={`text-[#6B7580] dark:text-[#B0B8BF] transition-transform duration-150 ${
                      isProfileMenuOpen ? 'rotate-180 text-[#0E33F3] dark:text-[#2FDAFF]' : ''
                    }`}
                  />
                </button>

                {isProfileMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Select Profile"
                    className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 bg-white dark:bg-[#182634] rounded-[16px] border border-[#DCDFE3] dark:border-[#3E4C59] shadow-monex-card dark:shadow-monex-dark p-1.5"
                  >
                    <div className="max-h-56 overflow-y-auto no-scrollbar space-y-0.5">
                      {members.map((m) => {
                        const isSelected = selectedUser?.id === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              handleSelectTenant(m);
                              setIsProfileMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[12px] text-left transition-colors ${
                              isSelected
                                ? 'bg-[#0E33F3]/10 dark:bg-[#0E33F3]/25 text-[#0E33F3] dark:text-[#F5F6F7]'
                                : 'text-[#242D35] dark:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {m.avatar_url ? (
                                <img
                                  src={m.avatar_url}
                                  alt={m.name}
                                  className="w-8 h-8 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <span
                                  className={`w-8 h-8 rounded-full font-semibold text-[11px] flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'bg-[#0E33F3] text-white'
                                      : 'bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7]'
                                  }`}
                                >
                                  {getInitials(m.name)}
                                </span>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="text-[14px] font-semibold leading-tight truncate">
                                  {m.name}
                                </span>
                                <span className="text-[11px] font-medium text-[#6B7580] dark:text-[#B0B8BF] leading-tight mt-0.5">
                                  {m.role === 'admin' ? 'Room Admin' : 'Roommate'}
                                </span>
                              </div>
                            </div>
                            {isSelected && (
                              <AppIcon name="check" size={17} className="text-[#0E33F3] dark:text-[#2FDAFF]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* PIN Heading & 4 Structured Digit Slots */}
              <div className="text-center mb-4">
                <h2
                  id="pin-prompt"
                  className="text-[18px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tracking-[-0.01em]"
                >
                  Enter your 4-digit PIN
                </h2>
                <p className="text-[12.5px] text-[#6B7580] dark:text-[#B0B8BF] mt-0.5">
                  Signing in as {selectedUser?.name?.split(' ')[0] || 'your account'}
                </p>
              </div>

              <div
                id="pin-dots"
                className={`flex items-center justify-center gap-3 ${
                  isShaking ? 'animate-shake' : ''
                }`}
              >
                {[0, 1, 2, 3].map((idx) => {
                  const isFilled = idx < pin.length;
                  const isCurrent = idx === pin.length && !errorStatus && !successStatus && !loading;
                  return (
                    <div
                      key={idx}
                      data-index={idx}
                      className={`w-[52px] h-[56px] rounded-[14px] flex items-center justify-center transition-all duration-150 ${
                        errorStatus
                          ? 'bg-[#EF4E4E]/10 border-2 border-[#EF4E4E]'
                          : successStatus
                          ? 'bg-[#12B76A]/10 border-2 border-[#12B76A]'
                          : isCurrent
                          ? 'bg-white dark:bg-[#0F1B26] border-[1.5px] border-[#37ABFF] shadow-monex-focus'
                          : isFilled
                          ? 'bg-[#F5F6F7] dark:bg-[#242D35] border border-[#0E33F3]/40'
                          : 'bg-[#F5F6F7] dark:bg-[#242D35] border border-[#DCDFE3] dark:border-[#3E4C59]'
                      }`}
                    >
                      {isFilled ? (
                        <span
                          className={`w-3 h-3 rounded-full ${
                            errorStatus
                              ? 'bg-[#EF4E4E]'
                              : successStatus
                              ? 'bg-[#12B76A]'
                              : 'bg-[#0E33F3] dark:bg-[#2FDAFF]'
                          }`}
                        />
                      ) : isCurrent ? (
                        <span className="w-0.5 h-5 rounded-full bg-[#0E33F3] dark:bg-[#2FDAFF]" />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Status Feedback */}
              <div
                id="status-toast"
                className={`h-8 flex items-center justify-center mt-2 mb-2 transition-opacity duration-150 ${
                  errorStatus || successStatus ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {errorStatus ? (
                  <span className="text-[12.5px] font-semibold text-[#EF4E4E] flex items-center gap-1.5">
                    <AppIcon name="error" size={15} />
                    <span>{errorStatus}</span>
                  </span>
                ) : successStatus ? (
                  <span className="text-[12.5px] font-semibold text-[#12B76A] flex items-center gap-1.5">
                    <AppIcon name="check_circle" size={15} />
                    <span>{successStatus}</span>
                  </span>
                ) : null}
              </div>

              {/* Clean Monex 3x4 Keypad */}
              <div className="w-full max-w-[332px] grid grid-cols-3 gap-3 mt-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    data-val={digit}
                    disabled={loading}
                    onClick={() => handleKeyPress(digit)}
                    className="key-btn h-[58px] rounded-[16px] bg-[#F5F6F7] dark:bg-[#242D35] text-[#242D35] dark:text-[#F5F6F7] font-semibold text-[22px] tabular-nums flex items-center justify-center border border-[#DCDFE3]/80 dark:border-[#3E4C59] hover:bg-[#EBEEF0] dark:hover:bg-[#32414F] active:bg-[#0E33F3] active:text-white active:border-[#0E33F3] active:scale-[0.96] transition-all duration-100 disabled:opacity-50"
                  >
                    {digit}
                  </button>
                ))}

                <button
                  id="clear-btn"
                  type="button"
                  aria-label="Clear PIN"
                  disabled={loading || pin.length === 0}
                  onClick={handleClearPin}
                  className="key-btn h-[58px] rounded-[16px] flex items-center justify-center text-[13px] font-semibold text-[#6B7580] dark:text-[#9BA1A8] hover:text-[#242D35] dark:hover:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-[0.96] transition-all duration-100 disabled:opacity-35"
                >
                  Clear
                </button>

                <button
                  type="button"
                  data-val="0"
                  disabled={loading}
                  onClick={() => handleKeyPress('0')}
                  className="key-btn h-[58px] rounded-[16px] bg-[#F5F6F7] dark:bg-[#242D35] text-[#242D35] dark:text-[#F5F6F7] font-semibold text-[22px] tabular-nums flex items-center justify-center border border-[#DCDFE3]/80 dark:border-[#3E4C59] hover:bg-[#EBEEF0] dark:hover:bg-[#32414F] active:bg-[#0E33F3] active:text-white active:border-[#0E33F3] active:scale-[0.96] transition-all duration-100 disabled:opacity-50"
                >
                  0
                </button>

                <button
                  id="backspace-btn"
                  type="button"
                  aria-label="Delete Digit"
                  disabled={loading || pin.length === 0}
                  onClick={handleBackspace}
                  className="key-btn h-[58px] rounded-[16px] flex items-center justify-center text-[#6B7580] dark:text-[#9BA1A8] hover:text-[#242D35] dark:hover:text-[#F5F6F7] hover:bg-[#F5F6F7] dark:hover:bg-[#242D35] active:scale-[0.96] transition-all duration-100 disabled:opacity-35"
                >
                  <AppIcon name="backspace" size={21} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Bottom Prompt matching Figma register link */}
        <div className="pt-5 text-center">
          {members.length > 0 ? (
            <p className="text-[13px] text-[#6B7580] dark:text-[#9BA1A8]">
              New flatmate?{' '}
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="font-semibold text-[#0E33F3] dark:text-[#2FDAFF] hover:underline"
              >
                Register here
              </button>
            </p>
          ) : (
            <p className="text-[12px] text-[#9BA1A8]">Private shared flat ledger</p>
          )}
        </div>
      </div>

      {/* Enroll Modal */}
      {showRegisterModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B26]/55 backdrop-blur-[3px] flex items-center justify-center p-5"
          onClick={() => setShowRegisterModal(false)}
        >
          <div
            className="bg-white dark:bg-[#0F1B26] w-full max-w-sm rounded-[24px] border border-[#DCDFE3] dark:border-[#3E4C59] p-5 shadow-monex-card dark:shadow-monex-dark"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EBEEF0] dark:border-[#242D35]">
              <h3 className="text-[17px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                Enroll Flatmate
              </h3>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="w-8 h-8 rounded-full border border-[#B0B8BF]/60 dark:border-[#3E4C59] text-[#6B7580] dark:text-[#B0B8BF] flex items-center justify-center"
              >
                <AppIcon name="close" size={17} />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="monex-input w-full h-11 px-3.5 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] mb-1">
                  4-Digit Access PIN
                </label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className="monex-input w-full h-11 px-3.5 font-mono text-[14px] tracking-widest"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="+971 50 123 4567"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="monex-input w-full h-11 px-3.5 text-[14px]"
                />
              </div>

              {registerError && (
                <div className="text-[#EF4E4E] text-xs bg-[#EF4E4E]/10 px-3 py-2 rounded-[12px] font-medium">
                  {registerError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="h-11 rounded-[14px] bg-[#F5F6F7] dark:bg-[#242D35] border border-[#DCDFE3] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] text-[13px] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="h-11 rounded-[14px] bg-monex-cta text-white text-[13px] font-semibold uppercase tracking-wide shadow-monex-brand"
                >
                  {loading ? 'Enrolling...' : 'Enroll'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
