import type {
  Department,
  Doctor,
  HmsState,
  LabOrder,
  LabParameter,
  MedicineCatalogItem,
  Patient,
  PharmacyStore,
  Prescription,
  PriorityLevel,
  QueueEntry,
  StoreStockItem,
} from '../types/hms';

export const DEPARTMENTS: Department[] = [
  'Cardiology',
  'General Medicine',
  'Orthopedics',
  'Pediatrics',
];

export const LAB_TEST_TEMPLATES: Record<
  string,
  { category: string; parameters: Omit<LabParameter, 'value' | 'flag'>[] }
> = {
  'CBC (Complete Blood Count)': {
    category: 'Hematology',
    parameters: [
      { name: 'Hemoglobin (Hb)', unit: 'g/dL', normalRange: '12.5 - 17.0' },
      { name: 'Total WBC Count', unit: '/µL', normalRange: '4000 - 11000' },
      { name: 'Platelet Count', unit: 'Lakh/µL', normalRange: '1.5 - 4.5' },
      { name: 'RBC Count', unit: 'million/µL', normalRange: '4.2 - 5.9' },
    ],
  },
  'Lipid Profile': {
    category: 'Biochemistry',
    parameters: [
      { name: 'Total Cholesterol', unit: 'mg/dL', normalRange: '125 - 200' },
      { name: 'LDL Cholesterol', unit: 'mg/dL', normalRange: '0 - 100' },
      { name: 'HDL Cholesterol', unit: 'mg/dL', normalRange: '40 - 65' },
      { name: 'Triglycerides', unit: 'mg/dL', normalRange: '50 - 150' },
    ],
  },
  'HbA1c (Glycated Hemoglobin)': {
    category: 'Diabetes Panel',
    parameters: [
      { name: 'HbA1c', unit: '%', normalRange: '4.0 - 5.6' },
      { name: 'Est. Average Glucose', unit: 'mg/dL', normalRange: '70 - 126' },
    ],
  },
  'Blood Sugar Fasting': {
    category: 'Biochemistry',
    parameters: [
      { name: 'Fasting Plasma Glucose', unit: 'mg/dL', normalRange: '70 - 100' },
    ],
  },
  'LFT (Liver Function Test)': {
    category: 'Biochemistry',
    parameters: [
      { name: 'Total Bilirubin', unit: 'mg/dL', normalRange: '0.2 - 1.2' },
      { name: 'SGOT (AST)', unit: 'U/L', normalRange: '10 - 40' },
      { name: 'SGPT (ALT)', unit: 'U/L', normalRange: '10 - 45' },
    ],
  },
  'KFT (Kidney Function Test)': {
    category: 'Biochemistry',
    parameters: [
      { name: 'Serum Creatinine', unit: 'mg/dL', normalRange: '0.7 - 1.3' },
      { name: 'Blood Urea', unit: 'mg/dL', normalRange: '15 - 40' },
      { name: 'Uric Acid', unit: 'mg/dL', normalRange: '3.5 - 7.2' },
    ],
  },
  'ECG (12-Lead)': {
    category: 'Cardiology Diagnostics',
    parameters: [
      { name: 'Heart Rate', unit: 'bpm', normalRange: '60 - 100' },
      { name: 'PR Interval', unit: 'ms', normalRange: '120 - 200' },
      { name: 'QTc Interval', unit: 'ms', normalRange: '350 - 450' },
    ],
  },
  'X-Ray Knee AP/Lat': {
    category: 'Radiology',
    parameters: [
      { name: 'Joint Space Assessment', unit: 'Grade', normalRange: 'Normal' },
      { name: 'Bone Density Impression', unit: 'Finding', normalRange: 'Intact' },
    ],
  },
  'Chest X-Ray PA': {
    category: 'Radiology',
    parameters: [
      { name: 'Lung Fields', unit: 'Finding', normalRange: 'Clear' },
      { name: 'Cardiothoracic Ratio', unit: 'Ratio', normalRange: '0.42 - 0.50' },
    ],
  },
  'TSH (Thyroid Profile)': {
    category: 'Endocrinology',
    parameters: [
      { name: 'Serum TSH', unit: 'µIU/mL', normalRange: '0.4 - 4.2' },
    ],
  },
};

