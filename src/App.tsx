import React, { useState } from 'react';
import { Bell, X } from 'lucide-react';
import { HmsProvider, useHms } from './store/hmsStore';
import { TopBar } from './components/TopBar';
import { PatientPortal } from './components/modules/PatientPortal';
import { TicketCounter } from './components/modules/TicketCounter';
import { DoctorConsole } from './components/modules/DoctorConsole';
import { LaboratorySystem } from './components/modules/LaboratorySystem';
import { NearbyMedicalStore } from './components/modules/NearbyMedicalStore';
import type { RoleView } from './types/hms';

const HmsWorkspace: React.FC = () => {
  const { toasts, dismissToast, syncMode, lastSyncAt } = useHms();
  const [activeRole, setActiveRole] = useState<RoleView>('patient');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('pat-1');
  const [pharmacyRxId, setPharmacyRxId] = useState<string | null>(null);

  const handleJumpToPharmacy = (rxId: string) => {
    setPharmacyRxId(rxId);
    setActiveRole('pharmacy');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar activeRole={activeRole} onSelectRole={setActiveRole} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeRole === 'patient' && (
          <PatientPortal
            selectedPatientId={selectedPatientId}
            onSelectPatientId={setSelectedPatientId}
            onJumpToPharmacy={handleJumpToPharmacy}
          />
        )}
        {activeRole === 'counter' && <TicketCounter />}
        {activeRole === 'doctor' && <DoctorConsole />}
        {activeRole === 'lab' && <LaboratorySystem />}
        {activeRole === 'pharmacy' && (
          <NearbyMedicalStore initialRxId={pharmacyRxId} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500 no-print">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <p>
            <strong className="text-[#0F766E]">MediSync HMS</strong> • Clinical
            OPD, Triage, Lab & Generic Pharmacy Suite
          </p>
          <p>
            Sync Engine:{' '}
            <strong className="text-slate-700">
              {syncMode === 'supabase'
                ? 'Supabase PostgreSQL + Realtime'
                : 'Zero-Config BroadcastChannel + localStorage'}
            </strong>{' '}
            • Last Sync: {new Date(lastSyncAt).toLocaleTimeString('en-IN')}
          </p>
        </div>
      </footer>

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
