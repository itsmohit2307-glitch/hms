import React, { useEffect, useState } from 'react';
import { Bell, Lock, ShieldAlert, X } from 'lucide-react';
import { HmsProvider, useHms } from './store/hmsStore';
import { LandingPage } from './components/LandingPage';
import { LoginModal } from './components/auth/LoginModal';
import { ROLE_TABS, TopBar } from './components/TopBar';
import { PatientPortal } from './components/modules/PatientPortal';
import { TicketCounter } from './components/modules/TicketCounter';
import { DoctorConsole } from './components/modules/DoctorConsole';
import { LaboratorySystem } from './components/modules/LaboratorySystem';
import { NearbyMedicalStore } from './components/modules/NearbyMedicalStore';
import { AdminConsole } from './components/modules/AdminConsole';
import type { RoleView, UserRole } from './types/hms';

export function canAccessView(role: UserRole, view: RoleView): boolean {
  const tab = ROLE_TABS.find((t) => t.id === view);
  return tab ? tab.allowedFor.includes(role) : false;
}

function getDefaultViewForRole(role: UserRole): RoleView {
  if (role === 'admin') return 'admin';
  if (role === 'doctor') return 'doctor';
  return 'patient';
}

const HmsWorkspace: React.FC = () => {
  const { session, toasts, dismissToast, syncMode, lastSyncAt } = useHms();

  const [showLanding, setShowLanding] = useState<boolean>(() => !session);
  const [loginModalRole, setLoginModalRole] = useState<UserRole | null>(null);
  const [activeRole, setActiveRole] = useState<RoleView>(() =>
    session ? getDefaultViewForRole(session.role) : 'patient'
  );
  const [selectedPatientId, setSelectedPatientId] = useState<string>(() =>
    session?.role === 'patient' ? session.userId : 'pat-1'
  );
  const [pharmacyRxId, setPharmacyRxId] = useState<string | null>(null);

  // Sync cross-tab session changes strictly into allowed workspace view
  useEffect(() => {
    if (!session) {
      setShowLanding(true);
      return;
    }
    setShowLanding(false);
    if (session.role === 'patient') {
      setSelectedPatientId(session.userId);
    }
    if (!canAccessView(session.role, activeRole)) {
      setActiveRole(getDefaultViewForRole(session.role));
    }
  }, [session?.role, session?.userId]);

  const handleAuthenticated = (role: UserRole, userId: string) => {
    setLoginModalRole(null);
    setShowLanding(false);
    if (role === 'patient') {
      setSelectedPatientId(userId);
    }
    setActiveRole(getDefaultViewForRole(role));
  };

  const handleSelectRoleView = (view: RoleView) => {
    if (!session) {
      setLoginModalRole(view === 'admin' ? 'admin' : view === 'doctor' || view === 'lab' || view === 'counter' ? 'doctor' : 'patient');
      return;
    }
    if (!canAccessView(session.role, view)) {
      setLoginModalRole(view === 'admin' ? 'admin' : 'doctor');
      return;
    }
    setActiveRole(view);
  };

  const handleJumpToPharmacy = (rxId: string) => {
    setPharmacyRxId(rxId);
    handleSelectRoleView('pharmacy');
  };

  const isViewAuthorized =
    session !== null && canAccessView(session.role, activeRole);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {!session || showLanding ? (
        <LandingPage onOpenLogin={(role) => setLoginModalRole(role)} />
      ) : (
        <>
          <TopBar
            activeRole={activeRole}
            onSelectRole={handleSelectRoleView}
            onGoHome={() => setShowLanding(true)}
            onOpenLogin={(role) => setLoginModalRole(role ?? session.role)}
          />

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {!isViewAuthorized ? (
              <div className="mx-auto mt-10 max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-[#EF4444]">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <h2 className="mt-3 text-base font-extrabold text-[#0F172A]">
                  Access Restricted
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Your current session (<strong>{session.role.toUpperCase()}</strong>) does not have permission to open this console.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLoginModalRole(activeRole === 'admin' ? 'admin' : 'doctor')
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Sign In with Required Role
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveRole(getDefaultViewForRole(session.role))
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
                  >
                    Return to Workspace
                  </button>
                </div>
              </div>
            ) : (
              <>
                {activeRole === 'patient' && (
                  <PatientPortal
                    selectedPatientId={selectedPatientId}
                    onSelectPatientId={setSelectedPatientId}
                    onJumpToPharmacy={handleJumpToPharmacy}
                  />
                )}
                {activeRole === 'counter' && <TicketCounter />}
                {activeRole === 'doctor' && (
                  <DoctorConsole
                    defaultDoctorId={
                      session.role === 'doctor' ? session.userId : undefined
                    }
                  />
                )}
                {activeRole === 'lab' && <LaboratorySystem />}
                {activeRole === 'pharmacy' && (
                  <NearbyMedicalStore initialRxId={pharmacyRxId} />
                )}
                {activeRole === 'admin' && <AdminConsole />}
              </>
            )}
          </main>

          <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500 no-print">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
              <p>
                <strong className="text-[#0F766E]">MediSync HMS</strong> •
                RBAC Protected Clinical Operations
              </p>
              <p>
                Sync Engine:{' '}
                <strong className="text-slate-700">
                  {syncMode === 'supabase'
                    ? 'Supabase PostgreSQL + Realtime'
                    : 'BroadcastChannel + localStorage'}
                </strong>{' '}
                • Last Sync:{' '}
                {new Date(lastSyncAt).toLocaleTimeString('en-IN')}
              </p>
            </div>
          </footer>
        </>
      )}

      {loginModalRole && (
        <LoginModal
          initialRole={loginModalRole}
          onClose={() => setLoginModalRole(null)}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {/* Live Cross-Module / Cross-Tab Sync Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 no-print">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-start gap-2.5 rounded-xl border border-[#14B8A6]/40 bg-[#0F172A] p-3.5 text-white shadow-xl"
            >
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" />
              <div className="flex-1 text-xs">
                <p className="font-bold text-[#CCFBF1]">{toast.module}</p>
                <p className="mt-0.5 text-slate-200">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-0.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <HmsProvider>
      <HmsWorkspace />
    </HmsProvider>
  );
}

export default App;