export const AVAILABLE_LAB_TESTS = Object.keys(LAB_TEST_TEMPLATES);

export function suggestDepartmentFromSymptoms(
  symptoms: string,
  isSeniorCitizen = false
): {
  department: Department;
  priority: PriorityLevel;
  reason: string;
} {
  const s = symptoms.toLowerCase();

  const emergencyKeywords = [
    'chest pain',
    'severe pain',
    'breathless',
    'shortness of breath',
    'unconscious',
    'bleeding',
    'fracture',
    'high fever 104',
    'palpitation',
    'stroke',
    'dizzy',
    'emergency',
  ];

  const isEmergency = emergencyKeywords.some((k) => s.includes(k));
  const priority: PriorityLevel = isEmergency
    ? 'Emergency'
    : isSeniorCitizen
      ? 'Senior Citizen'
      : 'Normal';

  if (
    s.includes('chest') ||
    s.includes('heart') ||
    s.includes('bp') ||
    s.includes('blood pressure') ||
    s.includes('palpitation') ||
    s.includes('breath')
  ) {
    return {
      department: 'Cardiology',
      priority,
      reason: isEmergency
        ? 'Cardiac warning symptoms detected — Cardiology + Emergency triage recommended.'
        : 'Cardiovascular symptoms detected — Cardiology OPD suggested.',
    };
  }

  if (
    s.includes('knee') ||
    s.includes('joint') ||
    s.includes('back pain') ||
    s.includes('bone') ||
    s.includes('fracture') ||
    s.includes('sprain') ||
    s.includes('shoulder')
  ) {
    return {
      department: 'Orthopedics',
      priority,
      reason: 'Musculoskeletal / joint symptoms detected — Orthopedics OPD suggested.',
    };
  }

  if (
    s.includes('child') ||
    s.includes('baby') ||
    s.includes('infant') ||
    s.includes('kid') ||
    s.includes('vaccination') ||
    s.includes('pediatric')
  ) {
    return {
      department: 'Pediatrics',
      priority,
      reason: 'Pediatric care indicators detected — Pediatrics OPD suggested.',
    };
  }

  return {
    department: 'General Medicine',
    priority,
    reason: isEmergency
      ? 'Acute distress symptom flagged — General Medicine + Emergency priority.'
      : isSeniorCitizen
        ? 'General consultation — Senior Citizen priority automatically applied.'
        : 'General symptoms matched — General Medicine OPD suggested.',
  };
}

export function evaluateLabFlag(
  value: string,
  normalRange: string
): LabParameter['flag'] {
  const trimmed = value.trim();
  if (!trimmed) return 'Pending';

  const numericVal = Number(trimmed);
  if (Number.isNaN(numericVal)) {
    const lower = trimmed.toLowerCase();
    const expected = normalRange.toLowerCase();
    if (
      lower.includes('normal') ||
      lower.includes('clear') ||
      lower.includes('intact') ||
      lower === expected
    ) {
      return 'Normal';
    }
    return 'High';
  }

  const rangeMatch = normalRange.match(/([\d.]+)\s*-\s*([\d.]+)/);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    if (numericVal < min) return 'Low';
    if (numericVal > max) return 'High';
    return 'Normal';
  }

  return 'Normal';
}

