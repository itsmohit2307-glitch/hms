import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRightCircle,
  CheckCircle2,
  ClipboardPlus,
  FlaskConical,
  Pill,
  Plus,
  Send,
  ShieldAlert,
  Stethoscope,
  Trash2,
  UserCheck,
  Video,
} from 'lucide-react';
import { AVAILABLE_LAB_TESTS } from '../../data/seedData';
import { useHms } from '../../store/hmsStore';
import type {
  LabOrder,
  PrescribedMedicine,
  Prescription,
  Vitals,
} from '../../types/hms';
import {
  LabStatusBadge,
  PriorityBadge,
  QueueStatusBadge,
} from '../shared/StatusBadge';
import { PrescriptionModal } from '../shared/QrSlipModal';
import { ReportModal } from '../shared/ReportModal';

interface DoctorConsoleProps {
  defaultDoctorId?: string;
}

export const DoctorConsole: React.FC<DoctorConsoleProps> = ({
  defaultDoctorId,
}) => {
  const {
    state,
    sortedQueue,
    callNextPatient,
    startConsultation,
    holdQueueToken,
    completeConsultation,
    updateQueueVitals,
    dispatchPrescription,
  } = useHms();

  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<string>(
    defaultDoctorId || 'all'
  );
  const [selectedQueueId, setSelectedQueueId] = useState<string>('');
  const [viewingLabOrder, setViewingLabOrder] = useState<LabOrder | null>(null);

  // Prescription Builder State
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [followUpDays, setFollowUpDays] = useState(7);
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [medicines, setMedicines] = useState<PrescribedMedicine[]>([]);
  const [vitals, setVitals] = useState<Vitals>({
    bp: '120/80',
    pulse: '78',
    temp: '98.6°F',
    spo2: '98%',
  });

  // Quick medicine adder controls
  const [medPickId, setMedPickId] = useState<string>(
    state.medicineCatalog[0]?.id ?? 'med-1'
  );
  const [medDosage, setMedDosage] = useState('1-0-1');
  const [medTiming, setMedTiming] =
    useState<PrescribedMedicine['timing']>('After Food');
  const [medDuration, setMedDuration] = useState('5 Days');

  const [dispatchedRx, setDispatchedRx] = useState<Prescription | null>(null);

  const visibleQueue = useMemo(() => {
    return sortedQueue.filter((q) => {
      if (q.status === 'Completed' || q.status === 'Cancelled') return false;
      if (
        selectedDoctorFilter !== 'all' &&
        q.doctorId !== selectedDoctorFilter
      ) {
        return false;
      }
      return true;
    });
  }, [selectedDoctorFilter, sortedQueue]);

  const activeConsultEntry = useMemo(() => {
    if (selectedQueueId) {
      const found = visibleQueue.find((q) => q.id === selectedQueueId);
      if (found) return found;
    }
    return (
      visibleQueue.find((q) => q.status === 'In Consultation') ??
      visibleQueue[0] ??
      null
    );
  }, [selectedQueueId, visibleQueue]);

  useEffect(() => {
    if (activeConsultEntry) {
      setVitals(activeConsultEntry.vitals);
    }
  }, [activeConsultEntry?.id]);

  const activePatient = activeConsultEntry
    ? state.patients.find((p) => p.id === activeConsultEntry.patientId)
    : undefined;
  const activeDoctor = activeConsultEntry
    ? state.doctors.find((d) => d.id === activeConsultEntry.doctorId)
    : state.doctors.find((d) => d.id === selectedDoctorFilter) ??
      state.doctors[0];

  const handleCallNext = () => {
    const docId =
      selectedDoctorFilter === 'all' ? undefined : selectedDoctorFilter;
    const next = callNextPatient(docId);
    if (next) {
      setSelectedQueueId(next.id);
      setVitals(next.vitals);
      setDispatchedRx(null);
    }
  };

  const toggleLabTest = (testName: string) => {
    setSelectedTests((prev) =>
      prev.includes(testName)
        ? prev.filter((t) => t !== testName)
        : [...prev, testName]
    );
  };

  const handleAddMedicine = () => {
    const item = state.medicineCatalog.find((m) => m.id === medPickId);
    if (!item) return;
    setMedicines((prev) => [
      ...prev,
      {
        medicineId: item.id,
        brandName: item.brandName,
        genericSalt: item.genericSalt,
        dosage: medDosage,
        timing: medTiming,
        duration: medDuration,
        brandPrice: item.brandPrice,
        genericPrice: item.genericPrice,
        allergyClasses: item.allergyClasses ?? [],
      },
    ]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConsultEntry || !activePatient || !activeDoctor) return;
    if (!diagnosis.trim()) return;

    const finalMeds =
      medicines.length > 0
        ? medicines
        : [
            {
              medicineId: state.medicineCatalog[1].id,
              brandName: state.medicineCatalog[1].brandName,
              genericSalt: state.medicineCatalog[1].genericSalt,
              dosage: '1-0-1',
              timing: 'After Food' as const,
              duration: '3 Days',
              brandPrice: state.medicineCatalog[1].brandPrice,
              genericPrice: state.medicineCatalog[1].genericPrice,
            },
          ];

    const rx = dispatchPrescription({
      queueId: activeConsultEntry.id,
      patientId: activePatient.id,
      doctorId: activeDoctor.id,
      diagnosis,
      clinicalNotes,
      medicines: finalMeds,
      orderedTests: selectedTests,
      followUpDays,
      vitals,
    });

    setDispatchedRx(rx);
    setDiagnosis('');
    setClinicalNotes('');
    setSelectedTests([]);
    setMedicines([]);
    setSelectedQueueId('');
  };

  const waitingCount = visibleQueue.filter((q) => q.status === 'Waiting').length;

  const activePatientLabs = useMemo(() => {
    if (!activePatient) return [];
    return state.labOrders.filter((l) => l.patientId === activePatient.id);
  }, [activePatient, state.labOrders]);

  const allergyConflicts = useMemo(() => {
    if (!activePatient || activePatient.allergies.length === 0) return [];
    const allergiesLower = activePatient.allergies.map((a) => a.toLowerCase());
    const conflicts: string[] = [];

    const picked = state.medicineCatalog.find((m) => m.id === medPickId);
    if (picked?.allergyClasses) {
      for (const cls of picked.allergyClasses) {
        if (allergiesLower.some((a) => cls.toLowerCase().includes(a) || a.includes(cls.toLowerCase()))) {
          conflicts.push(
            `Selected medicine "${picked.brandName}" (${cls}) conflicts with patient allergy: ${activePatient.allergies.join(', ')}`
          );
        }
      }
    }

    for (const m of medicines) {
      const classes = m.allergyClasses ?? [];
      for (const cls of classes) {
        if (allergiesLower.some((a) => cls.toLowerCase().includes(a) || a.includes(cls.toLowerCase()))) {
          conflicts.push(
            `Prescribed "${m.brandName}" (${cls}) conflicts with patient allergy: ${activePatient.allergies.join(', ')}`
          );
        }
      }
    }
    return Array.from(new Set(conflicts));
  }, [activePatient, medPickId, medicines, state.medicineCatalog]);

  return (
    <div className="space-y-6">
      {/* Doctor Console Header Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Doctor OPD Console & E-Prescription
            </h2>
            <p className="text-xs text-slate-500">
              1-Click dispatch syncs QR Rx to Patient Portal & lab orders to Laboratory
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by Doctor"
            value={selectedDoctorFilter}
            onChange={(e) => {
              setSelectedDoctorFilter(e.target.value);
              setSelectedQueueId('');
            }}
            className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A] focus:border-[#0F766E] focus:outline-hidden"
          >
            <option value="all">All OPD Doctors ({visibleQueue.length})</option>
            {state.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.department}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={waitingCount === 0}
            onClick={handleCallNext}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0d655e] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <ArrowRightCircle className="h-4 w-4" />
            Call Next Patient ({waitingCount} Waiting)
          </button>
        </div>
      </div>

      {dispatchedRx && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>
              <strong>Prescription {dispatchedRx.rxCode} Dispatched!</strong>{' '}
              Patient QR Health Vault updated
              {dispatchedRx.orderedTests.length > 0 &&
                ` & ${dispatchedRx.orderedTests.length} lab test(s) pushed to Laboratory queue`}
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDispatchedRx(dispatchedRx)}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white hover:bg-emerald-800 cursor-pointer"
          >
            Preview QR Prescription
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Assigned Patient Queue */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-[#0F172A]">
              Assigned OPD Queue
            </h3>
            <span className="rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
              {visibleQueue.length} Active
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {visibleQueue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center text-xs text-slate-500">
                No pending patients in queue. Book an appointment in Patient Portal or add a Walk-In at Ticket Counter!
              </div>
            ) : (
              visibleQueue.map((entry) => {
                const pat = state.patients.find((p) => p.id === entry.patientId);
                const doc = state.doctors.find((d) => d.id === entry.doctorId);
                const isSelected = activeConsultEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedQueueId(entry.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-[#0F766E] bg-[#CCFBF1]/25 ring-1 ring-[#0F766E]'
                        : entry.priority === 'Emergency'
                          ? 'border-[#EF4444]/40 bg-[#EF4444]/5 hover:border-[#EF4444]'
                          : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-[#0F766E]">
                          #{entry.tokenNumber}
                        </span>
                        <span className="text-sm font-bold text-[#0F172A]">
                          {pat?.name}
                        </span>
                      </div>
                      <PriorityBadge priority={entry.priority} />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500">
                      <span>
                        {doc?.name} • {entry.department}
                      </span>
                      <QueueStatusBadge status={entry.status} />
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                      {entry.symptoms}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        {entry.consultationMode === 'Online Video Meet' && (
                          <Video className="h-3 w-3 text-[#0F766E]" />
                        )}
                        {entry.consultationMode}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(entry.status === 'Waiting' ||
                          entry.status === 'On Hold') && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startConsultation(entry.id);
                              setSelectedQueueId(entry.id);
                            }}
                            className="rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0d655e] cursor-pointer"
                          >
                            Start Consult
                          </button>
                        )}
                        {entry.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              holdQueueToken(entry.id);
                            }}
                            className="rounded-lg border border-purple-200 bg-purple-50 px-2 py-1 text-[11px] font-bold text-purple-700 hover:bg-purple-100 cursor-pointer"
                          >
                            {entry.status === 'On Hold' ? 'Resume' : 'Hold / Skip'}
                          </button>
                        )}
                        {entry.status === 'In Consultation' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              completeConsultation(entry.id);
                            }}
                            className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Built-in Digital Prescription Builder */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
          {!activeConsultEntry || !activePatient ? (
            <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center">
              <ClipboardPlus className="h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-sm font-bold text-slate-700">
                No Patient Selected for Consultation
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Click &ldquo;Call Next Patient&rdquo; above or book/register a new patient to start writing a digital QR prescription.
              </p>
            </div>
          ) : (
            <form onSubmit={handleDispatch} className="space-y-5">
              {/* Active Patient Clinical Banner */}
              <div className="rounded-xl border border-[#14B8A6]/40 bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white font-mono text-sm font-extrabold">
                      #{activeConsultEntry.tokenNumber}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-[#0F172A]">
                          {activePatient.name}
                        </h3>
                        <span className="text-xs text-slate-500">
                          ({activePatient.age}y / {activePatient.gender})
                        </span>
                        <PriorityBadge priority={activeConsultEntry.priority} />
                        <QueueStatusBadge status={activeConsultEntry.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        <UserCheck className="mr-1 inline h-3.5 w-3.5 text-[#0F766E]" />
                        Consulting: <strong>{activeDoctor?.name}</strong> • Chief Complaint:{' '}
                        <span className="italic">{activeConsultEntry.symptoms}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono border border-slate-200">
                    ABHA: {activePatient.abhaId}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-bold text-[#EF4444] border border-slate-200">
                    Blood: {activePatient.bloodGroup}
                  </span>
                </div>

                {activePatient.allergies.length > 0 && (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-[#EF4444] border border-rose-200">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    Allergy Alert: {activePatient.allergies.join(', ')}
                  </div>
                )}

                {allergyConflicts.length > 0 && (
                  <div className="mt-2 space-y-1 rounded-lg bg-[#EF4444] px-3 py-2 text-xs font-bold text-white shadow-xs">
                    {allergyConflicts.map((msg) => (
                      <div key={msg} className="flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                        <span>CONFLICT WARNING: {msg}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Editable Vitals */}
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      ['bp', 'BP (mmHg)'],
                      ['pulse', 'Pulse (bpm)'],
                      ['temp', 'Temp'],
                      ['spo2', 'SpO2'],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="rounded-lg bg-white px-2.5 py-1.5 border border-slate-200"
                    >
                      <label className="block text-[10px] font-bold uppercase text-slate-400">
                        <Activity className="mr-1 inline h-2.5 w-2.5 text-[#0F766E]" />
                        {label}
                      </label>
                      <input
                        type="text"
                        value={vitals[key]}
                        onChange={(e) => {
                          const next = { ...vitals, [key]: e.target.value };
                          setVitals(next);
                          updateQueueVitals(activeConsultEntry.id, next);
                        }}
                        className="mt-0.5 w-full font-mono text-xs font-bold text-[#0F172A] focus:outline-hidden"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Clinical Diagnosis & Notes */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700">
                    Clinical Diagnosis *
                  </label>
                  <input
                    type="text"
                    required
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g., Acute Viral Pharyngitis / Stage 1 Hypertension"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Follow-up (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={followUpDays}
                    onChange={(e) => setFollowUpDays(Number(e.target.value) || 7)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm font-semibold focus:border-[#0F766E] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Clinical Advice & Diet Instructions
                </label>
                <input
                  type="text"
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="e.g., Warm saline gargles, plenty of fluids, monitor BP twice daily"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm focus:border-[#0F766E] focus:bg-white focus:outline-hidden"
                />
              </div>

              {/* Multi-Select Lab Tests */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <FlaskConical className="h-3.5 w-3.5 text-[#0F766E]" />
                    Order Diagnostic Lab Tests (Auto-pushes to Laboratory)
                  </label>
                  <span className="text-[11px] font-semibold text-[#0F766E]">
                    {selectedTests.length} selected
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {AVAILABLE_LAB_TESTS.map((test) => {
                    const active = selectedTests.includes(test);
                    return (
                      <button
                        key={test}
                        type="button"
                        onClick={() => toggleLabTest(test)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'border-[#0F766E] bg-[#0F766E] text-white'
                            : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#0F766E]/40'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {test}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Medicine Prescriber */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <Pill className="h-3.5 w-3.5 text-[#0F766E]" />
                  Prescribe Medicines (Linked to Generic Salt Database)
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={medPickId}
                    onChange={(e) => setMedPickId(e.target.value)}
                    className="sm:col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A]"
                  >
                    {state.medicineCatalog.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.brandName} ({m.genericSalt.split('+')[0].trim()})
                      </option>
                    ))}
                  </select>
                  <select
                    value={medDosage}
                    onChange={(e) => setMedDosage(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-mono font-bold"
                  >
                    <option value="1-0-1">1-0-1</option>
                    <option value="1-0-0">1-0-0</option>
                    <option value="0-0-1">0-0-1</option>
                    <option value="1-1-1">1-1-1</option>
                    <option value="SOS">SOS</option>
                  </select>
                  <select
                    value={medTiming}
                    onChange={(e) =>
                      setMedTiming(e.target.value as PrescribedMedicine['timing'])
                    }
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                  >
                    <option value="After Food">After Food</option>
                    <option value="Before Food">Before Food</option>
                    <option value="Empty Stomach">Empty Stomach</option>
                    <option value="At Bedtime">At Bedtime</option>
                  </select>
                  <select
                    value={medDuration}
                    onChange={(e) => setMedDuration(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                  >
                    <option value="3 Days">3 Days</option>
                    <option value="5 Days">5 Days</option>
                    <option value="7 Days">7 Days</option>
                    <option value="15 Days">15 Days</option>
                    <option value="30 Days">30 Days</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMedicine}
                    className="sm:col-span-1 flex items-center justify-center rounded-lg bg-[#0F766E] py-2 text-white hover:bg-[#0d655e] cursor-pointer"
                    title="Add Medicine"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {medicines.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {medicines.map((m, idx) => (
                      <div
                        key={`${m.medicineId}-${idx}`}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 border border-slate-200 text-xs"
                      >
                        <div>
                          <span className="font-bold text-[#0F172A]">
                            {m.brandName}
                          </span>{' '}
                          <span className="text-slate-500">({m.genericSalt})</span>
                          <div className="mt-0.5 text-[11px] text-[#0F766E] font-semibold">
                            {m.dosage} • {m.timing} • {m.duration}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMedicine(idx)}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-[#EF4444] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {activePatientLabs.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                  <p className="text-xs font-bold text-[#0F172A]">
                    Patient Diagnostic Lab Orders ({activePatientLabs.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activePatientLabs.map((lab) => (
                      <div
                        key={lab.id}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-mono font-bold text-slate-700">
                          {lab.orderCode}
                        </span>
                        <span className="font-semibold text-[#0F172A]">
                          {lab.testName}
                        </span>
                        <LabStatusBadge status={lab.status} />
                        {lab.status === 'Report Ready' && (
                          <button
                            type="button"
                            onClick={() => setViewingLabOrder(lab)}
                            className="font-bold text-[#0F766E] underline cursor-pointer"
                          >
                            View Report
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d655e] cursor-pointer"
              >
                <Send className="h-4 w-4" />
                Save & Dispatch QR Prescription (1-Click Sync)
              </button>
            </form>
          )}
        </section>
      </div>

      {viewingLabOrder && activePatient && (
        <ReportModal
          order={viewingLabOrder}
          patient={activePatient}
          doctor={state.doctors.find((d) => d.id === viewingLabOrder.doctorId)}
          onClose={() => setViewingLabOrder(null)}
        />
      )}

      {dispatchedRx && (
        <PrescriptionModal
          prescription={dispatchedRx}
          patient={
            state.patients.find((p) => p.id === dispatchedRx.patientId) ??
            state.patients[0]
          }
          doctor={
            state.doctors.find((d) => d.id === dispatchedRx.doctorId) ??
            state.doctors[0]
          }
          onClose={() => setDispatchedRx(null)}
        />
      )}
    </div>
  );
};
