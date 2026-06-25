// Realistic seed data for the Sanjeevani Network across Indian cities.
import { randUUID, pick, randInt, deriveAuthHash, ledgerAnchor } from './utils.js';

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

const FACILITY_BLUEPRINTS = [
  { name: 'AIIMS Delhi', type: 'hospital', city: 'New Delhi', lat: 28.5672, lng: 77.2100 },
  { name: 'Safdarjung Hospital', type: 'hospital', city: 'New Delhi', lat: 28.5687, lng: 77.2065 },
  { name: 'Red Cross Blood Bank', type: 'blood_bank', city: 'New Delhi', lat: 28.6280, lng: 77.2190 },
  { name: 'Fortis Hospital', type: 'hospital', city: 'Mumbai', lat: 19.1075, lng: 72.8370 },
  { name: 'KEM Hospital', type: 'hospital', city: 'Mumbai', lat: 19.0009, lng: 72.8420 },
  { name: 'Tata Memorial Blood Bank', type: 'blood_bank', city: 'Mumbai', lat: 19.0048, lng: 72.8430 },
  { name: 'Goonj NGO Center', type: 'ngo', city: 'Mumbai', lat: 19.0760, lng: 72.8777 },
  { name: 'Apollo Hospital', type: 'hospital', city: 'Chennai', lat: 13.0633, lng: 80.2516 },
  { name: 'Rajiv Gandhi Govt Hospital', type: 'hospital', city: 'Chennai', lat: 13.0827, lng: 80.2785 },
  { name: 'Manipal Hospital', type: 'hospital', city: 'Bengaluru', lat: 12.9580, lng: 77.6490 },
  { name: 'Narayana Health', type: 'hospital', city: 'Bengaluru', lat: 12.8060, lng: 77.6790 },
  { name: 'Rotary Blood Bank', type: 'blood_bank', city: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'NIMS Hospital', type: 'hospital', city: 'Hyderabad', lat: 17.4239, lng: 78.4520 },
  { name: 'Chiranjeevi Blood Bank', type: 'blood_bank', city: 'Hyderabad', lat: 17.4126, lng: 78.4480 },
  { name: 'SMS Hospital', type: 'hospital', city: 'Jaipur', lat: 26.9070, lng: 75.8120 },
  { name: 'PGIMER', type: 'hospital', city: 'Chandigarh', lat: 30.7649, lng: 76.7752 },
  { name: 'SSKM Hospital', type: 'hospital', city: 'Kolkata', lat: 22.5390, lng: 88.3420 },
  { name: 'HelpAge India NGO', type: 'ngo', city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Civil Hospital', type: 'hospital', city: 'Ahmedabad', lat: 23.0530, lng: 72.6010 },
  { name: 'Sankalp NGO Hub', type: 'ngo', city: 'Pune', lat: 18.5204, lng: 73.8567 }
];

const MEDICINES = [
  'Paracetamol', 'Insulin', 'Amoxicillin', 'Remdesivir', 'Adrenaline',
  'Atorvastatin', 'Metformin', 'Salbutamol Inhaler', 'ORS', 'Anti-Rabies Vaccine'
];

const VOLUNTEER_NAMES = [
  'Aarav Sharma', 'Diya Patel', 'Vivaan Reddy', 'Ananya Iyer', 'Aditya Nair',
  'Ishaan Gupta', 'Saanvi Rao', 'Kabir Singh', 'Myra Joshi', 'Reyansh Verma',
  'Aadhya Menon', 'Arjun Das', 'Anika Kulkarni', 'Vihaan Bose', 'Pari Chauhan'
];
const VOLUNTEER_SKILLS = ['First Aid', 'Driving', 'Phlebotomy', 'Logistics', 'Counselling', 'Nursing', 'Oxygen Handling'];

function makeInventory() {
  const blood = {};
  for (const bt of BLOOD_TYPES) blood[bt] = randInt(0, 40);
  const meds = {};
  for (const m of MEDICINES) meds[m] = randInt(0, 500);
  return {
    blood,
    beds: { icu: randInt(0, 25), general: randInt(0, 120), ventilator: randInt(0, 15) },
    oxygen: { cylinders: randInt(0, 200), concentrators: randInt(0, 40) },
    medicines: meds
  };
}

export function buildSeed() {
  const facilities = FACILITY_BLUEPRINTS.map((f) => ({
    id: randUUID(),
    ...f,
    verified: true,
    contact: `+91 ${randInt(70, 99)}${randInt(10000000, 99999999)}`,
    inventory: makeInventory(),
    updatedAt: Date.now()
  }));

  const volunteers = VOLUNTEER_NAMES.map((name) => {
    const home = pick(FACILITY_BLUEPRINTS);
    return {
      id: randUUID(),
      name,
      verified: Math.random() > 0.2,
      skills: Array.from(new Set([pick(VOLUNTEER_SKILLS), pick(VOLUNTEER_SKILLS)])),
      city: home.city,
      lat: home.lat + (Math.random() - 0.5) * 0.05,
      lng: home.lng + (Math.random() - 0.5) * 0.05,
      available: Math.random() > 0.3,
      rating: (3.5 + Math.random() * 1.5).toFixed(1),
      missions: randInt(0, 60)
    };
  });

  const forum = [
    { id: randUUID(), author: 'Dr. Meera Krishnan', role: 'Hospital', city: 'Chennai',
      title: 'Urgent: O- blood needed for accident victim', body: 'Critical patient at Apollo. Any donors near Greams Road please reach out immediately.',
      tag: 'request', upvotes: 24, replies: 7, createdAt: Date.now() - 1000 * 60 * 18 },
    { id: randUUID(), author: 'Sanjeevani Support', role: 'NGO', city: 'Mumbai',
      title: 'Free mental-health support group — every Sunday', body: 'Trained counsellors host an open circle for caregivers and frontline workers. All welcome.',
      tag: 'support', upvotes: 58, replies: 15, createdAt: Date.now() - 1000 * 60 * 120 },
    { id: randUUID(), author: 'Rohit Malhotra', role: 'Volunteer', city: 'New Delhi',
      title: 'Have spare oxygen concentrator to lend', body: '10 LPM concentrator available for families in need around South Delhi. No cost, just return when done.',
      tag: 'offer', upvotes: 41, replies: 9, createdAt: Date.now() - 1000 * 60 * 240 }
  ];

  const alerts = [
    { id: randUUID(), severity: 'critical', type: 'Blood Shortage',
      message: 'O- reserves critically low at Red Cross Blood Bank, New Delhi.',
      city: 'New Delhi', lat: 28.6280, lng: 77.2190, resolved: false, createdAt: Date.now() - 1000 * 60 * 6 }
  ];

  const healthRecords = buildHealthRecords();
  const accessLog = [];

  return { facilities, volunteers, forum, alerts, healthRecords, accessLog, BLOOD_TYPES, MEDICINES };
}

// ---------- Emergency Health Records ("Golden Hour Vault") ----------
// Each record carries the crucial data a trauma team needs in the first minutes:
// blood group, allergies, chronic conditions and current medications. The raw
// access credential (a 4-digit secure PIN that stands in for a biometric scan)
// is NEVER stored — only its SHA-256 derived hash is kept. `demoPin` is exposed
// in the public registry purely so the hackathon demo can be driven on stage.
const PATIENT_SEED = [
  {
    name: 'Rohan Mehta', age: 34, gender: 'Male', city: 'New Delhi', bloodGroup: 'O-',
    allergies: ['Penicillin', 'Sulfa drugs'], chronic: ['Type 1 Diabetes'],
    medications: ['Insulin (Lantus)'], organDonor: true,
    emergency: { name: 'Priya Mehta (Wife)', phone: '+91 9876543210' }, pin: '4821'
  },
  {
    name: 'Aisha Khan', age: 27, gender: 'Female', city: 'Mumbai', bloodGroup: 'AB+',
    allergies: ['Latex'], chronic: ['Asthma'], medications: ['Salbutamol Inhaler'],
    organDonor: false, emergency: { name: 'Imran Khan (Brother)', phone: '+91 9123456780' }, pin: '7390'
  },
  {
    name: 'Suresh Reddy', age: 58, gender: 'Male', city: 'Hyderabad', bloodGroup: 'B+',
    allergies: ['Aspirin'], chronic: ['Hypertension', 'Coronary Artery Disease'],
    medications: ['Atorvastatin', 'Amlodipine', 'Aspirin (low-dose)'], organDonor: true,
    emergency: { name: 'Lakshmi Reddy (Wife)', phone: '+91 9988776655' }, pin: '1556'
  },
  {
    name: 'Meera Nair', age: 41, gender: 'Female', city: 'Chennai', bloodGroup: 'A-',
    allergies: ['Iodine contrast', 'Shellfish'], chronic: ['Epilepsy'],
    medications: ['Levetiracetam'], organDonor: true,
    emergency: { name: 'Arjun Nair (Husband)', phone: '+91 9001122334' }, pin: '6204'
  },
  {
    name: 'Gurpreet Singh', age: 49, gender: 'Male', city: 'Chandigarh', bloodGroup: 'O+',
    allergies: ['None on record'], chronic: ['Chronic Kidney Disease (Stage 3)'],
    medications: ['Erythropoietin', 'Calcium acetate'], organDonor: false,
    emergency: { name: 'Harleen Kaur (Daughter)', phone: '+91 9870011223' }, pin: '3098'
  },
  {
    name: 'Ananya Bose', age: 19, gender: 'Female', city: 'Kolkata', bloodGroup: 'B-',
    allergies: ['Peanuts (anaphylaxis)'], chronic: ['None'], medications: ['EpiPen (carry)'],
    organDonor: true, emergency: { name: 'Sutapa Bose (Mother)', phone: '+91 9332244556' }, pin: '8417'
  }
];

function buildHealthRecords() {
  return PATIENT_SEED.map((p, i) => {
    const healthId = `SJN-${String(2024).slice(-2)}${String(100 + i)}-${randInt(1000, 9999)}`;
    return {
      id: randUUID(),
      healthId,
      name: p.name,
      age: p.age,
      gender: p.gender,
      city: p.city,
      bloodGroup: p.bloodGroup,
      allergies: p.allergies,
      chronic: p.chronic,
      medications: p.medications,
      organDonor: p.organDonor,
      emergency: p.emergency,
      // Only the derived hash is persisted — the raw PIN/biometric is never stored.
      authHash: deriveAuthHash(healthId, p.pin),
      anchor: ledgerAnchor(healthId),
      demoPin: p.pin, // demo-only convenience; stripped from secure responses
      updatedAt: Date.now() - randInt(1, 90) * 86400000
    };
  });
}

export { BLOOD_TYPES, MEDICINES };