const SEED_PATIENTS: Patient[] = [
  {
    id: 'pat-1',
    name: 'Aarav Sharma',
    age: 32,
    gender: 'Male',
    phone: '+91 98765 43210',
    bloodGroup: 'O+',
    abhaId: '91-4520-8812-3014',
    isSeniorCitizen: false,
    city: 'Indiranagar, Bengaluru',
    allergies: ['Sulfa Drugs'],
  },
  {
    id: 'pat-2',
    name: 'Priya Verma',
    age: 28,
    gender: 'Female',
    phone: '+91 98112 34567',
    bloodGroup: 'A+',
    abhaId: '91-3319-6620-4108',
    isSeniorCitizen: false,
    city: 'Koramangala, Bengaluru',
    allergies: [],
  },
  {
    id: 'pat-3',
    name: 'Rajeshwari Devi',
    age: 69,
    gender: 'Female',
    phone: '+91 94150 22334',
    bloodGroup: 'B+',
    abhaId: '91-7841-2093-5521',
    isSeniorCitizen: true,
    city: 'Jayanagar, Bengaluru',
    allergies: ['Penicillin'],
  },
  {
    id: 'pat-4',
    name: 'Mohd. Faizan',
    age: 41,
    gender: 'Male',
    phone: '+91 99351 77889',
    bloodGroup: 'AB+',
    abhaId: '91-6120-9943-1872',
    isSeniorCitizen: false,
    city: 'Frazer Town, Bengaluru',
    allergies: [],
  },
  {
    id: 'pat-5',
    name: 'Ananya Singh',
    age: 24,
    gender: 'Female',
    phone: '+91 88530 11223',
    bloodGroup: 'O-',
    abhaId: '91-5520-7714-9032',
    isSeniorCitizen: false,
    city: 'HSR Layout, Bengaluru',
    allergies: ['Dust / Pollen'],
  },
  {
    id: 'pat-6',
    name: 'Vikramaditya Rao',
    age: 54,
    gender: 'Male',
    phone: '+91 98201 66554',
    bloodGroup: 'A-',
    abhaId: '91-2901-4432-7765',
    isSeniorCitizen: false,
    city: 'Malleshwaram, Bengaluru',
    allergies: [],
  },
  {
    id: 'pat-7',
    name: 'Suresh Nair',
    age: 66,
    gender: 'Male',
    phone: '+91 94471 88990',
    bloodGroup: 'B-',
    abhaId: '91-8190-5512-6634',
    isSeniorCitizen: true,
    city: 'Whitefield, Bengaluru',
    allergies: ['NSAIDs'],
  },
  {
    id: 'pat-8',
    name: 'Kavita Deshpande',
    age: 35,
    gender: 'Female',
    phone: '+91 97654 33211',
    bloodGroup: 'O+',
    abhaId: '91-6632-1190-4412',
    isSeniorCitizen: false,
    city: 'JP Nagar, Bengaluru',
    allergies: [],
  },
];

const SEED_DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Arvind Kulkarni',
    department: 'Cardiology',
    qualification: 'MD, DM (Cardiology) — AIIMS',
    experienceYears: 16,
    consultationFee: 800,
    rating: 4.9,
    roomNumber: 'OPD-101',
    availableSlots: [
      '09:30 AM',
      '10:00 AM',
      '10:45 AM',
      '11:30 AM',
      '04:00 PM',
      '05:00 PM',
    ],
    status: 'In OPD',
  },
  {
    id: 'doc-2',
    name: 'Dr. Neha Saxena',
    department: 'General Medicine',
    qualification: 'MBBS, MD (Internal Medicine)',
    experienceYears: 11,
    consultationFee: 500,
    rating: 4.8,
    roomNumber: 'OPD-104',
    availableSlots: [
      '09:00 AM',
      '09:45 AM',
      '10:30 AM',
      '11:15 AM',
      '03:30 PM',
      '04:30 PM',
    ],
    status: 'Available',
  },
  {
    id: 'doc-3',
    name: 'Dr. Rohan Deshmukh',
    department: 'Orthopedics',
    qualification: 'MBBS, MS (Orthopedics)',
    experienceYears: 14,
    consultationFee: 700,
    rating: 4.7,
    roomNumber: 'OPD-202',
    availableSlots: [
      '10:00 AM',
      '10:45 AM',
      '11:30 AM',
      '02:30 PM',
      '04:00 PM',
    ],
    status: 'Available',
  },
  {
    id: 'doc-4',
    name: 'Dr. Meera Nair',
    department: 'Pediatrics',
    qualification: 'MBBS, MD (Pediatrics)',
    experienceYears: 9,
    consultationFee: 600,
    rating: 4.9,
    roomNumber: 'OPD-108',
    availableSlots: [
      '09:15 AM',
      '10:00 AM',
      '11:00 AM',
      '03:00 PM',
      '04:30 PM',
    ],
    status: 'Available',
  },
];

