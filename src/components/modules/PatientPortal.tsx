import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  FlaskConical,
  QrCode,
  ShieldAlert,
  Sparkles,
  Star,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import {
  DEPARTMENTS,
  suggestDepartmentFromSymptoms,
} from '../../data/seedData';
import { useHms } from '../../store/hmsStore';
import type {
  ConsultationMode,
  Department,
  LabOrder,
  Prescription,
  PriorityLevel,
} from '../../types/hms';
import {
  LabStatusBadge,
  PriorityBadge,
  QueueStatusBadge,
} from '../shared/StatusBadge';
import { PrescriptionModal, TokenSlipModal } from '../shared/QrSlipModal';
import { downloadLabReportText, ReportModal } from '../shared/ReportModal';

interface PatientPortalProps {
  selectedPatientId: string;
  onSelectPatientId: (id: string) => void;
  onJumpToPharmacy: (rxId: string) => void;
}

const SYMPTOM_CHIPS = [
  'Chest pain & high BP',
  'Seasonal fever & sore throat',
  'Right knee joint pain',
  'Child fever & cough',
];

export const PatientPortal: React.FC<PatientPortalProps> = ({
  selectedPatientId,
  onSelectPatientId,
  onJumpToPharmacy,
}) => {
  const {
    state,
    sortedQueue,
    currentlyServing,
    bookAppointment,
    cancelQueueToken,
    rescheduleQueueToken,
  } = useHms();

  const patient =
    state.patients.find((p) => p.id === selectedPatientId) ?? state.patients[0];

  const [symptoms, setSymptoms] = useState('');
  const [department, setDepartment] = useState<Department>('General Medicine');
  const [doctorId, setDoctorId] = useState<string>('doc-2');
  const [appointmentDate, setAppointmentDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState<string>('10:30 AM');
  const [mode, setMode] = useState<ConsultationMode>('In-Person OPD');
  const [priority, setPriority] = useState<PriorityLevel>(
    patient?.isSeniorCitizen ? 'Senior Citizen' : 'Normal'
  );
  const [bookingSuccessId, setBookingSuccessId] = useState<string | null>(null);

  const [activeSlipId, setActiveSlipId] = useState<string | null>(null);
  const [activeRx, setActiveRx] = useState<Prescription | null>(null);
  const [activeReport, setActiveReport] = useState<LabOrder | null>(null);
  const [videoRoomLink, setVideoRoomLink] = useState<string | null>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleSlot, setRescheduleSlot] = useState('');

  const deptDoctors = useMemo(
    () => state.doctors.filter((d) => d.department === department),
    [department, state.doctors]
  );

  const selectedDoctor =
    state.doctors.find((d) => d.id === doctorId) ??
    deptDoctors[0] ??
    state.doctors[0];

  const smartSuggestion = useMemo(() => {
    if (symptoms.trim().length < 3) return null;
    return suggestDepartmentFromSymptoms(symptoms, patient?.isSeniorCitizen);
  }, [symptoms, patient?.isSeniorCitizen]);

  const handleApplySuggestion = () => {
    if (!smartSuggestion) return;
    setDepartment(smartSuggestion.department);
    const matchedDoc = state.doctors.find(
      (d) => d.department === smartSuggestion.department
    );
    if (matchedDoc) {
      setDoctorId(matchedDoc.id);
      setTimeSlot(matchedDoc.availableSlots[0]);
    }
    setPriority(smartSuggestion.priority);
  };

  const handleDepartmentChange = (nextDept: Department) => {
    setDepartment(nextDept);
    const firstDoc = state.doctors.find((d) => d.department === nextDept);
    if (firstDoc) {
      setDoctorId(firstDoc.id);
      setTimeSlot(firstDoc.availableSlots[0]);
    }
  };

  const handlePatientSwitch = (nextId: string) => {
    onSelectPatientId(nextId);
    const nextPat = state.patients.find((p) => p.id === nextId);
    if (nextPat) {
      setPriority(nextPat.isSeniorCitizen ? 'Senior Citizen' : 'Normal');
    }
  };

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !selectedDoctor) return;
    const entry = bookAppointment({
      patientId: patient.id,
      doctorId: selectedDoctor.id,
      department,
      bookingSource: 'Online',
      consultationMode: mode,
      priority,
      appointmentDate,
      timeSlot,
      symptoms: symptoms || 'Routine OPD consultation',
    });
    setBookingSuccessId(entry.id);
    setSymptoms('');
  };

  const patientActiveToken = useMemo(
    () =>
      sortedQueue.find(
        (q) =>
          q.patientId === patient?.id &&
          (q.status === 'Waiting' ||
            q.status === 'In Consultation' ||
            q.status === 'On Hold')
      ),
    [sortedQueue, patient?.id]
  );

  const activeTokenDoctor = patientActiveToken
    ? state.doctors.find((d) => d.id === patientActiveToken.doctorId)
    : undefined;

  const waitingAheadCount = useMemo(() => {
    if (!patientActiveToken) return 0;
    if (patientActiveToken.status === 'In Consultation') return 0;
    const waitingList = sortedQueue.filter((q) => q.status === 'Waiting');
    const idx = waitingList.findIndex((q) => q.id === patientActiveToken.id);
    const inConsultCount = sortedQueue.filter(
      (q) => q.status === 'In Consultation'
    ).length;
    return Math.max(0, idx) + (inConsultCount > 0 ? 1 : 0);
  }, [patientActiveToken, sortedQueue]);

  const estimatedWaitMins = waitingAheadCount * 8;

  const patientPrescriptions = useMemo(
    () => state.prescriptions.filter((rx) => rx.patientId === patient?.id),
    [state.prescriptions, patient?.id]
  );

  const patientLabOrders = useMemo(
    () => state.labOrders.filter((l) => l.patientId === patient?.id),
    [state.labOrders, patient?.id]
  );

  const slipEntry = state.queue.find((q) => q.id === activeSlipId);
  const slipDoctor = slipEntry
    ? state.doctors.find((d) => d.id === slipEntry.doctorId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Patient Context Switcher */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E] font-bold">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Viewing Portal As
                </span>
                {patient?.isSeniorCitizen && (
                  <PriorityBadge priority="Senior Citizen" />
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span className="font-mono">ABHA: {patient?.abhaId}</span>
                <span>•</span>
                <span>
                  Blood: <strong className="text-[#EF4444]">{patient?.bloodGroup}</strong>
                </span>
                <span>•</span>
                <span>{patient?.phone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="patient-select" className="text-xs font-semibold text-slate-500">
              Family Profile Switcher:
            </label>
            <select
              id="patient-select"
              value={patient?.id}
              onChange={(e) => handlePatientSwitch(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-hidden"
            >
              {state.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.age}y, {p.gender[0]})
                  {p.isSeniorCitizen ? ' ★ Senior' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
        {patient && patient.allergies.length > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/8 px-3.5 py-2 text-xs text-[#EF4444]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              <strong>Allergy Alert:</strong> Known sensitivity to{' '}
              <span className="underline">{patient.allergies.join(', ')}</span>{' '}
              — flagged automatically in Doctor e-Prescription Console.
            </span>
          </div>
        )}
      </div>

      {/* Live OPD Token Tracker */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#115E59] p-5 text-white shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#CCFBF1]">
              Live Hospital Display
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
              <Activity className="h-3 w-3 animate-pulse" />
              OPD Live
            </span>
          </div>
          {currentlyServing ? (
            <div className="mt-3">
              <p className="text-xs text-[#CCFBF1]/90">Currently Serving</p>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="font-mono text-4xl font-extrabold tracking-tight">
                  #{currentlyServing.tokenNumber}
                </span>
                <span className="text-sm font-semibold text-[#CCFBF1]">
                  {
                    state.patients.find((p) => p.id === currentlyServing.patientId)
                      ?.name
                  }
                </span>
              </div>
              <p className="mt-2 text-xs text-white/80">
                {
                  state.doctors.find((d) => d.id === currentlyServing.doctorId)
                    ?.name
                }{' '}
                • {currentlyServing.department}
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-white/80">No active consultations right now.</p>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                Your Live OPD Token Tracker
              </h2>
              <p className="text-xs text-slate-500">
                Real-time queue position synced with Reception & Doctor Console
              </p>
            </div>
            {patientActiveToken && (
              <button
                type="button"
                onClick={() => setActiveSlipId(patientActiveToken.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E]/30 bg-[#CCFBF1]/40 px-3 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#CCFBF1] cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" />
                Show QR Token Slip
              </button>
            )}
          </div>

          {patientActiveToken ? (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">Your Token</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F766E]">
                    #{patientActiveToken.tokenNumber}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500">
                    Slot: {patientActiveToken.timeSlot}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">Live Status</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <QueueStatusBadge status={patientActiveToken.status} />
                  </div>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">Est. Wait Time</p>
                  <p className="mt-1 flex items-center gap-1 text-lg font-bold text-[#0F172A]">
                    <Clock className="h-4 w-4 text-[#F59E0B]" />
                    {patientActiveToken.status === 'In Consultation'
                      ? 'Now!'
                      : patientActiveToken.status === 'On Hold'
                        ? 'On Hold'
                        : `~${estimatedWaitMins} mins`}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500">Mode & Triage</p>
                  <div className="mt-1 flex flex-col gap-1">
                    <PriorityBadge priority={patientActiveToken.priority} />
                    {patientActiveToken.videoMeetLink && (
                      <button
                        type="button"
                        onClick={() =>
                          setVideoRoomLink(patientActiveToken.videoMeetLink!)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        <Video className="h-3 w-3" />
                        Join Video Meet
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {(patientActiveToken.status === 'Waiting' ||
                patientActiveToken.status === 'On Hold') && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
                  <span className="text-slate-600">
                    Need to adjust your visit? Reschedule slot or cancel token:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {!rescheduleOpen ? (
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleSlot(
                            activeTokenDoctor?.availableSlots[0] ??
                              patientActiveToken.timeSlot
                          );
                          setRescheduleOpen(true);
                        }}
                        className="rounded-lg border border-[#0F766E]/30 bg-white px-3 py-1 font-bold text-[#0F766E] hover:bg-[#CCFBF1]/40 cursor-pointer"
                      >
                        Reschedule Slot
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={rescheduleSlot}
                          onChange={(e) => setRescheduleSlot(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {(
                            activeTokenDoctor?.availableSlots ?? [
                              '10:30 AM',
                              '11:30 AM',
                              '04:00 PM',
                            ]
                          ).map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            rescheduleQueueToken(
                              patientActiveToken.id,
                              rescheduleSlot
                            );
                            setRescheduleOpen(false);
                          }}
                          className="rounded-lg bg-[#0F766E] px-2.5 py-1 font-bold text-white cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRescheduleOpen(false)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => cancelQueueToken(patientActiveToken.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 font-bold text-[#EF4444] hover:bg-rose-100 cursor-pointer"
                    >
                      Cancel Token
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4">
              <p className="text-xs text-slate-600">
                <strong>{patient?.name}</strong> has no active queue token right now. Book an appointment below to receive an instant live token.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Book Online Appointment + Digital Health Vault */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Book Online Appointment */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Book Online Appointment
              </h2>
              <p className="text-xs text-slate-500">
                Smart symptom triage + instant OPD token generation
              </p>
            </div>
            <span className="rounded-lg bg-[#CCFBF1] px-2.5 py-1 text-xs font-bold text-[#0F766E]">
              Instant Token
            </span>
          </div>

          <form onSubmit={handleBook} className="mt-4 space-y-4">
            {/* Smart Symptom Input */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Describe Symptoms (Smart Triage Assistant)
                </label>
                <span className="text-[11px] text-slate-400">
                  Auto-suggests Department & Priority
                </span>
              </div>
              <textarea
                rows={2}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="e.g., Chest pain and high BP, or seasonal fever with sore throat..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white focus:outline-hidden"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SYMPTOM_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSymptoms(chip)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#14B8A6] hover:bg-[#CCFBF1]/40 hover:text-[#0F766E] cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>

              {smartSuggestion && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#14B8A6]/40 bg-[#CCFBF1]/35 p-3">
                  <div className="flex items-start gap-2 text-xs">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                    <div>
                      <p className="font-bold text-[#0F766E]">
                        Suggested: {smartSuggestion.department} •{' '}
                        <span
                          className={
                            smartSuggestion.priority === 'Emergency'
                              ? 'text-[#EF4444]'
                              : ''
                          }
                        >
                          {smartSuggestion.priority}
                        </span>
                      </p>
                      <p className="text-slate-600">{smartSuggestion.reason}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplySuggestion}
                    className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
                  >
                    Apply Suggestion
                  </button>
                </div>
              )}
            </div>

            {/* Department & Mode */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) =>
                    handleDepartmentChange(e.target.value as Department)
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-hidden"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Consultation Mode
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(['In-Person OPD', 'Online Video Meet'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                        mode === m
                          ? 'border-[#0F766E] bg-[#CCFBF1]/60 text-[#0F766E]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m === 'Online Video Meet' && <Video className="h-3.5 w-3.5" />}
                      {m === 'In-Person OPD' ? 'In-Person OPD' : 'Video Meet'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Doctor Selection */}
            <div>
              <label className="text-xs font-bold text-slate-700">
                Select Specialist Doctor
              </label>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5">
                {deptDoctors.map((doc) => {
                  const selected = selectedDoctor?.id === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setDoctorId(doc.id);
                        setTimeSlot(doc.availableSlots[0]);
                      }}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                        selected
                          ? 'border-[#0F766E] bg-[#CCFBF1]/25 ring-1 ring-[#0F766E]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{doc.name}</p>
                        <p className="text-xs text-slate-500">
                          {doc.qualification} • {doc.experienceYears} yrs exp •{' '}
                          {doc.roomNumber}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {doc.rating}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-[#0F766E]">
                          ₹{doc.consultationFee}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date, Time Slot & Priority */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Appointment Date
                </label>
                <div className="relative mt-1.5">
                  <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm font-semibold text-[#0F172A] focus:border-[#0F766E] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Triage Priority
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['Normal', 'Senior Citizen', 'Emergency'] as const).map(
                    (lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setPriority(lvl)}
                        className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition cursor-pointer ${
                          priority === lvl
                            ? lvl === 'Emergency'
                              ? 'border-[#EF4444] bg-[#EF4444]/10 text-[#EF4444]'
                              : lvl === 'Senior Citizen'
                                ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-amber-900'
                                : 'border-[#0F766E] bg-[#CCFBF1]/60 text-[#0F766E]'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {lvl === 'Senior Citizen' ? 'Senior' : lvl}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Available Time Slots
              </label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {selectedDoctor?.availableSlots.map((slot) => {
                  const isDisabled =
                    selectedDoctor.disabledSlots?.includes(slot) ?? false;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setTimeSlot(slot)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${
                        timeSlot === slot && !isDisabled
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#0F766E]/50'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0d655e] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Booking & Generate Live Token (₹
              {selectedDoctor?.consultationFee})
            </button>

            {bookingSuccessId && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900">
                <span className="font-semibold">
                  Booking confirmed! Your live OPD token is synced across Reception & Doctor Console.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSlipId(bookingSuccessId)}
                  className="font-bold text-[#0F766E] underline cursor-pointer"
                >
                  Open Token Slip
                </button>
              </div>
            )}
          </form>
        </section>

        {/* Digital Health Vault & QR Prescriptions */}
        <section className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#0F766E]" />
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Digital Health Vault & QR Prescriptions
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                {patientPrescriptions.length} Rx
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {patientPrescriptions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-center text-xs text-slate-500">
                  No completed prescriptions for {patient?.name} yet. Tip: switch to{' '}
                  <strong>Ananya Singh</strong> or <strong>Vikramaditya Rao</strong>, or dispatch one from Doctor Console!
                </div>
              ) : (
                patientPrescriptions.map((rx) => {
                  const doc = state.doctors.find((d) => d.id === rx.doctorId);
                  return (
                    <div
                      key={rx.id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-[#CCFBF1] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E]">
                              {rx.rxCode}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(rx.createdAt).toLocaleDateString('en-IN')}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-[#0F172A]">
                            {rx.diagnosis}
                          </p>
                          <p className="text-xs text-slate-600">
                            {doc?.name} • {rx.medicines.length} medicine(s)
                          </p>
                        </div>
                        <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5">
                          <QRCodeSVG value={rx.rxCode} size={48} />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveRx(rx)}
                          className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
                        >
                          View QR Prescription
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpToPharmacy(rx.id)}
                          className="rounded-lg border border-[#0F766E]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/40 cursor-pointer"
                        >
                          Order / Compare Generics
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Lab Reports Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-[#0F766E]" />
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Diagnostic Lab Reports
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                {patientLabOrders.length} Tests
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {patientLabOrders.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-center text-xs text-slate-500">
                  No lab tests ordered for {patient?.name}.
                </p>
              ) : (
                patientLabOrders.map((order) => {
                  const doc = state.doctors.find((d) => d.id === order.doctorId);
                  return (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-700">
                            {order.orderCode}
                          </span>
                          <LabStatusBadge status={order.status} />
                        </div>
                        <p className="mt-0.5 text-xs font-bold text-[#0F172A]">
                          {order.testName}
                        </p>
                      </div>

                      {order.status === 'Report Ready' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveReport(order)}
                            className="rounded-lg bg-[#0F766E] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0d655e] cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patient && downloadLabReportText(order, patient, doc)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                            Download
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-500">
                          Awaiting Lab Publish
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {patient && patient.allergies.length > 0 && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#EF4444]" />
                <span>
                  <strong>Known Allergies:</strong> {patient.allergies.join(', ')}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modals */}
      {slipEntry && patient && slipDoctor && (
        <TokenSlipModal
          entry={slipEntry}
          patient={
            state.patients.find((p) => p.id === slipEntry.patientId) ?? patient
          }
          doctor={slipDoctor}
          onClose={() => setActiveSlipId(null)}
        />
      )}

      {activeRx && patient && (
        <PrescriptionModal
          prescription={activeRx}
          patient={patient}
          doctor={
            state.doctors.find((d) => d.id === activeRx.doctorId) ??
            state.doctors[0]
          }
          onClose={() => setActiveRx(null)}
          onOpenPharmacy={onJumpToPharmacy}
        />
      )}

      {activeReport && patient && (
        <ReportModal
          order={activeReport}
          patient={patient}
          doctor={state.doctors.find((d) => d.id === activeReport.doctorId)}
          onClose={() => setActiveReport(null)}
        />
      )}

      {videoRoomLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0F766E]">
                <Video className="h-5 w-5" />
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Tele-OPD Video Consultation Room
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVideoRoomLink(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 rounded-xl bg-slate-900 p-6 text-center text-white">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0F766E]">
                <Video className="h-7 w-7" />
              </div>
              <p className="mt-3 text-sm font-bold">
                Encrypted MediSync Video Lobby Ready
              </p>
              <p className="mt-1 font-mono text-xs text-[#CCFBF1]">
                {videoRoomLink}
              </p>
              <p className="mt-2 text-xs text-slate-300">
                Your camera & mic will activate when the doctor clicks &ldquo;Call Next Patient&rdquo;.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVideoRoomLink(null)}
              className="mt-4 w-full rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
            >
              Keep Waiting in Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
