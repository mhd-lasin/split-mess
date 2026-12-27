import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useDialog } from '../context/DialogContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { api, User, ExpensePool, BillingCycle } from '../lib/api.ts';
import { getInitials } from '../lib/format.ts';
import { AppIcon } from '../components/AppIcon.tsx';

interface ProfilePageProps {
  onLogout: () => void;
  pools?: ExpensePool[];
  cycle?: BillingCycle | null;
  onDataChanged?: () => void;
}

const POOL_CHIP_ICON: Record<string, string> = {
  MESS: 'shopping_basket',
  GAS: 'local_fire_department',
  WATER: 'water_drop',
  MAINTENANCE: 'build',
};

export const ProfilePage: React.FC<ProfilePageProps> = ({
  onLogout,
  pools = [],
  cycle: _cycle = null,
  onDataChanged,
}) => {
  const { user, updateUser, refreshUser } = useAuth();
  const { confirm } = useDialog();
  const { theme, setTheme } = useTheme();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [members, setMembers] = useState<User[]>([]);
  const [statusToast, setStatusToast] = useState<{
    message: string;
    type: 'error' | 'success' | 'info';
  } | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [isChangingPin, setIsChangingPin] = useState(false);

  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPin, setNewMemberPin] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'member' | 'admin'>('member');
  const [newMemberPoolIds, setNewMemberPoolIds] = useState<string[]>([]);
  const [isCreatingMember, setIsCreatingMember] = useState(false);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPinValue, setResetPinValue] = useState('');

  const isAdmin = user?.role === 'admin';

  const showToast = (message: string, type: 'error' | 'success' | 'info' = 'info') => {
    setStatusToast({ message, type });
    setTimeout(() => setStatusToast(null), 3000);
  };

  const loadMembers = useCallback(async () => {
    try {
      const res = await api.auth.getMembers();
      if (res.members) {
        setMembers(res.members);
      }
    } catch {
      // Fallback ignored
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    setPhoneInput(user?.phone || '');
  }, [user?.phone]);

  useEffect(() => {
    if (showAddMemberModal && pools.length > 0 && newMemberPoolIds.length === 0) {
      setNewMemberPoolIds(pools.map((p) => p.id));
    }
  }, [showAddMemberModal, pools, newMemberPoolIds.length]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];

    setIsUploadingAvatar(true);
    setStatusToast({ message: 'Uploading profile picture...', type: 'info' });

    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await api.auth.uploadAvatar(formData);
      updateUser({ ...user!, ...res.user });
      await refreshUser();
      await loadMembers();
      showToast('Profile picture updated!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to upload photo.', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    const ok = await confirm({
      title: 'Remove Profile Picture?',
      message: 'Your avatar will revert to your initials.',
      confirmLabel: 'Remove',
      tone: 'danger',
      icon: 'no_photography',
    });
    if (!ok) return;
    setIsUploadingAvatar(true);
    try {
      const res = await api.auth.deleteAvatar();
      updateUser({ ...user!, ...res.user });
      await refreshUser();
      await loadMembers();
      showToast('Profile picture removed.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to remove photo.', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSavePhone = async () => {
    try {
      const res = await api.auth.updateProfile({ phone: phoneInput });
      updateUser({ ...user!, ...res.user });
      setIsEditingPhone(false);
      await loadMembers();
      showToast('Contact info updated.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update phone.', 'error');
    }
  };

  const handleChangeOwnPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(currentPin) || !/^\d{4}$/.test(newPin)) {
      showToast('Both PINs must be 4 numeric digits.', 'error');
      return;
    }
    setIsChangingPin(true);
    try {
      await api.auth.changePin(currentPin, newPin);
      setCurrentPin('');
      setNewPin('');
      showToast('Your PIN has been updated!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update PIN.', 'error');
    } finally {
      setIsChangingPin(false);
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) {
      showToast('Please enter a name.', 'error');
      return;
    }
    if (!/^\d{4}$/.test(newMemberPin)) {
      showToast('PIN must be exactly 4 numeric digits.', 'error');
      return;
    }

    setIsCreatingMember(true);
    try {
      const res = await api.auth.createMember({
        name: newMemberName.trim(),
        pin: newMemberPin,
        phone: newMemberPhone.trim() || undefined,
        role: newMemberRole,
        poolIds: newMemberPoolIds,
      });

      setShowAddMemberModal(false);
      setNewMemberName('');
      setNewMemberPin('');
      setNewMemberPhone('');
      setNewMemberRole('member');
      setNewMemberPoolIds([]);
      await loadMembers();
      onDataChanged?.();
      showToast(`Roommate ${res.user.name} added!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to add roommate.', 'error');
    } finally {
      setIsCreatingMember(false);
    }
  };

  const handleTogglePool = async (member: User, poolId: string, currentlyEnrolled: boolean) => {
    try {
      await api.pools.setMemberEnrollment(poolId, member.id, !currentlyEnrolled);
      await loadMembers();
      if (member.id === user?.id) {
        await refreshUser();
      }
      onDataChanged?.();
      showToast(`Updated pool enrollment for ${member.name}.`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update pool.', 'error');
    }
  };

  const handleResetMemberPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !/^\d{4}$/.test(resetPinValue)) {
      showToast('New PIN must be exactly 4 digits.', 'error');
      return;
    }
    try {
      await api.auth.resetMemberPin(resetTarget.id, resetPinValue);
      showToast(`PIN reset for ${resetTarget.name}.`, 'success');
      setResetTarget(null);
      setResetPinValue('');
    } catch (err: any) {
      showToast(err.message || 'Failed to reset PIN.', 'error');
    }
  };

  const handleToggleMemberStatus = async (member: User) => {
    const nextActive = member.is_active === false;
    const actionLabel = nextActive ? 'Restore' : 'Remove';
    const ok = await confirm({
      title: `${actionLabel} ${member.name}?`,
      message: nextActive
        ? `${member.name} will be able to sign in and join expense splits again.`
        : `${member.name} will be signed out immediately and excluded from future pool splits.`,
      confirmLabel: actionLabel,
      tone: nextActive ? 'primary' : 'danger',
      icon: nextActive ? 'person_add' : 'person_off',
    });
    if (!ok) return;
    try {
      await api.auth.setMemberStatus(member.id, nextActive);
      await loadMembers();
      onDataChanged?.();
      showToast(`${member.name} ${nextActive ? 'reactivated' : 'deactivated'}.`, 'success');
    } catch (err: any) {
      showToast(err.message || `Failed to ${actionLabel} member.`, 'error');
    }
  };

  const myEnrolledPools = user?.enrolledPools || [];

  return (
    <div className="flex-1 flex flex-col relative w-full pt-[64px] bg-[#F5F6F7] dark:bg-[#242D35] max-w-[430px] mx-auto transition-colors duration-200">
      {/* 1. Upper Identity Header */}
      <div className="px-5 pt-6 pb-6 flex flex-col items-center text-center">
        {statusToast && (
          <div
            id="status-toast"
            className={`w-full mb-4 px-4 py-3 rounded-[14px] text-xs font-semibold flex items-center gap-2 border ${
              statusToast.type === 'error'
                ? 'bg-[#EF4E4E]/12 border-[#EF4E4E]/25 text-[#EF4E4E]'
                : statusToast.type === 'success'
                ? 'bg-[#0F1B26] dark:bg-white border-transparent text-white dark:text-[#242D35]'
                : 'bg-white dark:bg-[#0F1B26] border-[#DCDFE3] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7]'
            }`}
          >
            <AppIcon
              name={
                statusToast.type === 'error'
                  ? 'error'
                  : statusToast.type === 'success'
                  ? 'check_circle'
                  : 'info'
              }
              size={16}
            />
            <span>{statusToast.message}</span>
          </div>
        )}

        <div className="relative mb-3">
          <div className="w-[80px] h-[80px] rounded-full bg-monex-gradient text-white shadow-monex-brand ring-4 ring-white dark:ring-[#0F1B26] flex items-center justify-center text-[24px] font-bold tracking-tight overflow-hidden">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span>{getInitials(user?.name)}</span>
            )}
          </div>
          <input
            type="file"
            ref={avatarInputRef}
            accept="image/*"
            className="hidden"
            onChange={handleAvatarFileChange}
          />
          <button
            type="button"
            aria-label="Change profile photo"
            onClick={() => avatarInputRef.current?.click()}
            disabled={isUploadingAvatar}
            className="absolute -bottom-0.5 -right-0.5 w-8 h-8 bg-white dark:bg-[#0F1B26] text-[#242D35] dark:text-[#F5F6F7] border border-[#DCDFE3] dark:border-[#3E4C59] shadow-sm rounded-full flex items-center justify-center active:scale-95 transition-all"
            title="Upload / Change Profile Picture"
          >
            <AppIcon name="photo_camera" size={15} />
          </button>
        </div>

        <h2 className="text-[20px] font-semibold text-[#242D35] dark:text-[#F5F6F7] leading-tight">
          {user?.name}
        </h2>
        <p className="text-[13px] text-[#6B7580] dark:text-[#B0B8BF] mt-0.5">
          {isAdmin ? 'Shared Room Admin' : 'Room Member'}
        </p>

        <div className="flex items-center gap-4 mt-3">
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            className="text-[12.5px] font-semibold text-[#0E33F3] dark:text-[#2FDAFF] flex items-center gap-1"
          >
            <AppIcon name="upload" size={14} />
            <span>{user?.avatar_url ? 'Change photo' : 'Upload photo'}</span>
          </button>
          {user?.avatar_url && (
            <button
              type="button"
              onClick={handleRemoveAvatar}
              className="text-[12.5px] font-semibold text-[#EF4E4E] flex items-center gap-1"
            >
              <AppIcon name="delete" size={14} />
              <span>Remove</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Elevated Rounded White / Night Sheet */}
      <div className="flex-1 bg-white dark:bg-[#0F1B26] rounded-t-[24px] px-6 pt-6 pb-28 space-y-6 transition-colors duration-200">
        {/* Appearance Theme Switcher (Figma Visual Design Light / Dark!) */}
        <section className="rounded-[20px] bg-[#F5F6F7] dark:bg-[#182634] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                Appearance
              </h3>
              <p className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF]">
                Switch between Day &amp; Night themes
              </p>
            </div>
            <AppIcon name={theme === 'dark' ? 'dark_mode' : 'light_mode'} size={19} className="text-[#0E33F3] dark:text-[#2FDAFF]" />
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-[14px] bg-[#EBEEF0] dark:bg-[#242D35]">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`h-9 rounded-[11px] text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                theme === 'light'
                  ? 'bg-monex-gradient text-white shadow-monex-brand'
                  : 'text-[#6B7580] dark:text-[#B0B8BF]'
              }`}
            >
              <AppIcon name="light_mode" size={15} />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`h-9 rounded-[11px] text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                theme === 'dark'
                  ? 'bg-monex-gradient text-white shadow-monex-brand'
                  : 'text-[#6B7580] dark:text-[#B0B8BF]'
              }`}
            >
              <AppIcon name="dark_mode" size={15} />
              <span>Dark</span>
            </button>
          </div>
        </section>

        {/* Personal Details */}
        <section className="rounded-[20px] bg-[#F5F6F7] dark:bg-[#182634] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
              Personal Details
            </h3>
            {!isEditingPhone && (
              <button
                type="button"
                onClick={() => setIsEditingPhone(true)}
                className="inline-flex items-center gap-1 text-[#0E33F3] dark:text-[#2FDAFF] text-[12.5px] font-semibold"
              >
                <AppIcon name="edit" size={14} />
                <span>Edit</span>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-[#DCDFE3]/70 dark:border-[#32414F]">
            <label className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF] block">
              Mobile number
            </label>
            {isEditingPhone ? (
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="text"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="monex-input flex-1 h-11 px-3.5 bg-white dark:bg-[#0F1B26] text-[13.5px] font-mono"
                />
                <button
                  type="button"
                  onClick={handleSavePhone}
                  className="h-11 px-4 rounded-[14px] bg-monex-cta text-white text-[13px] font-semibold shadow-monex-brand"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between mt-1">
                <span className="text-[14.5px] font-semibold text-[#242D35] dark:text-[#F5F6F7] tabular-nums">
                  {user?.phone ? `UAE · ${user.phone}` : 'Not set'}
                </span>
                {user?.phone && (
                  <span className="text-[12px] font-semibold text-[#12B76A] flex items-center gap-1">
                    <AppIcon name="verified" size={15} />
                    <span>Verified</span>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#DCDFE3]/70 dark:border-[#32414F] space-y-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF]">
                Active pool enrolments
              </span>
              <span className="text-[12px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] tabular-nums">
                {myEnrolledPools.length} of {pools.length || 4}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {myEnrolledPools.length === 0 ? (
                <span className="col-span-2 text-xs text-[#6B7580] dark:text-[#B0B8BF]">
                  No active pools enrolled.
                </span>
              ) : (
                myEnrolledPools.map((p) => {
                  const icon = POOL_CHIP_ICON[p.code.toUpperCase()] || 'shopping_basket';
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-[12px] bg-white dark:bg-[#0F1B26] border border-[#DCDFE3]/80 dark:border-[#32414F] text-[#242D35] dark:text-[#F5F6F7]"
                    >
                      <AppIcon name={icon} size={16} className="text-[#0E33F3] dark:text-[#2FDAFF]" />
                      <span className="text-[12.5px] font-semibold truncate">{p.name}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Security PIN */}
        <section className="rounded-[20px] bg-[#F5F6F7] dark:bg-[#182634] p-4 space-y-3.5">
          <div>
            <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
              Security PIN
            </h3>
            <p className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF] mt-0.5">
              4-digit authentication for ledger access
            </p>
          </div>

          <form onSubmit={handleChangeOwnPin} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[12px] font-medium text-[#6B7580] dark:text-[#B0B8BF] block">
                  Current PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                  className="monex-input w-full h-11 px-3.5 bg-white dark:bg-[#0F1B26] text-sm font-mono tracking-widest"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[12px] font-medium text-[#6B7580] dark:text-[#B0B8BF] block">
                  New PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className="monex-input w-full h-11 px-3.5 bg-white dark:bg-[#0F1B26] text-sm font-mono tracking-widest"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isChangingPin}
              className="w-full h-12 rounded-[14px] bg-monex-cta text-white text-[14px] font-semibold uppercase tracking-[0.03em] shadow-monex-brand active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <AppIcon name="key" size={16} />
              <span>{isChangingPin ? 'Updating PIN...' : 'Update Security PIN'}</span>
            </button>
          </form>
        </section>

        {/* Admin: Roommates & Pools Management */}
        {isAdmin && (
          <section className="rounded-[20px] bg-[#F5F6F7] dark:bg-[#182634] overflow-hidden">
            <div className="p-4 flex items-center justify-between gap-2 border-b border-[#DCDFE3]/70 dark:border-[#32414F]">
              <div>
                <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                  Roommates &amp; Pools ({members.filter((m) => m.is_active !== false).length})
                </h3>
                <p className="text-[12px] text-[#6B7580] dark:text-[#B0B8BF] mt-0.5">
                  Manage members and pool allocations
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddMemberModal(true)}
                className="h-9 px-3 rounded-[12px] bg-[#0E33F3] text-white text-[12px] font-semibold flex items-center gap-1 active:scale-95 transition-all shrink-0"
              >
                <AppIcon name="person_add" size={15} />
                <span>Add</span>
              </button>
            </div>

            <div className="divide-y divide-[#DCDFE3]/60 dark:divide-[#32414F]">
              {members.map((member) => {
                const enrolledIds = new Set((member.enrolledPools || []).map((p) => p.id));
                const isInactive = member.is_active === false;

                return (
                  <div
                    key={member.id}
                    className={`p-4 space-y-3 ${isInactive ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-[12px] flex items-center justify-center font-semibold text-xs shrink-0 ${
                            member.id === user?.id
                              ? 'bg-monex-gradient text-white'
                              : 'bg-[#EBEEF0] dark:bg-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7]'
                          }`}
                        >
                          {getInitials(member.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[14px] font-semibold text-[#242D35] dark:text-[#F5F6F7] truncate">
                              {member.name}
                            </span>
                            <span className="text-[11.5px] text-[#6B7580] dark:text-[#B0B8BF]">
                              · {member.role === 'admin' ? 'Admin' : 'Member'}
                            </span>
                            {isInactive && (
                              <span className="text-[11px] text-[#9BA1A8]">· Archived</span>
                            )}
                          </div>
                          {member.phone && (
                            <p className="text-[12px] text-[#6B7580] dark:text-[#9BA1A8] tabular-nums mt-0.5">
                              {member.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {!isInactive && (
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(member);
                              setResetPinValue('');
                            }}
                            className="h-7 px-2.5 rounded-[8px] bg-white dark:bg-[#0F1B26] border border-[#DCDFE3] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] text-[11px] font-semibold"
                          >
                            Reset PIN
                          </button>
                        )}
                        {member.id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => handleToggleMemberStatus(member)}
                            className={`h-7 px-2.5 rounded-[8px] text-[11px] font-semibold ${
                              isInactive
                                ? 'text-[#12B76A] hover:bg-[#12B76A]/10'
                                : 'text-[#EF4E4E] hover:bg-[#EF4E4E]/10'
                            }`}
                          >
                            {isInactive ? 'Restore' : 'Remove'}
                          </button>
                        )}
                      </div>
                    </div>

                    {!isInactive && pools.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {pools.map((pool) => {
                          const active = enrolledIds.has(pool.id);
                          const shortLabel = pool.name.split('/')[0].split(' ')[0];
                          return (
                            <button
                              key={pool.id}
                              type="button"
                              onClick={() => handleTogglePool(member, pool.id, active)}
                              className={`inline-flex items-center px-2.5 h-7 rounded-[8px] text-[11.5px] font-semibold border transition-colors ${
                                active
                                  ? 'bg-[#0E33F3]/12 border-[#0E33F3]/25 text-[#0E33F3] dark:text-[#2FDAFF]'
                                  : 'bg-white dark:bg-[#0F1B26] border-[#DCDFE3] dark:border-[#3E4C59] text-[#9BA1A8] line-through'
                              }`}
                            >
                              {shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Sign Out */}
        <section className="space-y-3 pt-1">
          <button
            type="button"
            onClick={async () => {
              const ok = await confirm({
                title: 'Sign Out?',
                message: 'You will need your 4-digit PIN to sign back in.',
                confirmLabel: 'Sign Out',
                tone: 'danger',
                icon: 'logout',
              });
              if (ok) {
                onLogout();
              }
            }}
            className="w-full h-12 rounded-[14px] bg-[#EF4E4E]/10 hover:bg-[#EF4E4E]/15 text-[#EF4E4E] border border-[#EF4E4E]/25 text-[14px] font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <AppIcon name="logout" size={17} />
            <span>Sign Out</span>
          </button>
          <p className="text-center text-[11.5px] text-[#9BA1A8]">
            Split Mess · Shared Room Expense Ledger
          </p>
        </section>
      </div>

      {/* Add Member Modal (Admin) */}
      {showAddMemberModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B26]/60 backdrop-blur-[3px] flex items-center justify-center p-5"
          onClick={() => setShowAddMemberModal(false)}
        >
          <div
            className="bg-white dark:bg-[#0F1B26] w-full max-w-sm rounded-[24px] border border-[#DCDFE3] dark:border-[#3E4C59] p-5 shadow-monex-card dark:shadow-monex-dark space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEEF0] dark:border-[#242D35]">
              <h3 className="text-[16px] font-semibold text-[#242D35] dark:text-[#F5F6F7]">
                Add New Roommate
              </h3>
              <button
                type="button"
                onClick={() => setShowAddMemberModal(false)}
                className="w-8 h-8 rounded-full border border-[#B0B8BF]/70 dark:border-[#3E4C59] text-[#6B7580] dark:text-[#B0B8BF] flex items-center justify-center"
              >
                <AppIcon name="close" size={17} />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="flex flex-col gap-3.5">
              <div>
                <label className="text-[12.5px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Roommate full name"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="monex-input w-full h-11 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="text-[12.5px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] block mb-1">
                  Initial 4-Digit PIN *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  placeholder="4 digits"
                  value={newMemberPin}
                  onChange={(e) => setNewMemberPin(e.target.value.replace(/\D/g, ''))}
                  className="monex-input w-full h-11 px-3.5 text-sm font-mono tracking-widest"
                />
              </div>

              <div>
                <label className="text-[12.5px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] block mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="+971 50 000 0000"
                  value={newMemberPhone}
                  onChange={(e) => setNewMemberPhone(e.target.value)}
                  className="monex-input w-full h-11 px-3.5 text-sm font-mono"
                />
              </div>

              {pools.length > 0 && (
                <div>
                  <label className="text-[12.5px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] block mb-1.5">
                    Enrolled Expense Pools
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {pools.map((p) => {
                      const checked = newMemberPoolIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setNewMemberPoolIds((prev) =>
                              checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                            )
                          }
                          className={`text-xs px-3 py-1.5 rounded-full font-semibold ${
                            checked
                              ? 'bg-[#0E33F3] text-white'
                              : 'bg-[#F5F6F7] dark:bg-[#242D35] border border-[#DCDFE3] dark:border-[#3E4C59] text-[#6B7580] dark:text-[#B0B8BF]'
                          }`}
                        >
                          {p.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="text-[12.5px] font-semibold text-[#6B7580] dark:text-[#B0B8BF] block mb-1.5">
                  Role
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewMemberRole('member')}
                    className={`h-10 rounded-[12px] text-xs font-semibold border ${
                      newMemberRole === 'member'
                        ? 'bg-[#0E33F3] text-white border-[#0E33F3]'
                        : 'bg-[#F5F6F7] dark:bg-[#242D35] text-[#6B7580] dark:text-[#B0B8BF] border-[#DCDFE3] dark:border-[#3E4C59]'
                    }`}
                  >
                    Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMemberRole('admin')}
                    className={`h-10 rounded-[12px] text-xs font-semibold border ${
                      newMemberRole === 'admin'
                        ? 'bg-[#0E33F3] text-white border-[#0E33F3]'
                        : 'bg-[#F5F6F7] dark:bg-[#242D35] text-[#6B7580] dark:text-[#B0B8BF] border-[#DCDFE3] dark:border-[#3E4C59]'
                    }`}
                  >
                    Admin
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isCreatingMember}
                className="w-full h-12 bg-monex-cta text-white rounded-[14px] text-sm font-semibold uppercase tracking-wide mt-1 shadow-monex-brand"
              >
                {isCreatingMember ? 'Adding Roommate...' : 'Save Roommate'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Reset PIN Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B26]/60 backdrop-blur-[3px] flex items-center justify-center p-5"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="bg-white dark:bg-[#0F1B26] w-full max-w-xs rounded-[24px] border border-[#DCDFE3] dark:border-[#3E4C59] p-5 shadow-monex-card dark:shadow-monex-dark space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[15px] font-semibold text-[#242D35] dark:text-[#F5F6F7] text-center">
              Reset PIN for {resetTarget.name}
            </h3>
            <form onSubmit={handleResetMemberPin} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                placeholder="New 4-digit PIN"
                value={resetPinValue}
                onChange={(e) => setResetPinValue(e.target.value.replace(/\D/g, ''))}
                className="monex-input w-full h-11 px-3 text-sm font-mono tracking-widest text-center"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="h-10 rounded-[12px] bg-[#F5F6F7] dark:bg-[#242D35] border border-[#DCDFE3] dark:border-[#3E4C59] text-[#242D35] dark:text-[#F5F6F7] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-[12px] bg-monex-cta text-white text-xs font-semibold shadow-monex-brand"
                >
                  Reset PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