const SEED_MEDICINE_CATALOG: MedicineCatalogItem[] = [
  {
    id: 'med-1',
    brandName: 'Augmentin 625 Duo',
    genericSalt: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
    strength: '625 mg',
    category: 'Antibiotic',
    brandPrice: 220,
    genericPrice: 48,
    allergyClasses: ['Penicillin'],
  },
  {
    id: 'med-2',
    brandName: 'Dolo 650',
    genericSalt: 'Paracetamol IP 650mg',
    strength: '650 mg',
    category: 'Antipyretic / Analgesic',
    brandPrice: 34,
    genericPrice: 12,
  },
  {
    id: 'med-3',
    brandName: 'Pan-D Capsule',
    genericSalt: 'Pantoprazole 40mg + Domperidone 30mg SR',
    strength: '40/30 mg',
    category: 'Gastro / PPI',
    brandPrice: 199,
    genericPrice: 36,
  },
  {
    id: 'med-4',
    brandName: 'Telma 40',
    genericSalt: 'Telmisartan IP 40mg',
    strength: '40 mg',
    category: 'Antihypertensive',
    brandPrice: 185,
    genericPrice: 28,
  },
  {
    id: 'med-5',
    brandName: 'Atorva 20',
    genericSalt: 'Atorvastatin IP 20mg',
    strength: '20 mg',
    category: 'Lipid Lowering',
    brandPrice: 210,
    genericPrice: 34,
  },
  {
    id: 'med-6',
    brandName: 'Azithral 500',
    genericSalt: 'Azithromycin IP 500mg',
    strength: '500 mg',
    category: 'Antibiotic',
    brandPrice: 132,
    genericPrice: 38,
  },
  {
    id: 'med-7',
    brandName: 'Glycomet-GP 1',
    genericSalt: 'Glimepiride 1mg + Metformin 500mg SR',
    strength: '1/500 mg',
    category: 'Antidiabetic',
    brandPrice: 168,
    genericPrice: 32,
  },
  {
    id: 'med-8',
    brandName: 'Shelcal 500',
    genericSalt: 'Calcium 500mg + Vitamin D3 250 IU',
    strength: '500 mg',
    category: 'Supplement',
    brandPrice: 144,
    genericPrice: 26,
  },
  {
    id: 'med-9',
    brandName: 'Montair LC',
    genericSalt: 'Montelukast 10mg + Levocetirizine 5mg',
    strength: '10/5 mg',
    category: 'Antiallergic',
    brandPrice: 235,
    genericPrice: 39,
    allergyClasses: [],
  },
  {
    id: 'med-10',
    brandName: 'Septran DS',
    genericSalt: 'Sulfamethoxazole 800mg + Trimethoprim 160mg',
    strength: '960 mg',
    category: 'Antibiotic (Sulfa)',
    brandPrice: 65,
    genericPrice: 18,
    allergyClasses: ['Sulfa Drugs'],
  },
  {
    id: 'med-11',
    brandName: 'Combiflam Tablet',
    genericSalt: 'Ibuprofen 400mg + Paracetamol 325mg',
    strength: '725 mg',
    category: 'Analgesic / NSAID',
    brandPrice: 45,
    genericPrice: 14,
    allergyClasses: ['NSAIDs'],
  },
];

export const DEMO_CREDENTIALS = {
  patient: {
    identifier: '91-4520-8812-3014',
    secret: '123456',
    userId: 'pat-1',
    name: 'Aarav Sharma',
    subtitle: 'ABHA ID / Phone (+91 98765 43210)',
  },
  doctor: {
    identifier: 'DOC-CARD-101',
    secret: 'medisync@doc',
    userId: 'doc-1',
    name: 'Dr. Arvind Kulkarni',
    department: 'Cardiology' as Department,
    subtitle: 'Staff ID • Cardiology OPD-101',
  },
  admin: {
    identifier: 'ADM-MED-001',
    secret: 'medisync@admin',
    userId: 'adm-1',
    name: 'Dr. Vikram Sethi (Medical Supt.)',
    department: 'Administration' as const,
    subtitle: 'Hospital Admin Console',
  },
};

