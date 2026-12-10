import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  FlaskConical,
  IndianRupee,
  Pill,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Ticket,
  Users,
} from 'lucide-react';
import { DEPARTMENTS } from '../../data/seedData';
import { useHms } from '../../store/hmsStore';
import type { Department, Doctor } from '../../types/hms';

export const AdminConsole: React.FC = () => {
  const { state, addDoctor, updateDoctor, toggleDoctorSlot, resetDemoData } =
    useHms();

  // Add Doctor Form
  const [docName, setDocName] = useState('');
  const [docDept, setDocDept] = useState<Department>('General Medicine');
  const [docQual, setDocQual] = useState('MBBS, MD');
  const [docExp, setDocExp] = useState('8');
  const [docFee, setDocFee] = useState('600');
  const [docRoom, setDocRoom] = useState('OPD-112');

  // Confirmation modal/state for safe reset
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const kpis = useMemo(() => {
    const validTokens = state.queue.filter((q) => q.status !== 'Cancelled');
    const waiting = validTokens.filter((q) => q.status === 'Waiting').length;
    const inConsult = validTokens.filter(
      (q) => q.status === 'In Consultation'
    ).length;
    const completed = validTokens.filter((q) => q.status === 'Completed').length;
    const emergencies = validTokens.filter(
      (q) =>
        q.priority === 'Emergency' &&
        (q.status === 'Waiting' || q.status === 'In Consultation')
    ).length;
    const avgWaitMins = waiting === 0 ? 0 : Math.max(5, waiting * 7);

    const opdRevenue = validTokens.reduce((sum, entry) => {
      const doc = state.doctors.find((d) => d.id === entry.doctorId);
      return sum + (doc?.consultationFee ?? 500);
    }, 0);

    return {
      totalTokens: validTokens.length,
      waiting,
      inConsult,
      completed,
      emergencies,
      avgWaitMins,
      opdRevenue,
    };
  }, [state.doctors, state.queue]);

  const activityFeed = useMemo(() => {
    const events: {
      id: string;
      time: string;
      module: 'OPD' | 'Lab' | 'Pharmacy';
      title: string;
      detail: string;
    }[] = [];

    for (const q of state.queue) {
      const pat = state.patients.find((p) => p.id === q.patientId);
      const doc = state.doctors.find((d) => d.id === q.doctorId);
      events.push({
        id: `ev-${q.id}`,
        time: q.updatedAt,
        module: 'OPD',
        title: `Token #${q.tokenNumber} — ${pat?.name ?? 'Patient'} (${q.status})`,
        detail: `${doc?.name ?? 'Doctor'} • ${q.department} • ${q.priority}`,
      });
    }

    for (const l of state.labOrders) {
      const pat = state.patients.find((p) => p.id === l.patientId);
      events.push({
        id: `ev-${l.id}`,
        time: l.reportedAt ?? l.orderedAt,
        module: 'Lab',
        title: `${l.orderCode} — ${l.testName} (${l.status})`,
        detail: `Patient: ${pat?.name ?? 'Patient'} • ${l.source}`,
      });
    }

    for (const po of state.pharmacyOrders) {
      const store = state.pharmacies.find((s) => s.id === po.pharmacyId);
      events.push({
        id: `ev-${po.id}`,
        time: po.createdAt,
        module: 'Pharmacy',
        title: `${po.orderCode} — ${po.fulfillmentMode} (₹${po.totalAmount})`,
        detail: `${store?.name ?? 'Pharmacy'} • ${po.status}`,
      });
    }

    return events
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 10);
  }, [
    state.doctors,
    state.labOrders,
    state.patients,
    state.pharmacies,
    state.pharmacyOrders,
    state.queue,
  ]);

  const handleAddDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    addDoctor({
      name: docName.startsWith('Dr.') ? docName : `Dr. ${docName}`,
      department: docDept,
      qualification: docQual,
      experienceYears: Number(docExp) || 5,
      consultationFee: Number(docFee) || 500,
      roomNumber: docRoom || 'OPD-115',
      availableSlots: ['09:30 AM', '10:30 AM', '11:30 AM', '04:00 PM'],
    });
    setDocName('');
  };

  return (
    <div className="space-y-6">
      {/* Header + Safe Demo Reset */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Hospital Admin & Operations Console
            </h2>
            <p className="text-xs text-slate-500">
              Live hospital KPIs, doctor & OPD slot controls, and cross-module telemetry
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!confirmResetOpen ? (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#EF4444] hover:bg-rose-100 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs">
              <span className="font-bold text-[#EF4444]">
                Restore initial records?
              </span>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmResetOpen(false);
                }}
                className="rounded-lg bg-[#EF4444] px-2.5 py-1 font-bold text-white hover:bg-red-600 cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-600 border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Hospital KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Tokens Issued</span>
            <Ticket className="h-4 w-4 text-[#0F766E]" />
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A]">
            {kpis.totalTokens}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {kpis.inConsult} in OPD right now
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Waiting / Completed</span>
            <Users className="h-4 w-4 text-[#14B8A6]" />
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F766E]">
            {kpis.waiting} <span className="text-sm font-bold text-slate-400">/</span>{' '}
            <span className="text-emerald-700">{kpis.completed}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Live OPD throughput
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Active Emergencies</span>
            <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#EF4444]">
            {kpis.emergencies}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Auto-prioritized triage
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Avg Wait Time</span>
            <Clock className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A]">
            ~{kpis.avgWaitMins}m
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Across {state.doctors.filter((d) => d.status !== 'On Leave').length} active rooms
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#14B8A6]/40 bg-gradient-to-br from-[#0F766E] to-[#115E59] p-4 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs text-[#CCFBF1]">
            <span className="font-semibold">Est. OPD Revenue</span>
            <IndianRupee className="h-4 w-4" />
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold">
            ₹{kpis.opdRevenue.toLocaleString('en-IN')}
          </p>
          <p className="mt-0.5 text-[11px] text-[#CCFBF1]/80">
            From today&apos;s OPD bookings
          </p>
        </div>
      </div>

      {/* Doctor & OPD Slot Management + Add Doctor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Roster & Slot Toggles */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-[#0F766E]" />
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Doctor & OPD Slot Management
                </h3>
                <p className="text-xs text-slate-500">
                  Update status, fees, rooms, or toggle slot availability — syncs to Landing & Patient Portal
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {state.doctors.map((doc) => {
              const disabledSet = new Set(doc.disabledSlots ?? []);
              return (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-[#0F172A]">
                          {doc.name}
                        </h4>
                        <span className="rounded-md bg-[#CCFBF1] px-2 py-0.5 text-[11px] font-bold text-[#0F766E]">
                          {doc.department}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {doc.qualification} • {doc.experienceYears} yrs exp
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-[11px] font-semibold text-slate-500">
                        Room:
                        <input
                          type="text"
                          value={doc.roomNumber}
                          onChange={(e) =>
                            updateDoctor(doc.id, { roomNumber: e.target.value })
                          }
                          className="ml-1 w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-bold text-[#0F172A]"
                        />
                      </label>
                      <label className="text-[11px] font-semibold text-slate-500">
                        Fee ₹:
                        <input
                          type="number"
                          min={100}
                          step={50}
                          value={doc.consultationFee}
                          onChange={(e) =>
                            updateDoctor(doc.id, {
                              consultationFee: Number(e.target.value) || 500,
                            })
                          }
                          className="ml-1 w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-bold text-[#0F766E]"
                        />
                      </label>
                      <select
                        aria-label="Doctor Status"
                        value={doc.status}
                        onChange={(e) =>
                          updateDoctor(doc.id, {
                            status: e.target.value as Doctor['status'],
                          })
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          doc.status === 'On Leave'
                            ? 'border-rose-300 bg-rose-50 text-[#EF4444]'
                            : doc.status === 'On Break'
                              ? 'border-amber-300 bg-amber-50 text-amber-800'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        <option value="Available">Available</option>
                        <option value="In OPD">In OPD</option>
                        <option value="On Break">On Break</option>
                        <option value="On Leave">On Leave</option>
                      </select>
                    </div>
                  </div>

                  {/* Slot Toggle Pills */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-3">
                    <span className="mr-1 text-[11px] font-semibold text-slate-500">
                      OPD Slots (click to toggle):
                    </span>
                    {doc.availableSlots.map((slot) => {
                      const isDisabled = disabledSet.has(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleDoctorSlot(doc.id, slot)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            isDisabled
                              ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                              : 'border-[#0F766E]/30 bg-white text-[#0F766E] hover:bg-[#CCFBF1]/40'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Add New Specialist + Live Activity Feed */}
        <section className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <PlusCircle className="h-4 w-4 text-[#0F766E]" />
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Add Specialist Doctor
              </h3>
            </div>

            <form onSubmit={handleAddDoctor} className="mt-3 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Doctor Name
                </label>
                <input
                  type="text"
                  required
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="e.g., Dr. Siddharth Menon"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold focus:border-[#0F766E] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Department
                  </label>
                  <select
                    value={docDept}
                    onChange={(e) => setDocDept(e.target.value as Department)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    OPD Room
                  </label>
                  <input
                    type="text"
                    value={docRoom}
                    onChange={(e) => setDocRoom(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 font-mono text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Qualif.
                  </label>
                  <input
                    type="text"
                    value={docQual}
                    onChange={(e) => setDocQual(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Exp (yrs)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={docExp}
                    onChange={(e) => setDocExp(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Fee (₹)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 font-mono text-xs font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
              >
                Add Doctor to OPD Roster
              </button>
            </form>
          </div>

          {/* Unified Cross-Module Live Activity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Activity className="h-4 w-4 text-[#0F766E]" />
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Live OPD / Lab / Pharmacy Activity
              </h3>
            </div>

            <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {activityFeed.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 text-xs"
                >
                  <div className="mt-0.5 rounded-lg bg-white p-1.5 border border-slate-200 text-[#0F766E]">
                    {ev.module === 'OPD' ? (
                      <Ticket className="h-3.5 w-3.5" />
                    ) : ev.module === 'Lab' ? (
                      <FlaskConical className="h-3.5 w-3.5" />
                    ) : (
                      <Pill className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[#0F172A]">
                      {ev.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {ev.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
