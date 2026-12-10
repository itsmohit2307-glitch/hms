export type UserRole = 'patient' | 'doctor' | 'admin';

export type RoleView =
  | 'patient'
  | 'counter'
  | 'doctor'
  | 'lab'
  | 'pharmacy'
  | 'admin';

export interface AuthSession {
  role: UserRole;
  userId: string;
  name: string;
  department?: Department | 'Administration';
  identifier: string;
  loggedInAt: string;
}

export type Department =
  | 'Cardiology'
  | 'General Medicine'
  | 'Orthopedics'
  | 'Pediatrics';

export type PriorityLevel = 'Normal' | 'Senior Citizen' | 'Emergency';

export type QueueStatus =
  | 'Waiting'
  | 'In Consultation'
  | 'On Hold'
  | 'Completed'
  | 'Cancelled';

export type BookingSource = 'Online' | 'Walk-In';

export type ConsultationMode = 'In-Person OPD' | 'Online Video Meet';

export type LabStatus = 'Sample Pending' | 'Processing' | 'Report Ready';

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  bloodGroup: string;
  abhaId: string;
  isSeniorCitizen: boolean;
  city: string;
  allergies: string[];
}

export interface Doctor {
  id: string;
  name: string;
  department: Department;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  rating: number;
  roomNumber: string;
  availableSlots: string[];
  disabledSlots?: string[];
  status: 'Available' | 'In OPD' | 'On Break' | 'On Leave';
}

export interface Vitals {
  bp: string;
  pulse: string;
  temp: string;
  spo2: string;
}

export interface QueueEntry {
  id: string;
  tokenNumber: number;
  patientId: string;
  doctorId: string;
  department: Department;
  bookingSource: BookingSource;
  consultationMode: ConsultationMode;
  priority: PriorityLevel;
  status: QueueStatus;
  appointmentDate: string;
  timeSlot: string;
  symptoms: string;
  videoMeetLink?: string;
  vitals: Vitals;
  createdAt: string;
  updatedAt: string;
}

export interface PrescribedMedicine {
  medicineId: string;
  brandName: string;
  genericSalt: string;
  dosage: string;
  timing: 'After Food' | 'Before Food' | 'Empty Stomach' | 'At Bedtime';
  duration: string;
  brandPrice: number;
  genericPrice: number;
  allergyClasses?: string[];
}

export interface Prescription {
  id: string;
  rxCode: string;
  patientId: string;
  doctorId: string;
  queueId?: string;
  diagnosis: string;
  clinicalNotes: string;
  medicines: PrescribedMedicine[];
  orderedTests: string[];
  followUpDays: number;
  createdAt: string;
}

export interface LabParameter {
  name: string;
  value: string;
  unit: string;
  normalRange: string;
  flag: 'Normal' | 'High' | 'Low' | 'Pending';
}

export interface LabOrder {
  id: string;
  orderCode: string;
  patientId: string;
  doctorId?: string;
  prescriptionId?: string;
  testName: string;
  category: string;
  priority: PriorityLevel;
  status: LabStatus;
  source: 'Doctor Order' | 'Walk-In Lab';
  parameters: LabParameter[];
  technicianName?: string;
  remarks?: string;
  orderedAt: string;
  reportedAt?: string;
}

export interface PharmacyStore {
  id: string;
  name: string;
  type: 'Govt. Jan Aushadhi' | '24x7 Chain' | 'Retail Pharmacy';
  distanceKm: number;
  isOpen: boolean;
  timings: string;
  phone: string;
  address: string;
  rating: number;
  deliveryEtaMins: number;
  coordinates: { x: number; y: number };
}

export interface MedicineCatalogItem {
  id: string;
  brandName: string;
  genericSalt: string;
  strength: string;
  category: string;
  brandPrice: number;
  genericPrice: number;
  allergyClasses?: string[];
}

export interface StoreStockItem {
  pharmacyId: string;
  medicineId: string;
  stockStatus: StockStatus;
  quantity: number;
}

export interface PharmacyOrder {
  id: string;
  orderCode: string;
  prescriptionId: string;
  pharmacyId: string;
  patientId: string;
  fulfillmentMode: 'Store Pickup' | 'Home Delivery';
  useGeneric: boolean;
  totalAmount: number;
  savingsAmount: number;
  deliveryAddress?: string;
  pickupPin?: string;
  status: 'Confirmed' | 'Ready for Pickup' | 'Out for Delivery';
  createdAt: string;
}

export interface HmsState {
  version: number;
  lastUpdated: string;
  nextTokenNumber: number;
  patients: Patient[];
  doctors: Doctor[];
  queue: QueueEntry[];
  prescriptions: Prescription[];
  labOrders: LabOrder[];
  pharmacies: PharmacyStore[];
  medicineCatalog: MedicineCatalogItem[];
  storeInventory: StoreStockItem[];
  pharmacyOrders: PharmacyOrder[];
}