const SEED_PHARMACIES: PharmacyStore[] = [
  {
    id: 'pharm-1',
    name: 'Jan Aushadhi Kendra',
    type: 'Govt. Jan Aushadhi',
    distanceKm: 0.6,
    isOpen: true,
    timings: '08:00 AM – 10:00 PM',
    phone: '+91 80 4123 8801',
    address: 'Shop 4, MediSync Hospital Gate No. 2, Bengaluru',
    rating: 4.8,
    deliveryEtaMins: 20,
    coordinates: { x: 28, y: 36 },
  },
  {
    id: 'pharm-2',
    name: 'Apollo Pharmacy',
    type: '24x7 Chain',
    distanceKm: 1.1,
    isOpen: true,
    timings: 'Open 24 Hours',
    phone: '+91 80 4890 1122',
    address: '100 Feet Road, Indiranagar Junction, Bengaluru',
    rating: 4.7,
    deliveryEtaMins: 25,
    coordinates: { x: 66, y: 26 },
  },
  {
    id: 'pharm-3',
    name: 'MedPlus Health',
    type: 'Retail Pharmacy',
    distanceKm: 1.8,
    isOpen: true,
    timings: '07:30 AM – 11:00 PM',
    phone: '+91 80 4211 9045',
    address: 'CMH Road, Near Metro Pillar 64, Bengaluru',
    rating: 4.6,
    deliveryEtaMins: 35,
    coordinates: { x: 76, y: 70 },
  },
  {
    id: 'pharm-4',
    name: 'Wellness Forever',
    type: '24x7 Chain',
    distanceKm: 2.4,
    isOpen: true,
    timings: 'Open 24 Hours',
    phone: '+91 80 4555 7710',
    address: '80 Feet Road, Koramangala 4th Block, Bengaluru',
    rating: 4.5,
    deliveryEtaMins: 42,
    coordinates: { x: 22, y: 76 },
  },
];

const SEED_STORE_INVENTORY: StoreStockItem[] = [
  // Jan Aushadhi Kendra
  { pharmacyId: 'pharm-1', medicineId: 'med-1', stockStatus: 'In Stock', quantity: 64 },
  { pharmacyId: 'pharm-1', medicineId: 'med-2', stockStatus: 'In Stock', quantity: 140 },
  { pharmacyId: 'pharm-1', medicineId: 'med-3', stockStatus: 'In Stock', quantity: 82 },
  { pharmacyId: 'pharm-1', medicineId: 'med-4', stockStatus: 'In Stock', quantity: 55 },
  { pharmacyId: 'pharm-1', medicineId: 'med-5', stockStatus: 'In Stock', quantity: 48 },
  { pharmacyId: 'pharm-1', medicineId: 'med-6', stockStatus: 'Low Stock', quantity: 7 },
  { pharmacyId: 'pharm-1', medicineId: 'med-7', stockStatus: 'In Stock', quantity: 72 },
  { pharmacyId: 'pharm-1', medicineId: 'med-8', stockStatus: 'In Stock', quantity: 90 },
  { pharmacyId: 'pharm-1', medicineId: 'med-9', stockStatus: 'In Stock', quantity: 44 },

  // Apollo Pharmacy
  { pharmacyId: 'pharm-2', medicineId: 'med-1', stockStatus: 'In Stock', quantity: 45 },
  { pharmacyId: 'pharm-2', medicineId: 'med-2', stockStatus: 'In Stock', quantity: 110 },
  { pharmacyId: 'pharm-2', medicineId: 'med-3', stockStatus: 'In Stock', quantity: 52 },
  { pharmacyId: 'pharm-2', medicineId: 'med-4', stockStatus: 'Low Stock', quantity: 6 },
  { pharmacyId: 'pharm-2', medicineId: 'med-5', stockStatus: 'In Stock', quantity: 38 },
  { pharmacyId: 'pharm-2', medicineId: 'med-6', stockStatus: 'In Stock', quantity: 40 },
  { pharmacyId: 'pharm-2', medicineId: 'med-7', stockStatus: 'In Stock', quantity: 31 },
  { pharmacyId: 'pharm-2', medicineId: 'med-8', stockStatus: 'In Stock', quantity: 60 },
  { pharmacyId: 'pharm-2', medicineId: 'med-9', stockStatus: 'Low Stock', quantity: 5 },

  // MedPlus Health
  { pharmacyId: 'pharm-3', medicineId: 'med-1', stockStatus: 'Low Stock', quantity: 4 },
  { pharmacyId: 'pharm-3', medicineId: 'med-2', stockStatus: 'In Stock', quantity: 85 },
  { pharmacyId: 'pharm-3', medicineId: 'med-3', stockStatus: 'In Stock', quantity: 29 },
  { pharmacyId: 'pharm-3', medicineId: 'med-4', stockStatus: 'Out of Stock', quantity: 0 },
  { pharmacyId: 'pharm-3', medicineId: 'med-5', stockStatus: 'In Stock', quantity: 24 },
  { pharmacyId: 'pharm-3', medicineId: 'med-6', stockStatus: 'In Stock', quantity: 33 },
  { pharmacyId: 'pharm-3', medicineId: 'med-7', stockStatus: 'Low Stock', quantity: 6 },
  { pharmacyId: 'pharm-3', medicineId: 'med-8', stockStatus: 'In Stock', quantity: 50 },
  { pharmacyId: 'pharm-3', medicineId: 'med-9', stockStatus: 'In Stock', quantity: 21 },

  // Wellness Forever
  { pharmacyId: 'pharm-4', medicineId: 'med-1', stockStatus: 'In Stock', quantity: 32 },
  { pharmacyId: 'pharm-4', medicineId: 'med-2', stockStatus: 'In Stock', quantity: 95 },
  { pharmacyId: 'pharm-4', medicineId: 'med-3', stockStatus: 'Out of Stock', quantity: 0 },
  { pharmacyId: 'pharm-4', medicineId: 'med-4', stockStatus: 'In Stock', quantity: 41 },
  { pharmacyId: 'pharm-4', medicineId: 'med-5', stockStatus: 'Low Stock', quantity: 5 },
  { pharmacyId: 'pharm-4', medicineId: 'med-6', stockStatus: 'Out of Stock', quantity: 0 },
  { pharmacyId: 'pharm-4', medicineId: 'med-7', stockStatus: 'In Stock', quantity: 28 },
  { pharmacyId: 'pharm-4', medicineId: 'med-8', stockStatus: 'In Stock', quantity: 40 },
  { pharmacyId: 'pharm-4', medicineId: 'med-9', stockStatus: 'In Stock', quantity: 18 },
];

