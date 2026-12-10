import React, { useState } from 'react';
import {
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import { DEMO_CREDENTIALS } from '../../data/seedData';
import { useHms } from '../../store/hmsStore';
import type { UserRole } from '../../types/hms';

interface LoginModalProps {
  initialRole?: UserRole;
  onClose: () => void;
  onAuthenticated: (role: UserRole, userId: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  initialRole = 'patient',
  onClose,
  onAuthenticated,
}) => {
  const { state, login } = useHms();

  const [role, setRole] = useState<UserRole>(initialRole);
  const [identifier, setIdentifier] = useState(
    DEMO_CREDENTIALS[initialRole].identifier
  );
  const [secret, setSecret] = useState(DEMO_CREDENTIALS[initialRole].secret);
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    state.doctors[0]?.id ?? 'doc-1'
  );
  const [selectedPatientId, setSelectedPatientId] = useState(
    state.patients[0]?.id ?? 'pat-1'
  );
  const [error, setError] = useState('');

  const handleRoleTab = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    setIdentifier(DEMO_CREDENTIALS[nextRole].identifier);
    setSecret(DEMO_CREDENTIALS[nextRole].secret);
  };

  const handleAutofill = (targetRole: UserRole) => {
    setRole(targetRole);
    setError('');
    setIdentifier(DEMO_CREDENTIALS[targetRole].identifier);
    setSecret(DEMO_CREDENTIALS[targetRole].secret);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !secret.trim()) {
      setError('Please enter your ID / Phone and OTP or Password.');
      return;
    }

    if (role === 'patient') {
      const matched =
        state.patients.find(
          (p) =>
            p.id === selectedPatientId ||
            p.abhaId === identifier.trim() ||
            p.phone.includes(identifier.trim())
        ) ?? state.patients[0];

      login({
        role: 'patient',
        userId: matched.id,
        name: matched.name,
        identifier: matched.abhaId,
        loggedInAt: new Date().toISOString(),
      });
      onAuthenticated('patient', matched.id);
      return;
    }

    if (role === 'doctor') {
      const matchedDoc =
        state.doctors.find((d) => d.id === selectedDoctorId) ??
        state.doctors[0];

      login({
        role: 'doctor',
        userId: matchedDoc.id,
        name: matchedDoc.name,
        department: matchedDoc.department,
        identifier: identifier.trim(),
        loggedInAt: new Date().toISOString(),
      });
      onAuthenticated('doctor', matchedDoc.id);
      return;
    }

    login({
      role: 'admin',
      userId: DEMO_CREDENTIALS.admin.userId,
      name: DEMO_CREDENTIALS.admin.name,
      department: 'Administration',
      identifier: identifier.trim(),
      loggedInAt: new Date().toISOString(),
    });
    onAuthenticated('admin', DEMO_CREDENTIALS.admin.userId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="my-8 w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A]">
                MediSync RBAC Portal Login
              </h2>
              <p className="text-xs text-slate-500">
                Role-based workspace synced across tabs via BroadcastChannel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Role Selector Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1">
          {(
            [
              { id: 'patient', label: 'Patient', icon: UserRound },
              { id: 'doctor', label: 'Doctor', icon: Stethoscope },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = role === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleRoleTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F766E] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 1-Click Demo Credential Autofill Bar */}
        <div className="mt-4 rounded-xl border border-[#14B8A6]/40 bg-[#CCFBF1]/35 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F766E]">
            <Sparkles className="h-3.5 w-3.5" />
            Quick Demo Credential Autofill (Hackathon / Jury Testing)
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleAutofill('patient')}
              className="rounded-lg border border-[#0F766E]/25 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F766E] hover:bg-[#CCFBF1]/40 cursor-pointer"
            >
              Autofill Patient
            </button>
            <button
              type="button"
              onClick={() => handleAutofill('doctor')}
              className="rounded-lg border border-[#0F766E]/25 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F766E] hover:bg-[#CCFBF1]/40 cursor-pointer"
            >
              Autofill Doctor
            </button>
            <button
              type="button"
              onClick={() => handleAutofill('admin')}
              className="rounded-lg border border-[#0F766E]/25 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0F766E] hover:bg-[#CCFBF1]/40 cursor-pointer"
            >
              Autofill Admin
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {role === 'patient' && (
            <div>
              <label className="text-xs font-bold text-slate-700">
                Patient Profile (Family / Demo Account)
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => {
                  setSelectedPatientId(e.target.value);
                  const pat = state.patients.find(
                    (p) => p.id === e.target.value
                  );
                  if (pat) setIdentifier(pat.abhaId);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              >
                {state.patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ABHA: {p.abhaId}
                  </option>
                ))}
              </select>
            </div>
          )}

          {role === 'doctor' && (
            <div>
              <label className="text-xs font-bold text-slate-700">
                Select Specialist Profile
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              >
                {state.doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.department} • {d.roomNumber})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700">
              {role === 'patient'
                ? 'ABHA ID / Phone / Email'
                : role === 'doctor'
                  ? 'Doctor Staff ID / Email'
                  : 'Admin Staff ID / Email'}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-hidden"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">
              {role === 'patient' ? 'OTP / Passcode' : 'Staff Password'}
            </label>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-9 pr-3 font-mono text-xs font-semibold text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-hidden"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-[#EF4444]">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0d655e] cursor-pointer"
          >
            Sign In to {role.charAt(0).toUpperCase() + role.slice(1)} Workspace
          </button>
        </form>
      </div>
    </div>
  );
};
