import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createSeedState,
  evaluateLabFlag,
  LAB_TEST_TEMPLATES,
} from '../data/seedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AuthSession,
  BookingSource,
  ConsultationMode,
  Department,
  Doctor,
  HmsState,
  LabOrder,
  LabParameter,
  LabStatus,
  Patient,
  PharmacyOrder,
  PrescribedMedicine,
  Prescription,
  PriorityLevel,
  QueueEntry,
  Vitals,
} from '../types/hms';

const STORAGE_KEY = 'medisync_hms_state_v1';
const SESSION_STORAGE_KEY = 'medisync_hms_session_v1';
const CHANNEL_NAME = 'medisync_hms_sync_v1';

export interface SyncToast {
  id: string;
  message: string;
  module: string;
  timestamp: string;
}

export interface BookAppointmentInput {
  patientId?: string;
  newPatient?: {
    name: string;
    age: number;
    gender: 'Male' | 'Female' | 'Other';
    phone: string;
    city?: string;
  };
  doctorId: string;
  department: Department;
  bookingSource: BookingSource;
  consultationMode: ConsultationMode;
  priority: PriorityLevel;
  appointmentDate: string;
  timeSlot: string;
  symptoms: string;
}

export interface DispatchPrescriptionInput {
  queueId?: string;
  patientId: string;
  doctorId: string;
  diagnosis: string;
  clinicalNotes: string;
  medicines: PrescribedMedicine[];
  orderedTests: string[];
  followUpDays: number;
  vitals?: Vitals;
}

export interface PlacePharmacyOrderInput {
  prescriptionId: string;
  pharmacyId: string;
  patientId: string;
  fulfillmentMode: 'Store Pickup' | 'Home Delivery';
  useGeneric: boolean;
  totalAmount: number;
  savingsAmount: number;
  deliveryAddress?: string;
}

export interface AddDoctorInput {
  name: string;
  department: Department;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  roomNumber: string;
  availableSlots: string[];
}

interface HmsContextValue {
  state: HmsState;
  session: AuthSession | null;
  login: (session: AuthSession) => void;
  logout: () => void;
  syncMode: 'supabase' | 'local';
  lastSyncAt: string;
  toasts: SyncToast[];
  dismissToast: (id: string) => void;
  sortedQueue: QueueEntry[];
  currentlyServing: QueueEntry | undefined;
  bookAppointment: (input: BookAppointmentInput) => QueueEntry;
  updateQueuePriority: (queueId: string, priority: PriorityLevel) => void;
  updateQueueVitals: (queueId: string, vitals: Vitals) => void;
  startConsultation: (queueId: string) => void;
  callNextPatient: (doctorId?: string) => QueueEntry | null;
  holdQueueToken: (queueId: string) => void;
  cancelQueueToken: (queueId: string) => void;
  rescheduleQueueToken: (
    queueId: string,
    timeSlot: string,
    appointmentDate?: string
  ) => void;
  completeConsultation: (queueId: string) => void;
  dispatchPrescription: (input: DispatchPrescriptionInput) => Prescription;
  addManualLabOrder: (input: {
    patientId: string;
    testName: string;
    priority: PriorityLevel;
  }) => LabOrder;
  updateLabStatus: (orderId: string, status: LabStatus, technicianName?: string) => void;
  publishLabReport: (
    orderId: string,
    values: Record<string, string>,
    technicianName: string,
    remarks: string
  ) => void;
  placePharmacyOrder: (input: PlacePharmacyOrderInput) => PharmacyOrder;
  addDoctor: (input: AddDoctorInput) => Doctor;
  updateDoctor: (doctorId: string, patch: Partial<Doctor>) => void;
  toggleDoctorSlot: (doctorId: string, slot: string) => void;
  resetDemoData: () => void;
}

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  Emergency: 0,
  'Senior Citizen': 1,
  Normal: 2,
};

export function sortQueueEntries(entries: QueueEntry[]): QueueEntry[] {
  const statusWeight: Record<QueueEntry['status'], number> = {
    'In Consultation': 0,
    Waiting: 1,
    'On Hold': 2,
    Completed: 3,
    Cancelled: 4,
  };

  return [...entries].sort((a, b) => {
    const sw = statusWeight[a.status] - statusWeight[b.status];
    if (sw !== 0) return sw;

    if (a.status === 'Waiting' && b.status === 'Waiting') {
      const pw = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (pw !== 0) return pw;
      return a.tokenNumber - b.tokenNumber;
    }

    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function loadInitialState(): HmsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HmsState;
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.queue)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  const seeded = createSeedState();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // Ignore storage quota errors
  }
  return seeded;
}

function loadInitialSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthSession;
      if (parsed && parsed.role && parsed.userId) return parsed;
    }
  } catch {
    // Ignore invalid session
  }
  return null;
}

const HmsContext = createContext<HmsContextValue | null>(null);

export const HmsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<HmsState>(() => loadInitialState());
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadInitialSession()
  );
  const [lastSyncAt, setLastSyncAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const [toasts, setToasts] = useState<SyncToast[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const tabIdRef = useRef<string>(
    `tab-${Math.random().toString(36).slice(2, 9)}`
  );

  const pushToast = useCallback((message: string, module: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [
      { id, message, module, timestamp: new Date().toISOString() },
      ...prev.slice(0, 3),
    ]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // BroadcastChannel + storage listener for instant cross-tab zero-config sync
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        const payload = event.data as {
          type?: 'STATE_SYNC' | 'SESSION_SYNC';
          senderId: string;
          nextState?: HmsState;
          nextSession?: AuthSession | null;
          toast?: { message: string; module: string };
        };
        if (!payload || payload.senderId === tabIdRef.current) return;

        if (payload.type === 'SESSION_SYNC') {
          setSession(payload.nextSession ?? null);
          setLastSyncAt(new Date().toISOString());
          if (payload.toast) {
            pushToast(
              `${payload.toast.message} (Synced)`,
              payload.toast.module
            );
          }
          return;
        }

        if (payload.nextState) {
          setState(payload.nextState);
          setLastSyncAt(new Date().toISOString());
          if (payload.toast) {
            pushToast(
              `${payload.toast.message} (Synced)`,
              payload.toast.module
            );
          }
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as HmsState;
          setState(parsed);
          setLastSyncAt(new Date().toISOString());
        } catch {
          // Ignore malformed event
        }
      }
      if (e.key === SESSION_STORAGE_KEY) {
        try {
          setSession(e.newValue ? (JSON.parse(e.newValue) as AuthSession) : null);
          setLastSyncAt(new Date().toISOString());
        } catch {
          // Ignore malformed session
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
      channelRef.current = null;
    };
  }, [pushToast]);

  // Optional Supabase Realtime subscription when env vars are configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const client = supabase;
    const channel = client
      .channel('medisync-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'opd_queue' },
        () => {
          setLastSyncAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'prescriptions' },
        () => {
          setLastSyncAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lab_orders' },
        () => {
          setLastSyncAt(new Date().toISOString());
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  const commitState = useCallback(
    (
      updater: (prev: HmsState) => HmsState,
      toast?: { message: string; module: string }
    ) => {
      setState((prev) => {
        const next = updater(prev);
        const stamped: HmsState = {
          ...next,
          lastUpdated: new Date().toISOString(),
        };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
        } catch {
          // Ignore storage error
        }
        channelRef.current?.postMessage({
          senderId: tabIdRef.current,
          nextState: stamped,
          toast,
        });
        setLastSyncAt(stamped.lastUpdated);
        return stamped;
      });
      if (toast) {
        pushToast(toast.message, toast.module);
      }
    },
    [pushToast]
  );

  const bookAppointment = useCallback(
    (input: BookAppointmentInput): QueueEntry => {
      const now = new Date().toISOString();
      let createdPatient: Patient | null = null;
      let resolvedPatientId = input.patientId ?? '';

      if (input.newPatient) {
        resolvedPatientId = `pat-${Date.now().toString(36)}`;
        createdPatient = {
          id: resolvedPatientId,
          name: input.newPatient.name.trim(),
          age: input.newPatient.age,
          gender: input.newPatient.gender,
          phone: input.newPatient.phone.trim(),
          bloodGroup: 'O+',
          abhaId: `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(
            1000 + Math.random() * 9000
          )}-${Math.floor(1000 + Math.random() * 9000)}`,
          isSeniorCitizen: input.newPatient.age >= 60,
          city: input.newPatient.city?.trim() || 'Bengaluru',
          allergies: [],
        };
      }

      const tokenNum = state.nextTokenNumber;
      const entryId = `q-${tokenNum}-${Date.now().toString(36).slice(-4)}`;
      const entry: QueueEntry = {
        id: entryId,
        tokenNumber: tokenNum,
        patientId: resolvedPatientId,
        doctorId: input.doctorId,
        department: input.department,
        bookingSource: input.bookingSource,
        consultationMode: input.consultationMode,
        priority: input.priority,
        status: 'Waiting',
        appointmentDate: input.appointmentDate,
        timeSlot: input.timeSlot,
        symptoms: input.symptoms.trim() || 'General consultation',
        videoMeetLink:
          input.consultationMode === 'Online Video Meet'
            ? `https://meet.medisync.in/opd-${tokenNum}`
            : undefined,
        vitals: { bp: '120/80', pulse: '78', temp: '98.6°F', spo2: '98%' },
        createdAt: now,
        updatedAt: now,
      };

      commitState(
        (prev) => {
          const actualToken = prev.nextTokenNumber;
          const syncedEntry: QueueEntry = {
            ...entry,
            tokenNumber: actualToken,
            videoMeetLink:
              input.consultationMode === 'Online Video Meet'
                ? `https://meet.medisync.in/opd-${actualToken}`
                : undefined,
          };
          return {
            ...prev,
            nextTokenNumber: actualToken + 1,
            patients: createdPatient
              ? [createdPatient, ...prev.patients]
              : prev.patients,
            queue: [...prev.queue, syncedEntry],
          };
        },
        {
          message: `Token #${tokenNum} (${input.priority}) added to ${input.department} queue`,
          module: input.bookingSource === 'Online' ? 'Patient Portal' : 'Ticket Counter',
        }
      );

      // Sync to Supabase if configured
      if (isSupabaseConfigured && supabase) {
        if (createdPatient) {
          void supabase.from('patients').upsert({
            id: createdPatient.id,
            name: createdPatient.name,
            age: createdPatient.age,
            gender: createdPatient.gender,
            phone: createdPatient.phone,
            blood_group: createdPatient.bloodGroup,
            abha_id: createdPatient.abhaId,
            is_senior_citizen: createdPatient.isSeniorCitizen,
            city: createdPatient.city,
          });
        }
        void supabase.from('opd_queue').upsert({
          id: entry.id,
          token_number: entry.tokenNumber,
          patient_id: entry.patientId,
          doctor_id: entry.doctorId,
          department: entry.department,
          booking_source: entry.bookingSource,
          consultation_mode: entry.consultationMode,
          priority: entry.priority,
          status: entry.status,
          appointment_date: entry.appointmentDate,
          time_slot: entry.timeSlot,
          symptoms: entry.symptoms,
          video_meet_link: entry.videoMeetLink ?? null,
          vitals: entry.vitals,
        });
      }

      return entry;
    },
    [commitState, state.nextTokenNumber]
  );

  const updateQueuePriority = useCallback(
    (queueId: string, priority: PriorityLevel) => {
      const target = state.queue.find((q) => q.id === queueId);
      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) =>
            q.id === queueId
              ? { ...q, priority, updatedAt: new Date().toISOString() }
              : q
          ),
        }),
        {
          message: target
            ? `Token #${target.tokenNumber} priority set to ${priority}`
            : `Queue priority updated to ${priority}`,
          module: 'Ticket Counter',
        }
      );

      if (isSupabaseConfigured && supabase) {
        void supabase
          .from('opd_queue')
          .update({ priority, updated_at: new Date().toISOString() })
          .eq('id', queueId);
      }
    },
    [commitState, state.queue]
  );

  const updateQueueVitals = useCallback(
    (queueId: string, vitals: Vitals) => {
      commitState((prev) => ({
        ...prev,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? { ...q, vitals, updatedAt: new Date().toISOString() }
            : q
        ),
      }));
    },
    [commitState]
  );

  const startConsultation = useCallback(
    (queueId: string) => {
      const target = state.queue.find((q) => q.id === queueId);
      if (!target) return;
      const now = new Date().toISOString();

      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) => {
            if (q.id === queueId) {
              return { ...q, status: 'In Consultation', updatedAt: now };
            }
            if (
              q.doctorId === target.doctorId &&
              q.status === 'In Consultation'
            ) {
              return { ...q, status: 'Completed', updatedAt: now };
            }
            return q;
          }),
        }),
        {
          message: `Token #${target.tokenNumber} is now In Consultation`,
          module: 'Doctor Console',
        }
      );
    },
    [commitState, state.queue]
  );

  const callNextPatient = useCallback(
    (doctorId?: string): QueueEntry | null => {
      const sorted = sortQueueEntries(state.queue);
      const nextWaiting = sorted.find(
        (q) => q.status === 'Waiting' && (!doctorId || q.doctorId === doctorId)
      );
      if (!nextWaiting) return null;

      const now = new Date().toISOString();
      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) => {
            if (q.id === nextWaiting.id) {
              return { ...q, status: 'In Consultation', updatedAt: now };
            }
            if (
              q.status === 'In Consultation' &&
              (!doctorId || q.doctorId === doctorId)
            ) {
              return { ...q, status: 'Completed', updatedAt: now };
            }
            return q;
          }),
        }),
        {
          message: `Called Token #${nextWaiting.tokenNumber} (${nextWaiting.priority}) into OPD`,
          module: 'Doctor Console',
        }
      );

      return nextWaiting;
    },
    [commitState, state.queue]
  );

  const completeConsultation = useCallback(
    (queueId: string) => {
      const target = state.queue.find((q) => q.id === queueId);
      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) =>
            q.id === queueId
              ? {
                  ...q,
                  status: 'Completed',
                  updatedAt: new Date().toISOString(),
                }
              : q
          ),
        }),
        target
          ? {
              message: `Token #${target.tokenNumber} consultation completed`,
              module: 'Doctor Console',
            }
          : undefined
      );
    },
    [commitState, state.queue]
  );

  const dispatchPrescription = useCallback(
    (input: DispatchPrescriptionInput): Prescription => {
      const now = new Date().toISOString();
      const rxNum = 101 + state.prescriptions.length;
      const rxId = `rx-${Date.now().toString(36)}`;
      const rxCode = `RX-2026-${rxNum}`;

      const newRx: Prescription = {
        id: rxId,
        rxCode,
        patientId: input.patientId,
        doctorId: input.doctorId,
        queueId: input.queueId,
        diagnosis: input.diagnosis.trim(),
        clinicalNotes: input.clinicalNotes.trim(),
        medicines: input.medicines,
        orderedTests: input.orderedTests,
        followUpDays: input.followUpDays,
        createdAt: now,
      };

      const queueEntry = state.queue.find((q) => q.id === input.queueId);
      const priority: PriorityLevel = queueEntry?.priority ?? 'Normal';

      const newLabOrders: LabOrder[] = input.orderedTests.map((testName, idx) => {
        const template = LAB_TEST_TEMPLATES[testName];
        const codeNum = 8801 + state.labOrders.length + idx;
        return {
          id: `lab-${Date.now().toString(36)}-${idx}`,
          orderCode: `LAB-${codeNum}`,
          patientId: input.patientId,
          doctorId: input.doctorId,
          prescriptionId: rxId,
          testName,
          category: template?.category ?? 'Diagnostics',
          priority,
          status: 'Sample Pending',
          source: 'Doctor Order',
          parameters: (template?.parameters ?? []).map((p) => ({
            ...p,
            value: '',
            flag: 'Pending',
          })),
          orderedAt: now,
        };
      });

      commitState(
        (prev) => ({
          ...prev,
          prescriptions: [newRx, ...prev.prescriptions],
          labOrders: [...newLabOrders, ...prev.labOrders],
          queue: prev.queue.map((q) =>
            q.id === input.queueId
              ? {
                  ...q,
                  status: 'Completed',
                  vitals: input.vitals ?? q.vitals,
                  updatedAt: now,
                }
              : q
          ),
        }),
        {
          message:
            newLabOrders.length > 0
              ? `Dispatched ${rxCode} & pushed ${newLabOrders.length} lab test(s) to Laboratory`
              : `Dispatched QR Prescription ${rxCode} to Patient Vault`,
          module: 'Doctor Console',
        }
      );

      if (isSupabaseConfigured && supabase) {
        void supabase.from('prescriptions').upsert({
          id: newRx.id,
          rx_code: newRx.rxCode,
          patient_id: newRx.patientId,
          doctor_id: newRx.doctorId,
          queue_id: newRx.queueId ?? null,
          diagnosis: newRx.diagnosis,
          clinical_notes: newRx.clinicalNotes,
          medicines: newRx.medicines,
          ordered_tests: newRx.orderedTests,
          follow_up_days: newRx.followUpDays,
        });
        for (const lo of newLabOrders) {
          void supabase.from('lab_orders').upsert({
            id: lo.id,
            order_code: lo.orderCode,
            patient_id: lo.patientId,
            doctor_id: lo.doctorId ?? null,
            prescription_id: lo.prescriptionId ?? null,
            test_name: lo.testName,
            category: lo.category,
            priority: lo.priority,
            status: lo.status,
            source: lo.source,
            parameters: lo.parameters,
          });
        }
      }

      return newRx;
    },
    [commitState, state.labOrders.length, state.prescriptions.length, state.queue]
  );

  const addManualLabOrder = useCallback(
    (input: {
      patientId: string;
      testName: string;
      priority: PriorityLevel;
    }): LabOrder => {
      const now = new Date().toISOString();
      const template = LAB_TEST_TEMPLATES[input.testName];
      const codeNum = 8801 + state.labOrders.length;
      const newOrder: LabOrder = {
        id: `lab-${Date.now().toString(36)}`,
        orderCode: `LAB-${codeNum}`,
        patientId: input.patientId,
        testName: input.testName,
        category: template?.category ?? 'Diagnostics',
        priority: input.priority,
        status: 'Sample Pending',
        source: 'Walk-In Lab',
        parameters: (template?.parameters ?? []).map((p) => ({
          ...p,
          value: '',
          flag: 'Pending',
        })),
        orderedAt: now,
      };

      commitState(
        (prev) => ({
          ...prev,
          labOrders: [newOrder, ...prev.labOrders],
        }),
        {
          message: `Walk-in lab order ${newOrder.orderCode} (${input.testName}) created`,
          module: 'Laboratory System',
        }
      );

      return newOrder;
    },
    [commitState, state.labOrders.length]
  );

  const updateLabStatus = useCallback(
    (orderId: string, status: LabStatus, technicianName?: string) => {
      const target = state.labOrders.find((l) => l.id === orderId);
      commitState(
        (prev) => ({
          ...prev,
          labOrders: prev.labOrders.map((l) =>
            l.id === orderId
              ? {
                  ...l,
                  status,
                  technicianName: technicianName ?? l.technicianName,
                }
              : l
          ),
        }),
        target
          ? {
              message: `${target.orderCode} (${target.testName}) moved to ${status}`,
              module: 'Laboratory System',
            }
          : undefined
      );
    },
    [commitState, state.labOrders]
  );

  const publishLabReport = useCallback(
    (
      orderId: string,
      values: Record<string, string>,
      technicianName: string,
      remarks: string
    ) => {
      const target = state.labOrders.find((l) => l.id === orderId);
      const now = new Date().toISOString();

      commitState(
        (prev) => ({
          ...prev,
          labOrders: prev.labOrders.map((order) => {
            if (order.id !== orderId) return order;
            const updatedParams: LabParameter[] = order.parameters.map((p) => {
              const val = values[p.name] ?? p.value;
              return {
                ...p,
                value: val,
                flag: evaluateLabFlag(val, p.normalRange),
              };
            });
            return {
              ...order,
              status: 'Report Ready',
              parameters: updatedParams,
              technicianName: technicianName.trim() || 'Dr. Kavitha Rao (Pathologist)',
              remarks: remarks.trim(),
              reportedAt: now,
            };
          }),
        }),
        {
          message: target
            ? `Report Ready: ${target.orderCode} (${target.testName}) published to Patient Vault`
            : 'Lab report published',
          module: 'Laboratory System',
        }
      );
    },
    [commitState, state.labOrders]
  );

  const placePharmacyOrder = useCallback(
    (input: PlacePharmacyOrderInput): PharmacyOrder => {
      const now = new Date().toISOString();
      const orderCode = `PHM-${Math.floor(10000 + Math.random() * 90000)}`;
      const pin = `${Math.floor(1000 + Math.random() * 9000)}`;
      const newOrder: PharmacyOrder = {
        id: `po-${Date.now().toString(36)}`,
        orderCode,
        prescriptionId: input.prescriptionId,
        pharmacyId: input.pharmacyId,
        patientId: input.patientId,
        fulfillmentMode: input.fulfillmentMode,
        useGeneric: input.useGeneric,
        totalAmount: input.totalAmount,
        savingsAmount: input.savingsAmount,
        deliveryAddress: input.deliveryAddress,
        pickupPin: input.fulfillmentMode === 'Store Pickup' ? pin : undefined,
        status:
          input.fulfillmentMode === 'Store Pickup'
            ? 'Ready for Pickup'
            : 'Out for Delivery',
        createdAt: now,
      };

      const rx = state.prescriptions.find((r) => r.id === input.prescriptionId);
      const orderedMedIds = new Set(
        rx?.medicines.map((m) => m.medicineId) ?? []
      );

      commitState(
        (prev) => ({
          ...prev,
          pharmacyOrders: [newOrder, ...prev.pharmacyOrders],
          storeInventory: prev.storeInventory.map((inv) => {
            if (
              inv.pharmacyId === input.pharmacyId &&
              orderedMedIds.has(inv.medicineId) &&
              inv.quantity > 0
            ) {
              const nextQty = Math.max(0, inv.quantity - 1);
              return {
                ...inv,
                quantity: nextQty,
                stockStatus:
                  nextQty === 0
                    ? 'Out of Stock'
                    : nextQty <= 7
                      ? 'Low Stock'
                      : 'In Stock',
              };
            }
            return inv;
          }),
        }),
        {
          message: `${input.fulfillmentMode} ${orderCode} confirmed (₹${input.totalAmount})`,
          module: 'Nearby Medical Store',
        }
      );

      return newOrder;
    },
    [commitState, state.prescriptions]
  );

  const login = useCallback(
    (nextSession: AuthSession) => {
      setSession(nextSession);
      try {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify(nextSession)
        );
      } catch {
        // Ignore storage error
      }
      channelRef.current?.postMessage({
        type: 'SESSION_SYNC',
        senderId: tabIdRef.current,
        nextSession,
        toast: {
          message: `Signed in as ${nextSession.name} (${nextSession.role.toUpperCase()})`,
          module: 'RBAC Session',
        },
      });
      pushToast(
        `Welcome ${nextSession.name} — ${nextSession.role.toUpperCase()} Portal active`,
        'RBAC Session'
      );
    },
    [pushToast]
  );

  const logout = useCallback(() => {
    setSession(null);
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    channelRef.current?.postMessage({
      type: 'SESSION_SYNC',
      senderId: tabIdRef.current,
      nextSession: null,
      toast: {
        message: 'Session signed out',
        module: 'RBAC Session',
      },
    });
  }, []);

  const holdQueueToken = useCallback(
    (queueId: string) => {
      const target = state.queue.find((q) => q.id === queueId);
      if (!target) return;
      const nextStatus = target.status === 'On Hold' ? 'Waiting' : 'On Hold';
      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) =>
            q.id === queueId
              ? { ...q, status: nextStatus, updatedAt: new Date().toISOString() }
              : q
          ),
        }),
        {
          message:
            nextStatus === 'On Hold'
              ? `Token #${target.tokenNumber} placed On Hold / Skipped`
              : `Token #${target.tokenNumber} restored to Waiting queue`,
          module: 'Doctor Console',
        }
      );
    },
    [commitState, state.queue]
  );

  const cancelQueueToken = useCallback(
    (queueId: string) => {
      const target = state.queue.find((q) => q.id === queueId);
      if (!target) return;
      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) =>
            q.id === queueId
              ? {
                  ...q,
                  status: 'Cancelled',
                  updatedAt: new Date().toISOString(),
                }
              : q
          ),
        }),
        {
          message: `Token #${target.tokenNumber} cancelled by patient`,
          module: 'Patient Portal',
        }
      );
    },
    [commitState, state.queue]
  );

  const rescheduleQueueToken = useCallback(
    (queueId: string, timeSlot: string, appointmentDate?: string) => {
      const target = state.queue.find((q) => q.id === queueId);
      if (!target) return;
      commitState(
        (prev) => ({
          ...prev,
          queue: prev.queue.map((q) =>
            q.id === queueId
              ? {
                  ...q,
                  timeSlot,
                  appointmentDate: appointmentDate ?? q.appointmentDate,
                  status: q.status === 'On Hold' ? 'Waiting' : q.status,
                  updatedAt: new Date().toISOString(),
                }
              : q
          ),
        }),
        {
          message: `Token #${target.tokenNumber} rescheduled to ${timeSlot}`,
          module: 'Patient Portal',
        }
      );
    },
    [commitState, state.queue]
  );

  const addDoctor = useCallback(
    (input: AddDoctorInput): Doctor => {
      const newDoc: Doctor = {
        id: `doc-${Date.now().toString(36)}`,
        name: input.name.trim(),
        department: input.department,
        qualification: input.qualification.trim(),
        experienceYears: input.experienceYears,
        consultationFee: input.consultationFee,
        rating: 4.8,
        roomNumber: input.roomNumber.trim(),
        availableSlots:
          input.availableSlots.length > 0
            ? input.availableSlots
            : ['09:30 AM', '10:30 AM', '11:30 AM', '04:00 PM'],
        disabledSlots: [],
        status: 'Available',
      };

      commitState(
        (prev) => ({
          ...prev,
          doctors: [...prev.doctors, newDoc],
        }),
        {
          message: `${newDoc.name} (${newDoc.department}) added to OPD roster`,
          module: 'Admin Console',
        }
      );

      return newDoc;
    },
    [commitState]
  );

  const updateDoctor = useCallback(
    (doctorId: string, patch: Partial<Doctor>) => {
      const target = state.doctors.find((d) => d.id === doctorId);
      commitState(
        (prev) => ({
          ...prev,
          doctors: prev.doctors.map((d) =>
            d.id === doctorId ? { ...d, ...patch } : d
          ),
        }),
        target
          ? {
              message: `Updated ${target.name} (${patch.status ?? 'OPD Schedule'})`,
              module: 'Admin Console',
            }
          : undefined
      );
    },
    [commitState, state.doctors]
  );

  const toggleDoctorSlot = useCallback(
    (doctorId: string, slot: string) => {
      const target = state.doctors.find((d) => d.id === doctorId);
      commitState(
        (prev) => ({
          ...prev,
          doctors: prev.doctors.map((d) => {
            if (d.id !== doctorId) return d;
            const disabled = new Set(d.disabledSlots ?? []);
            if (disabled.has(slot)) {
              disabled.delete(slot);
            } else {
              disabled.add(slot);
            }
            return { ...d, disabledSlots: Array.from(disabled) };
          }),
        }),
        target
          ? {
              message: `Toggled ${slot} slot for ${target.name}`,
              module: 'Admin Console',
            }
          : undefined
      );
    },
    [commitState, state.doctors]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    commitState(() => fresh, {
      message: 'Demo data restored to clean initial Indian clinical records',
      module: 'MediSync HMS',
    });
  }, [commitState]);

  const sortedQueue = useMemo(
    () => sortQueueEntries(state.queue),
    [state.queue]
  );

  const currentlyServing = useMemo(
    () =>
      sortedQueue.find((q) => q.status === 'In Consultation') ??
      sortedQueue.find((q) => q.status === 'Waiting'),
    [sortedQueue]
  );

  const value: HmsContextValue = {
    state,
    session,
    login,
    logout,
    syncMode: isSupabaseConfigured ? 'supabase' : 'local',
    lastSyncAt,
    toasts,
    dismissToast,
    sortedQueue,
    currentlyServing,
    bookAppointment,
    updateQueuePriority,
    updateQueueVitals,
    startConsultation,
    callNextPatient,
    holdQueueToken,
    cancelQueueToken,
    rescheduleQueueToken,
    completeConsultation,
    dispatchPrescription,
    addManualLabOrder,
    updateLabStatus,
    publishLabReport,
    placePharmacyOrder,
    addDoctor,
    updateDoctor,
    toggleDoctorSlot,
    resetDemoData,
  };

  return <HmsContext.Provider value={value}>{children}</HmsContext.Provider>;
};

export function useHms(): HmsContextValue {
  const ctx = useContext(HmsContext);
  if (!ctx) {
    throw new Error('useHms must be used within HmsProvider');
  }
  return ctx;
}