export function createSeedState(): HmsState {
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date();
  const minsAgo = (m: number) =>
    new Date(now.getTime() - m * 60_000).toISOString();

  const queue: QueueEntry[] = [
    {
      id: 'q-101',
      tokenNumber: 101,
      patientId: 'pat-3', // Rajeshwari Devi (Senior Citizen)
      doctorId: 'doc-1', // Dr. Arvind Kulkarni
      department: 'Cardiology',
      bookingSource: 'Walk-In',
      consultationMode: 'In-Person OPD',
      priority: 'Senior Citizen',
      status: 'In Consultation',
      appointmentDate: today,
      timeSlot: '10:00 AM',
      symptoms: 'Mild hypertension follow-up, occasional dizziness since yesterday',
      vitals: { bp: '148/92', pulse: '84', temp: '98.4°F', spo2: '97%' },
      createdAt: minsAgo(38),
      updatedAt: minsAgo(8),
    },
    {
      id: 'q-102',
      tokenNumber: 102,
      patientId: 'pat-1', // Aarav Sharma
      doctorId: 'doc-2', // Dr. Neha Saxena
      department: 'General Medicine',
      bookingSource: 'Online',
      consultationMode: 'In-Person OPD',
      priority: 'Normal',
      status: 'Waiting',
      appointmentDate: today,
      timeSlot: '10:30 AM',
      symptoms: 'Seasonal fever (101°F), sore throat and body ache for 2 days',
      vitals: { bp: '118/78', pulse: '88', temp: '100.8°F', spo2: '98%' },
      createdAt: minsAgo(24),
      updatedAt: minsAgo(24),
    },
    {
      id: 'q-103',
      tokenNumber: 103,
      patientId: 'pat-4', // Mohd. Faizan
      doctorId: 'doc-3', // Dr. Rohan Deshmukh
      department: 'Orthopedics',
      bookingSource: 'Online',
      consultationMode: 'Online Video Meet',
      priority: 'Normal',
      status: 'Waiting',
      appointmentDate: today,
      timeSlot: '10:45 AM',
      symptoms: 'Right knee stiffness and pain while climbing stairs',
      videoMeetLink: 'https://meet.medisync.in/opd-103-faizan',
      vitals: { bp: '124/80', pulse: '76', temp: '98.6°F', spo2: '99%' },
      createdAt: minsAgo(15),
      updatedAt: minsAgo(15),
    },
    // Historical completed tokens for the 2 completed prescriptions
    {
      id: 'q-099',
      tokenNumber: 99,
      patientId: 'pat-5', // Ananya Singh
      doctorId: 'doc-2',
      department: 'General Medicine',
      bookingSource: 'Online',
      consultationMode: 'In-Person OPD',
      priority: 'Normal',
      status: 'Completed',
      appointmentDate: today,
      timeSlot: '09:00 AM',
      symptoms: 'Acute sinusitis, fever and nasal congestion',
      vitals: { bp: '112/74', pulse: '80', temp: '100.2°F', spo2: '99%' },
      createdAt: minsAgo(120),
      updatedAt: minsAgo(90),
    },
    {
      id: 'q-100',
      tokenNumber: 100,
      patientId: 'pat-6', // Vikramaditya Rao
      doctorId: 'doc-1',
      department: 'Cardiology',
      bookingSource: 'Walk-In',
      consultationMode: 'In-Person OPD',
      priority: 'Normal',
      status: 'Completed',
      appointmentDate: today,
      timeSlot: '09:30 AM',
      symptoms: 'Routine cardiac & lipid profile review, elevated BP',
      vitals: { bp: '142/88', pulse: '78', temp: '98.5°F', spo2: '98%' },
      createdAt: minsAgo(95),
      updatedAt: minsAgo(62),
    },
  ];

  const prescriptions: Prescription[] = [
    {
      id: 'rx-1',
      rxCode: 'RX-2026-101',
      patientId: 'pat-5', // Ananya Singh
      doctorId: 'doc-2', // Dr. Neha Saxena
      queueId: 'q-099',
      diagnosis: 'Acute Bacterial Sinusitis & Upper Respiratory Tract Infection',
      clinicalNotes:
        'Steam inhalation twice daily. Stay hydrated and avoid cold beverages.',
      medicines: [
        {
          medicineId: 'med-1',
          brandName: 'Augmentin 625 Duo',
          genericSalt: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
          dosage: '1-0-1',
          timing: 'After Food',
          duration: '5 Days',
          brandPrice: 220,
          genericPrice: 48,
        },
        {
          medicineId: 'med-2',
          brandName: 'Dolo 650',
          genericSalt: 'Paracetamol IP 650mg',
          dosage: '1-0-1 (SOS Fever)',
          timing: 'After Food',
          duration: '3 Days',
          brandPrice: 34,
          genericPrice: 12,
        },
        {
          medicineId: 'med-3',
          brandName: 'Pan-D Capsule',
          genericSalt: 'Pantoprazole 40mg + Domperidone 30mg SR',
          dosage: '1-0-0',
          timing: 'Before Food',
          duration: '5 Days',
          brandPrice: 199,
          genericPrice: 36,
        },
        {
          medicineId: 'med-9',
          brandName: 'Montair LC',
          genericSalt: 'Montelukast 10mg + Levocetirizine 5mg',
          dosage: '0-0-1',
          timing: 'At Bedtime',
          duration: '7 Days',
          brandPrice: 235,
          genericPrice: 39,
        },
      ],
      orderedTests: ['CBC (Complete Blood Count)'],
      followUpDays: 5,
      createdAt: minsAgo(90),
    },
    {
      id: 'rx-2',
      rxCode: 'RX-2026-102',
      patientId: 'pat-6', // Vikramaditya Rao
      doctorId: 'doc-1', // Dr. Arvind Kulkarni
      queueId: 'q-100',
      diagnosis: 'Essential Hypertension (Stage 1) with Dyslipidemia',
      clinicalNotes:
        'Low-sodium DASH diet, brisk walk 30 mins daily. Monitor home BP every morning.',
      medicines: [
        {
          medicineId: 'med-4',
          brandName: 'Telma 40',
          genericSalt: 'Telmisartan IP 40mg',
          dosage: '1-0-0',
          timing: 'After Food',
          duration: '30 Days',
          brandPrice: 185,
          genericPrice: 28,
        },
        {
          medicineId: 'med-5',
          brandName: 'Atorva 20',
          genericSalt: 'Atorvastatin IP 20mg',
          dosage: '0-0-1',
          timing: 'At Bedtime',
          duration: '30 Days',
          brandPrice: 210,
          genericPrice: 34,
        },
        {
          medicineId: 'med-7',
          brandName: 'Glycomet-GP 1',
          genericSalt: 'Glimepiride 1mg + Metformin 500mg SR',
          dosage: '1-0-0',
          timing: 'Before Food',
          duration: '30 Days',
          brandPrice: 168,
          genericPrice: 32,
        },
      ],
      orderedTests: ['Lipid Profile', 'HbA1c (Glycated Hemoglobin)'],
      followUpDays: 14,
      createdAt: minsAgo(62),
    },
  ];

  const labOrders: LabOrder[] = [
    // 2 Pending Lab Tests (1 Sample Pending, 1 Processing)
    {
      id: 'lab-1',
      orderCode: 'LAB-8801',
      patientId: 'pat-6', // Vikramaditya Rao
      doctorId: 'doc-1',
      prescriptionId: 'rx-2',
      testName: 'Lipid Profile',
      category: 'Biochemistry',
      priority: 'Normal',
      status: 'Sample Pending',
      source: 'Doctor Order',
      parameters: LAB_TEST_TEMPLATES['Lipid Profile'].parameters.map((p) => ({
        ...p,
        value: '',
        flag: 'Pending',
      })),
      orderedAt: minsAgo(60),
    },
    {
      id: 'lab-2',
      orderCode: 'LAB-8802',
      patientId: 'pat-6', // Vikramaditya Rao
      doctorId: 'doc-1',
      prescriptionId: 'rx-2',
      testName: 'HbA1c (Glycated Hemoglobin)',
      category: 'Diabetes Panel',
      priority: 'Normal',
      status: 'Processing',
      source: 'Doctor Order',
      parameters: LAB_TEST_TEMPLATES['HbA1c (Glycated Hemoglobin)'].parameters.map(
        (p) => ({
          ...p,
          value: '',
          flag: 'Pending',
        })
      ),
      technicianName: 'Ramesh Iyer (Sr. Lab Tech)',
      orderedAt: minsAgo(58),
    },
    // 1 Completed Report Ready for Ananya Singh so Digital Health Vault download works immediately
    {
      id: 'lab-3',
      orderCode: 'LAB-8799',
      patientId: 'pat-5', // Ananya Singh
      doctorId: 'doc-2',
      prescriptionId: 'rx-1',
      testName: 'CBC (Complete Blood Count)',
      category: 'Hematology',
      priority: 'Normal',
      status: 'Report Ready',
      source: 'Doctor Order',
      parameters: [
        {
          name: 'Hemoglobin (Hb)',
          value: '13.2',
          unit: 'g/dL',
          normalRange: '12.5 - 17.0',
          flag: 'Normal',
        },
        {
          name: 'Total WBC Count',
          value: '12400',
          unit: '/µL',
          normalRange: '4000 - 11000',
          flag: 'High',
        },
        {
          name: 'Platelet Count',
          value: '2.6',
          unit: 'Lakh/µL',
          normalRange: '1.5 - 4.5',
          flag: 'Normal',
        },
        {
          name: 'RBC Count',
          value: '4.6',
          unit: 'million/µL',
          normalRange: '4.2 - 5.9',
          flag: 'Normal',
        },
      ],
      technicianName: 'Sunita Kulkarni (Hematology)',
      remarks: 'Mild leukocytosis consistent with acute sinusitis.',
      orderedAt: minsAgo(88),
      reportedAt: minsAgo(35),
    },
  ];

  return {
    version: 1,
    lastUpdated: new Date().toISOString(),
    nextTokenNumber: 104,
    patients: SEED_PATIENTS,
    doctors: SEED_DOCTORS,
    queue,
    prescriptions,
    labOrders,
    pharmacies: SEED_PHARMACIES,
    medicineCatalog: SEED_MEDICINE_CATALOG,
    storeInventory: SEED_STORE_INVENTORY,
    pharmacyOrders: [],
  };
}
