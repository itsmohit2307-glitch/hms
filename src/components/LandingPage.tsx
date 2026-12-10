import React from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FlaskConical,
  HeartPulse,
  Lock,
  Microscope,
  Pill,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Ticket,
  UserRound,
  Wifi,
} from 'lucide-react';
import { useHms } from '../store/hmsStore';
import type { RoleView, UserRole } from '../types/hms';

interface LandingPageProps {
  onOpenLogin: (defaultRole: UserRole) => void;
  onQuickDemoPortal: (roleView: RoleView) => void;
}

const CAPABILITIES: {
  title: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  targetRole: UserRole;
  targetView: RoleView;
  tag: string;
}[] = [
  {
    title: 'OPD Live Queue & Triage',
    desc: 'Unified online & walk-in counter where Emergency tokens automatically jump to the front of the waiting queue.',
    icon: Ticket,
    targetRole: 'admin',
    targetView: 'counter',
    tag: 'Real-Time',
  },
  {
    title: 'Smart Symptom Triage',
    desc: 'AI-assisted symptom screening auto-suggests the right specialist department and clinical priority before booking.',
    icon: Sparkles,
    targetRole: 'patient',
    targetView: 'patient',
    tag: 'Auto-Route',
  },
  {
    title: 'Digital Health Vault & QR Slip',
    desc: 'ABHA-linked patient history, downloadable lab reports, allergy alerts, and scannable QR OPD token passes.',
    icon: QrCode,
    targetRole: 'patient',
    targetView: 'patient',
    tag: 'ABHA Ready',
  },
  {
    title: 'Doctor Consultation & e-Rx',
    desc: 'Live vitals editor, drug-allergy conflict alerts, and 1-click digital prescription dispatch to patient & pharmacy.',
    icon: Stethoscope,
    targetRole: 'doctor',
    targetView: 'doctor',
    tag: 'Safety Check',
  },
  {
    title: 'Laboratory Diagnostics',
    desc: 'Orders sync directly from doctor prescriptions with a 3-stage Sample Pending → Processing → Report Ready pipeline.',
    icon: Microscope,
    targetRole: 'doctor',
    targetView: 'lab',
    tag: 'NABL Flow',
  },
  {
    title: 'Generic Pharmacy Sync',
    desc: 'Check real-time stock across nearby stores like Jan Aushadhi Kendra and save up to 78% with exact generic salts.',
    icon: Pill,
    targetRole: 'patient',
    targetView: 'pharmacy',
    tag: 'Save 78%',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Symptom Check & Token',
    desc: 'Enter symptoms or pick a department slot online or at the walk-in counter to receive an instant QR OPD token.',
  },
  {
    step: '02',
    title: 'Live Queue & Wait ETA',
    desc: 'Track the currently serving token, queue position, and real-time estimated wait time across waiting room screens.',
  },
  {
    step: '03',
    title: 'Doctor Consult & e-Rx',
    desc: 'Doctor reviews vitals and allergy warnings, orders diagnostic tests, and dispatches a QR-coded prescription in 1 click.',
  },
  {
    step: '04',
    title: 'Lab & Pharmacy Fulfillment',
    desc: 'Published lab reports sync back to the Health Vault while nearby medical stores compare branded vs. generic salts.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenLogin,
  onQuickDemoPortal,
}) => {
  const { state, sortedQueue, currentlyServing, syncMode } = useHms();

  const activeDoctorsCount = state.doctors.filter(
    (d) => d.status !== 'On Leave'
  ).length;
  const waitingCount = sortedQueue.filter((q) => q.status === 'Waiting').length;
  const avgWaitMins = Math.max(4, waitingCount * 6);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Public Landing Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">
                  MediSync <span className="text-[#0F766E]">HMS</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                  <Wifi className="h-3 w-3" />
                  {syncMode === 'supabase' ? 'Supabase Live' : 'Live Sync'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Connected Clinical OPD, Lab & Pharmacy Platform
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex">
            <a href="#capabilities" className="hover:text-[#0F766E]">
              Capabilities
            </a>
            <a href="#departments" className="hover:text-[#0F766E]">
              Departments & Doctors
            </a>
            <a href="#how-it-works" className="hover:text-[#0F766E]">
              How It Works
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickDemoPortal('patient')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#0F766E]/40 hover:bg-[#CCFBF1]/40 hover:text-[#0F766E] cursor-pointer"
            >
              Demo Portals
            </button>
            <button
              type="button"
              onClick={() => onOpenLogin('patient')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0d655e] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              Login Portal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-[#F8FAFC] to-[#CCFBF1]/25 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#14B8A6]/40 bg-[#CCFBF1]/60 px-3.5 py-1.5 text-xs font-bold text-[#0F766E]">
                  <HeartPulse className="h-4 w-4" />
                  ABHA-Ready Real-Time Hospital Operations Suite
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl sm:leading-[1.12]">
                  Zero-Friction OPD Queues,{' '}
                  <span className="text-[#0F766E]">Instant Triage</span> &
                  Connected Diagnostics.
                </h1>

                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  MediSync HMS unifies Patient Booking, Reception Triage, Doctor
                  e-Prescriptions, Laboratory Reporting, and Generic Medicine
                  Price Comparison in one synchronized clinical workspace —
                  complete with live multi-tab sync.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenLogin('patient')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0d655e] cursor-pointer"
                  >
                    <UserRound className="h-4 w-4" />
                    Book OPD Token / Patient Login
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('doctor')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-[#0F172A] shadow-2xs transition hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
                  >
                    <Stethoscope className="h-4 w-4 text-[#0F766E]" />
                    Doctor & Admin Login
                  </button>
                </div>

                {/* Live Hospital Status Strip */}
                <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Now Serving
                    </p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-[#0F766E]">
                      {currentlyServing ? `#${currentlyServing.tokenNumber}` : 'Ready'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Active OPDs
                    </p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-[#0F172A]">
                      {activeDoctorsCount} / {state.doctors.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                    <p className="text-[11px] font-semibold text-slate-500">
                      In Queue
                    </p>
                    <p className="mt-1 font-mono text-xl font-extrabold text-[#F59E0B]">
                      {waitingCount} Waiting
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Avg Wait ETA
                    </p>
                    <p className="mt-1 flex items-center gap-1 font-mono text-xl font-extrabold text-[#0F172A]">
                      <Clock className="h-4 w-4 text-[#14B8A6]" />~{avgWaitMins}m
                    </p>
                  </div>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-slate-200 bg-[#0F172A] p-6 text-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-700/80 pb-3.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6] animate-ping" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#CCFBF1]">
                        Live Hospital Pulse
                      </span>
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                      BroadcastChannel Active
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {sortedQueue
                      .filter(
                        (q) =>
                          q.status === 'In Consultation' || q.status === 'Waiting'
                      )
                      .slice(0, 3)
                      .map((entry) => {
                        const pat = state.patients.find(
                          (p) => p.id === entry.patientId
                        );
                        const doc = state.doctors.find(
                          (d) => d.id === entry.doctorId
                        );
                        return (
                          <div
                            key={entry.id}
                            className={`flex items-center justify-between rounded-xl border px-3.5 py-3 ${
                              entry.status === 'In Consultation'
                                ? 'border-[#14B8A6]/50 bg-[#0F766E]/30'
                                : 'border-slate-700 bg-slate-800/70'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-lg font-extrabold text-[#CCFBF1]">
                                #{entry.tokenNumber}
                              </span>
                              <div>
                                <p className="text-xs font-bold text-white">
                                  {pat?.name}
                                </p>
                                <p className="text-[11px] text-slate-300">
                                  {doc?.name} • {doc?.roomNumber}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                entry.status === 'In Consultation'
                                  ? 'bg-[#14B8A6] text-[#0F172A]'
                                  : entry.priority === 'Emergency'
                                    ? 'bg-[#EF4444] text-white'
                                    : 'bg-amber-400/20 text-amber-300'
                              }`}
                            >
                              {entry.status === 'In Consultation'
                                ? 'In OPD'
                                : entry.priority}
                            </span>
                          </div>
                        );
                      })}
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-700/80 pt-4 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenLogin('patient')}
                      className="rounded-xl bg-slate-800 px-2 py-2.5 text-[11px] font-bold text-[#CCFBF1] hover:bg-[#0F766E] cursor-pointer"
                    >
                      Patient Login
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLogin('doctor')}
                      className="rounded-xl bg-slate-800 px-2 py-2.5 text-[11px] font-bold text-[#CCFBF1] hover:bg-[#0F766E] cursor-pointer"
                    >
                      Doctor Login
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLogin('admin')}
                      className="rounded-xl bg-slate-800 px-2 py-2.5 text-[11px] font-bold text-[#CCFBF1] hover:bg-[#0F766E] cursor-pointer"
                    >
                      Admin Login
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities / Modules Grid */}
        <section id="capabilities" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                Connected Clinical Modules
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                Everything Required for End-to-End OPD & Diagnostics
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onQuickDemoPortal('counter')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
            >
              Launch Unauthenticated Demo Switcher
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-[#0F766E]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                        {cap.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-[#0F172A]">
                      {cap.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {cap.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickDemoPortal(cap.targetView)}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] group-hover:underline cursor-pointer"
                  >
                    Open Module
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Departments & Specialists Preview */}
        <section
          id="departments"
          className="border-y border-slate-200 bg-white py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  Live Specialist Roster
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                  Departments & OPD Consultation Rooms
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Updated live from Admin Console doctor & slot schedules
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {state.doctors.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#CCFBF1] px-2.5 py-1 text-[11px] font-bold text-[#0F766E]">
                        {doc.department}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {doc.roomNumber}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-extrabold text-[#0F172A]">
                      {doc.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {doc.qualification}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {doc.rating} ({doc.experienceYears}y)
                      </span>
                      <span className="font-mono text-sm font-extrabold text-[#0F766E]">
                        ₹{doc.consultationFee}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        doc.status === 'On Leave'
                          ? 'text-[#EF4444]'
                          : doc.status === 'On Break'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          doc.status === 'On Leave'
                            ? 'bg-[#EF4444]'
                            : doc.status === 'On Break'
                              ? 'bg-[#F59E0B]'
                              : 'bg-emerald-500'
                        }`}
                      />
                      {doc.status}
                    </span>
                    <button
                      type="button"
                      disabled={doc.status === 'On Leave'}
                      onClick={() => onOpenLogin('patient')}
                      className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0d655e] disabled:opacity-40 cursor-pointer"
                    >
                      Book OPD
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              End-to-End Patient Journey
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              How MediSync Synchronizes Every Desk
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <span className="font-mono text-2xl font-extrabold text-[#14B8A6]">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Trust & Compliance Strip */}
        <section className="border-t border-slate-200 bg-[#0F172A] py-8 text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#CCFBF1]">
                <ShieldCheck className="h-4 w-4 text-[#14B8A6]" />
                ABHA Health ID Compatible
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#CCFBF1]">
                <ShieldAlert className="h-4 w-4 text-[#EF4444]" />
                Clinical Drug-Allergy Guardrails
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#CCFBF1]">
                <CheckCircle2 className="h-4 w-4 text-[#14B8A6]" />
                BroadcastChannel + localStorage Live Sync
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#CCFBF1]">
                <FlaskConical className="h-4 w-4 text-[#14B8A6]" />
                NABL-Style Diagnostic Pipeline
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              <Building2 className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
              Simulation Notice: Pre-seeded Indian clinical records are used for live hackathon & workflow demonstration.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
