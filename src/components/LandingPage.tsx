import React from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  FlaskConical,
  Lock,
  Pill,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Wifi,
} from 'lucide-react';
import { useHms } from '../store/hmsStore';
import type { UserRole } from '../types/hms';

interface LandingPageProps {
  onOpenLogin: (defaultRole: UserRole) => void;
}

const CORE_MODULES: {
  title: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  requiredRole: UserRole;
  badge: string;
}[] = [
  {
    title: 'Patient Queue & Triage',
    desc: 'Book OPD slots with smart symptom triage, track live queue tokens, and download QR passes.',
    icon: UserRound,
    requiredRole: 'patient',
    badge: 'Patient Access',
  },
  {
    title: 'Doctor OPD & e-Rx',
    desc: 'Priority-sorted queue (Emergency > Senior > Normal), allergy conflict alerts, and 1-click Rx dispatch.',
    icon: Stethoscope,
    requiredRole: 'doctor',
    badge: 'Doctor Login',
  },
  {
    title: 'Lab Reports',
    desc: 'Auto-synced diagnostic orders, sample pipeline tracking, and instant reference-range report publishing.',
    icon: FlaskConical,
    requiredRole: 'doctor',
    badge: 'Staff Login',
  },
  {
    title: 'Generic Pharmacy',
    desc: 'Compare prescribed brands against exact generic salt alternatives and reserve stock at nearby stores.',
    icon: Pill,
    requiredRole: 'patient',
    badge: 'Patient Access',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenLogin }) => {
  const { sortedQueue, currentlyServing, syncMode } = useHms();

  const waitingTokens = sortedQueue.filter((q) => q.status === 'Waiting');
  const nextWaiting = waitingTokens[0];
  const avgWaitMins = waitingTokens.length === 0 ? 0 : waitingTokens.length * 6;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-xs">
              <Activity className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
                MediSync <span className="text-[#0F766E]">HMS</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                <Wifi className="h-3 w-3" />
                {syncMode === 'supabase' ? 'Supabase Live' : 'Live Sync'}
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 sm:flex">
            <a href="#live-queue" className="hover:text-[#0F766E]">
              Live Queue
            </a>
            <a href="#modules" className="hover:text-[#0F766E]">
              Modules
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onOpenLogin('patient')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0d655e] cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            Login
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Focused Hero Section */}
        <section
          id="live-queue"
          className="border-b border-slate-200 bg-gradient-to-b from-white to-[#F8FAFC] py-12 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFBF1]/70 px-3 py-1 text-xs font-bold text-[#0F766E]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Role-Based Clinical Operations & Live Multi-Tab Sync
                </span>

                <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl">
                  Real-Time OPD Queues,{' '}
                  <span className="text-[#0F766E]">Digital Rx</span> & Connected
                  Lab Sync.
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  Instant symptom triage, priority OPD queue synchronization,
                  allergy-safe e-prescriptions, and generic medicine savings in
                  one lightweight hospital workspace.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenLogin('patient')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d655e] cursor-pointer"
                  >
                    <UserRound className="h-4 w-4" />
                    Book / Patient Login
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('doctor')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0F172A] shadow-2xs transition hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
                  >
                    <Stethoscope className="h-4 w-4 text-[#0F766E]" />
                    Doctor / Admin Login
                  </button>
                </div>
              </div>

              {/* Compact Live Queue Snapshot */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Live Queue Snapshot
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E]">
                      <span className="h-2 w-2 rounded-full bg-[#14B8A6] animate-pulse" />
                      Synced
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#0F766E] p-4 text-white">
                      <p className="text-[11px] font-semibold text-[#CCFBF1]">
                        Serving Now
                      </p>
                      <p className="mt-1 font-mono text-3xl font-extrabold">
                        {currentlyServing
                          ? `#${currentlyServing.tokenNumber}`
                          : '—'}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-[#CCFBF1]/90">
                        {currentlyServing?.department ?? 'OPD Ready'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                      <p className="text-[11px] font-semibold text-slate-500">
                        Next Token
                      </p>
                      <p className="mt-1 font-mono text-3xl font-extrabold text-[#0F172A]">
                        {nextWaiting ? `#${nextWaiting.tokenNumber}` : '—'}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <Clock className="h-3 w-3 text-[#F59E0B]" />
                        {waitingTokens.length} waiting (~{avgWaitMins}m)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules (4 Cards Max, Strict RBAC Login Routing) */}
        <section id="modules" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-[#0F172A]">
                Core Clinical Modules
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Sign in with your role credentials to access each workspace
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.title}
                  type="button"
                  onClick={() => onOpenLogin(mod.requiredRole)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-2xs transition hover:border-[#0F766E]/50 hover:shadow-md cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {mod.badge}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-extrabold text-[#0F172A]">
                      {mod.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {mod.desc}
                    </p>
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] group-hover:underline">
                    <Lock className="h-3 w-3" />
                    Sign in to Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            <strong className="text-[#0F766E]">MediSync HMS</strong> • Strict
            Role-Based Hospital Management
          </span>
          <span>
            Demo simulation dataset • Multi-tab sync via{' '}
            <strong className="text-slate-700">
              BroadcastChannel + localStorage
            </strong>
          </span>
        </div>
      </footer>
    </div>
  );
};
