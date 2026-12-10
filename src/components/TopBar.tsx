import React from 'react';
import {
  Activity,
  FlaskConical,
  Home,
  Lock,
  LogOut,
  Pill,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Ticket,
  UserRound,
  Wifi,
} from 'lucide-react';
import { useHms } from '../store/hmsStore';
import type { RoleView, UserRole } from '../types/hms';

interface TopBarProps {
  activeRole: RoleView;
  onSelectRole: (role: RoleView) => void;
  onGoHome: () => void;
  onOpenLogin: (role?: UserRole) => void;
}

const ROLE_TABS: {
  id: RoleView;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  allowedFor: UserRole[];
}[] = [
  {
    id: 'patient',
    label: 'Patient Portal',
    shortLabel: 'Patient',
    icon: UserRound,
    allowedFor: ['patient', 'admin'],
  },
  {
    id: 'counter',
    label: 'Ticket Counter',
    shortLabel: 'Counter',
    icon: Ticket,
    allowedFor: ['doctor', 'admin'],
  },
  {
    id: 'doctor',
    label: 'Doctor Console',
    shortLabel: 'Doctor',
    icon: Stethoscope,
    allowedFor: ['doctor', 'admin'],
  },
  {
    id: 'lab',
    label: 'Laboratory System',
    shortLabel: 'Lab',
    icon: FlaskConical,
    allowedFor: ['doctor', 'admin'],
  },
  {
    id: 'pharmacy',
    label: 'Nearby Medical Store',
    shortLabel: 'Pharmacy',
    icon: Pill,
    allowedFor: ['patient', 'admin'],
  },
  {
    id: 'admin',
    label: 'Admin Console',
    shortLabel: 'Admin',
    icon: ShieldCheck,
    allowedFor: ['admin'],
  },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeRole,
  onSelectRole,
  onGoHome,
  onOpenLogin,
}) => {
  const { state, session, logout, syncMode, resetDemoData } = useHms();

  const activeQueueCount = state.queue.filter(
    (q) => q.status === 'Waiting' || q.status === 'In Consultation'
  ).length;
  const pendingLabCount = state.labOrders.filter(
    (l) => l.status !== 'Report Ready'
  ).length;

  const visibleTabs = session
    ? ROLE_TABS.filter((tab) => tab.allowedFor.includes(session.role))
    : ROLE_TABS;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand + Live Sync Indicator */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm hover:bg-[#0d655e] cursor-pointer"
              title="Back to MediSync Hospital Landing Page"
            >
              <Activity className="h-5 w-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onGoHome}
                  className="text-lg font-extrabold tracking-tight text-[#0F172A] hover:text-[#0F766E] cursor-pointer"
                >
                  MediSync <span className="text-[#0F766E]">HMS</span>
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#14B8A6] opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0F766E]" />
                  </span>
                  <Wifi className="h-3 w-3" />
                  {syncMode === 'supabase' ? 'Supabase Live' : 'Live Sync'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {session
                  ? `Signed in: ${session.name} (${session.role.toUpperCase()}${
                      session.department ? ` • ${session.department}` : ''
                    })`
                  : 'Demo Mode • Multi-Tab Real-Time Synchronization'}
              </p>
            </div>
          </div>

          {/* Right Controls: Home, RBAC Switch Role / Logout, Reset Demo */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Landing</span>
            </button>

            {session ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLogin(session.role)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E]/30 bg-[#CCFBF1]/40 px-3 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#CCFBF1] cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Switch Role
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    onGoHome();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-[#EF4444] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onOpenLogin('patient')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                Role Login
              </button>
            )}

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0F766E]/40 hover:bg-[#CCFBF1]/40 hover:text-[#0F766E] cursor-pointer"
              title="Restore initial seeded Indian hospital records across all tabs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo Data</span>
            </button>
          </div>
        </div>

        {/* Role-Filtered Navigation Tabs */}
        <div className="-mb-px flex items-center gap-1.5 overflow-x-auto pb-2.5 pt-1">
          <span className="mr-1 hidden text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:inline">
            {session ? `${session.role} Access:` : 'Quick Demo:'}
          </span>
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeRole === tab.id;
            const badge =
              tab.id === 'counter' || tab.id === 'doctor'
                ? activeQueueCount
                : tab.id === 'lab'
                  ? pendingLabCount
                  : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectRole(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0F766E] text-white shadow-sm'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-[#CCFBF1]/60 hover:text-[#0F766E]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {badge !== null && badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#0F766E] shadow-2xs'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
