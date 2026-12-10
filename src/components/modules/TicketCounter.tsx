import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Monitor,
  PlusCircle,
  QrCode,
  Search,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react';
import { DEPARTMENTS } from '../../data/seedData';
import { useHms } from '../../store/hmsStore';
import type {
  ConsultationMode,
  Department,
  PriorityLevel,
} from '../../types/hms';
import { PriorityBadge, QueueStatusBadge } from '../shared/StatusBadge';
import { TokenSlipModal } from '../shared/QrSlipModal';

export const TicketCounter: React.FC = () => {
  const {
    state,
    sortedQueue,
    bookAppointment,
    updateQueuePriority,
    startConsultation,
    completeConsultation,
  } = useHms();

  const [registrationMode, setRegistrationMode] = useState<'existing' | 'new'>(
    'new'
  );
  const [existingPatientId, setExistingPatientId] = useState<string>(
    state.patients[0]?.id ?? ''
  );
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('34');
  const [newGender, setNewGender] = useState<'Male' | 'Female' | 'Other'>(
    'Male'
  );
  const [newPhone, setNewPhone] = useState('+91 98');
  const [department, setDepartment] = useState<Department>('General Medicine');
  const [doctorId, setDoctorId] = useState<string>('doc-2');
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [consultationMode, setConsultationMode] =
    useState<ConsultationMode>('In-Person OPD');
  const [symptoms, setSymptoms] = useState('');

  const [queueFilter, setQueueFilter] = useState<'active' | 'completed' | 'all'>(
    'active'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [slipEntryId, setSlipEntryId] = useState<string | null>(null);

  const deptDoctors = useMemo(
    () => state.doctors.filter((d) => d.department === department),
    [department, state.doctors]
  );

  const inConsultation = useMemo(
    () => sortedQueue.filter((q) => q.status === 'In Consultation'),
    [sortedQueue]
  );

  const nextWaiting = useMemo(
    () => sortedQueue.filter((q) => q.status === 'Waiting').slice(0, 4),
    [sortedQueue]
  );

  const filteredQueue = useMemo(() => {
    return sortedQueue.filter((q) => {
      if (
        queueFilter === 'active' &&
        q.status !== 'Waiting' &&
        q.status !== 'In Consultation'
      ) {
        return false;
      }
      if (queueFilter === 'completed' && q.status !== 'Completed') {
        return false;
      }
      if (searchQuery.trim()) {
        const pat = state.patients.find((p) => p.id === q.patientId);
        const doc = state.doctors.find((d) => d.id === q.doctorId);
        const s = searchQuery.toLowerCase();
        return (
          String(q.tokenNumber).includes(s) ||
          pat?.name.toLowerCase().includes(s) ||
          doc?.name.toLowerCase().includes(s) ||
          q.department.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [queueFilter, searchQuery, sortedQueue, state.doctors, state.patients]);

  const handleDeptChange = (nextDept: Department) => {
    setDepartment(nextDept);
    const first = state.doctors.find((d) => d.department === nextDept);
    if (first) setDoctorId(first.id);
  };

  const handleWalkInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const doc =
      state.doctors.find((d) => d.id === doctorId) ?? state.doctors[0];
    if (!doc) return;

    const today = new Date().toISOString().slice(0, 10);
    if (registrationMode === 'new') {
      if (!newName.trim()) return;
      const ageNum = Number(newAge) || 30;
      const resolvedPriority: PriorityLevel =
        priority === 'Normal' && ageNum >= 60 ? 'Senior Citizen' : priority;

      const created = bookAppointment({
        newPatient: {
          name: newName,
          age: ageNum,
          gender: newGender,
          phone: newPhone || '+91 98000 00000',
        },
        doctorId: doc.id,
        department,
        bookingSource: 'Walk-In',
        consultationMode,
        priority: resolvedPriority,
        appointmentDate: today,
        timeSlot: doc.availableSlots[0],
        symptoms: symptoms || 'Walk-in reception triage',
      });
      setSlipEntryId(created.id);
      setNewName('');
      setSymptoms('');
    } else {
      const created = bookAppointment({
        patientId: existingPatientId,
        doctorId: doc.id,
        department,
        bookingSource: 'Walk-In',
        consultationMode,
        priority,
        appointmentDate: today,
        timeSlot: doc.availableSlots[0],
        symptoms: symptoms || 'Walk-in OPD visit',
      });
      setSlipEntryId(created.id);
      setSymptoms('');
    }
  };

  const slipEntry = state.queue.find((q) => q.id === slipEntryId);
  const slipPatient = slipEntry
    ? state.patients.find((p) => p.id === slipEntry.patientId)
    : undefined;
  const slipDoctor = slipEntry
    ? state.doctors.find((d) => d.id === slipEntry.doctorId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Live Waiting Room Display Board */}
      <section className="rounded-2xl bg-[#0F172A] p-5 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E]">
              <Monitor className="h-4 w-4 text-[#CCFBF1]" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold tracking-wide uppercase">
                Live Waiting Room Display Board
              </h2>
              <p className="text-[11px] text-slate-400">
                Emergency tokens automatically jump to the front of the waiting queue
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-300">
              Active Waiting:{' '}
              <strong className="text-[#14B8A6]">
                {sortedQueue.filter((q) => q.status === 'Waiting').length}
              </strong>
            </span>
            <span className="text-slate-300">
              In Consultation:{' '}
              <strong className="text-amber-400">{inConsultation.length}</strong>
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl bg-slate-800/80 p-4 border border-[#14B8A6]/30">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#14B8A6]">
              Now Serving in OPD Rooms
            </p>
            {inConsultation.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                No patient currently inside consultation room.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {inConsultation.map((entry) => {
                  const pat = state.patients.find((p) => p.id === entry.patientId);
                  const doc = state.doctors.find((d) => d.id === entry.doctorId);
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between rounded-lg bg-[#0F766E]/30 px-3 py-2 border border-[#14B8A6]/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xl font-extrabold text-[#CCFBF1]">
                          #{entry.tokenNumber}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-white">
                            {pat?.name}
                          </p>
                          <p className="text-[11px] text-slate-300">
                            {doc?.name} ({doc?.roomNumber})
                          </p>
                        </div>
                      </div>
                      <PriorityBadge priority={entry.priority} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-xl bg-slate-800/50 p-4 border border-slate-700/70">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Next Up in Priority Queue
            </p>
            {nextWaiting.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">Waiting queue is empty.</p>
            ) : (
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {nextWaiting.map((entry, idx) => {
                  const pat = state.patients.find((p) => p.id === entry.patientId);
                  const doc = state.doctors.find((d) => d.id === entry.doctorId);
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 border ${
                        entry.priority === 'Emergency'
                          ? 'bg-[#EF4444]/15 border-[#EF4444]/50'
                          : 'bg-slate-900/60 border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-700 text-[10px] font-bold text-slate-200">
                          {idx + 1}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-white">
                          #{entry.tokenNumber}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-100">
                            {pat?.name}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">
                            {doc?.department}
                          </p>
                        </div>
                      </div>
                      <PriorityBadge priority={entry.priority} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Walk-In Registration + Unified Queue Control */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Walk-In Offline Ticket Counter */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#0F766E]" />
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Walk-In Counter Issue
              </h2>
            </div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setRegistrationMode('new')}
                className={`rounded-md px-2.5 py-1 cursor-pointer ${
                  registrationMode === 'new'
                    ? 'bg-white text-[#0F766E] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                New Walk-In
              </button>
              <button
                type="button"
                onClick={() => setRegistrationMode('existing')}
                className={`rounded-md px-2.5 py-1 cursor-pointer ${
                  registrationMode === 'existing'
                    ? 'bg-white text-[#0F766E] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                Existing
              </button>
            </div>
          </div>

          <form onSubmit={handleWalkInSubmit} className="mt-4 space-y-3">
            {registrationMode === 'new' ? (
              <>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Patient Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Ramesh Choudhary"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Age</label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      required
                      value={newAge}
                      onChange={(e) => setNewAge(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      Gender
                    </label>
                    <select
                      value={newGender}
                      onChange={(e) =>
                        setNewGender(
                          e.target.value as 'Male' | 'Female' | 'Other'
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2 py-2 text-sm focus:border-[#0F766E] focus:outline-hidden"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-sm focus:border-[#0F766E] focus:outline-hidden"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Select Registered Patient
                </label>
                <select
                  value={existingPatientId}
                  onChange={(e) => setExistingPatientId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold focus:border-[#0F766E] focus:outline-hidden"
                >
                  {state.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.age}y) — {p.phone}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) =>
                    handleDeptChange(e.target.value as Department)
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold focus:border-[#0F766E] focus:outline-hidden"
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
                  Assign Doctor
                </label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold focus:border-[#0F766E] focus:outline-hidden"
                >
                  {deptDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Priority Triage Tag
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {(['Normal', 'Senior Citizen', 'Emergency'] as const).map(
                  (lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPriority(lvl)}
                      className={`rounded-xl border py-2 text-[11px] font-bold transition cursor-pointer ${
                        priority === lvl
                          ? lvl === 'Emergency'
                            ? 'border-[#EF4444] bg-[#EF4444] text-white'
                            : lvl === 'Senior Citizen'
                              ? 'border-[#F59E0B] bg-[#F59E0B] text-white'
                              : 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {lvl === 'Senior Citizen' ? 'Senior' : lvl}
                    </button>
                  )
                )}
              </div>
              {priority === 'Emergency' && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[#EF4444]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Jumps automatically to front of active queue
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Chief Complaint / Notes
              </label>
              <input
                type="text"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="e.g., High fever, chest discomfort..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Mode:</span>
              <div className="flex gap-2">
                {(['In-Person OPD', 'Online Video Meet'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setConsultationMode(m)}
                    className={`rounded-lg px-2.5 py-1 font-semibold cursor-pointer ${
                      consultationMode === m
                        ? 'bg-[#CCFBF1] text-[#0F766E]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m === 'In-Person OPD' ? 'In-Person' : 'Video'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#0d655e] cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              Issue Token #{state.nextTokenNumber}
            </button>
          </form>
        </section>

        {/* Unified Queue Control Panel */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0F766E]" />
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Unified Queue Control (Online + Walk-In)
                </h2>
                <p className="text-xs text-slate-500">
                  Manage triage priority, print QR slips, or route to OPD
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search token, patient..."
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs focus:border-[#0F766E] focus:outline-hidden"
                />
              </div>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                {(['active', 'completed', 'all'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setQueueFilter(f)}
                    className={`rounded-md px-2.5 py-1 capitalize cursor-pointer ${
                      queueFilter === f
                        ? 'bg-white text-[#0F766E] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredQueue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center text-xs text-slate-500">
                No queue records match your filter.
              </div>
            ) : (
              filteredQueue.map((entry) => {
                const pat = state.patients.find((p) => p.id === entry.patientId);
                const doc = state.doctors.find((d) => d.id === entry.doctorId);
                return (
                  <div
                    key={entry.id}
                    className={`flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      entry.priority === 'Emergency' && entry.status === 'Waiting'
                        ? 'border-[#EF4444]/40 bg-[#EF4444]/5'
                        : entry.status === 'In Consultation'
                          ? 'border-[#14B8A6] bg-[#CCFBF1]/20'
                          : 'border-slate-200 bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-white border border-slate-200 shadow-2xs">
                        <span className="font-mono text-base font-extrabold text-[#0F172A]">
                          #{entry.tokenNumber}
                        </span>
                        <span className="text-[9px] font-bold uppercase text-slate-400">
                          {entry.bookingSource}
                        </span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#0F172A]">
                            {pat?.name}
                          </span>
                          <PriorityBadge priority={entry.priority} />
                          <QueueStatusBadge status={entry.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {doc?.name} • {entry.department} •{' '}
                          <span className="font-medium">{entry.timeSlot}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Symptoms: {entry.symptoms}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {entry.status === 'Waiting' && (
                        <select
                          aria-label="Triage Priority"
                          value={entry.priority}
                          onChange={(e) =>
                            updateQueuePriority(
                              entry.id,
                              e.target.value as PriorityLevel
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <option value="Normal">Normal</option>
                          <option value="Senior Citizen">Senior Citizen</option>
                          <option value="Emergency">Emergency (Jump Front)</option>
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={() => setSlipEntryId(entry.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <QrCode className="h-3.5 w-3.5 text-[#0F766E]" />
                        QR Slip
                      </button>

                      {entry.status === 'Waiting' && (
                        <button
                          type="button"
                          onClick={() => startConsultation(entry.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          Send to OPD
                        </button>
                      )}

                      {entry.status === 'In Consultation' && (
                        <button
                          type="button"
                          onClick={() => completeConsultation(entry.id)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Mark Done
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {slipEntry && slipPatient && slipDoctor && (
        <TokenSlipModal
          entry={slipEntry}
          patient={slipPatient}
          doctor={slipDoctor}
          onClose={() => setSlipEntryId(null)}
        />
      )}
    </div>
  );
};
