export type FacilityType = 'hospital' | 'blood_bank' | 'ngo';

export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  city: string;
  lat: number;
  lng: number;
  verified: boolean;
  contact: string;
  inventory: {
    blood: Record<string, number>;
    beds: { icu: number; general: number; ventilator: number };
    oxygen: { cylinders: number; concentrators: number };
    medicines: Record<string, number>;
  };
  updatedAt: number;
}

export interface Stats {
  facilities: number;
  bloodUnits: number;
  icuBeds: number;
  generalBeds: number;
  oxygenCylinders: number;
  volunteers: number;
  activeVolunteers: number;
  activeAlerts: number;
  cities: number;
  healthRecords: number;
}

export interface EmergencyContact {
  name: string;
  phone: string;
}

export interface HealthRecord {
  id: string;
  healthId: string;
  name: string;
  age: number | null;
  gender: string;
  city: string;
  bloodGroup: string;
  allergies: string[];
  chronic: string[];
  medications: string[];
  organDonor: boolean;
  emergency: EmergencyContact;
  anchor: string;
  updatedAt: number;
}

export interface RegistryEntry {
  healthId: string;
  name: string;
  age: number | null;
  gender: string;
  city: string;
  anchor: string;
  organDonor: boolean;
  updatedAt: number;
  demoPin: string;
}

export interface AccessEvent {
  id: string;
  healthId: string;
  name: string;
  method: 'biometric' | 'pin';
  accessor: string;
  granted: boolean;
  accessHash: string;
  anchor: string;
  ts: number;
}

export interface Inventory {
  blood: Record<string, number>;
  beds: { icu: number; general: number; ventilator: number };
  oxygen: { cylinders: number; concentrators: number };
  medicines: Record<string, number>;
}

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface Alert {
  id: string;
  severity: Severity;
  type: string;
  message: string;
  city: string;
  lat: number;
  lng: number;
  resolved: boolean;
  createdAt: number;
}

export interface Volunteer {
  id: string;
  name: string;
  verified: boolean;
  skills: string[];
  city: string;
  lat: number;
  lng: number;
  available: boolean;
  rating: string | number;
  missions: number;
  distanceKm?: number;
  matchScore?: number;
}

export interface ForumPost {
  id: string;
  author: string;
  role: string;
  city: string;
  title: string;
  body: string;
  tag: 'request' | 'offer' | 'support';
  upvotes: number;
  replies: number;
  createdAt: number;
}

export interface Forecast {
  resource: string;
  history: number[];
  forecast: number[];
  lower?: number[];
  upper?: number[];
  slope: number;
  risk: Severity | 'low' | 'medium' | 'high';
  confidence?: number;
  source: string;
}
