import { io, Socket } from 'socket.io-client';
import type {
  Alert, Facility, ForumPost, Forecast, Inventory, Stats, Volunteer,
  HealthRecord, RegistryEntry, AccessEvent
} from './types';

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `${url} -> ${res.status}`);
  }
  return res.json();
}

export const api = {
  stats: () => getJSON<Stats>('/api/stats'),
  facilities: () => getJSON<Facility[]>('/api/facilities'),
  inventory: () => getJSON<Inventory>('/api/inventory'),
  volunteers: () => getJSON<Volunteer[]>('/api/volunteers'),
  alerts: () => getJSON<Alert[]>('/api/alerts'),
  forum: () => getJSON<ForumPost[]>('/api/forum'),
  predict: (resource: string) => getJSON<Forecast>(`/api/predict/${resource}`),
  raiseAlert: (a: Partial<Alert>) =>
    postJSON<{ alert: Alert; matches: Volunteer[] }>('/api/alerts', a),
  resolveAlert: (id: string) => postJSON<Alert>(`/api/alerts/${id}/resolve`, {}),
  request: (body: { resource: string; bloodType?: string; lat?: number; lng?: number }) =>
    postJSON<{ fulfilledBy: string; city: string; distanceKm: number; contact: string }>(
      '/api/request', body
    ),
  match: (body: { lat: number; lng: number; type?: string }) =>
    postJSON<{ matches: Volunteer[]; source: string }>('/api/match', body),
  addPost: (p: Partial<ForumPost>) => postJSON<ForumPost>('/api/forum', p),
  upvote: (id: string) => postJSON<ForumPost>(`/api/forum/${id}/upvote`, {}),

  healthRegistry: () => getJSON<RegistryEntry[]>('/api/health-records/registry'),
  accessLog: () => getJSON<AccessEvent[]>('/api/health-records/log'),
  accessRecord: (body: { healthId: string; method: 'biometric' | 'pin'; credential?: string; accessor?: string }) =>
    postJSON<{ granted: boolean; accessHash: string; record: HealthRecord }>('/api/health-records/access', body),
  saveRecord: (body: Partial<HealthRecord> & { method?: string; credential?: string }) =>
    postJSON<{ ok: boolean; record: HealthRecord }>('/api/health-records', body)
};

let socket: Socket | null = null;
export function getSocket(): Socket {
  if (!socket) {
    socket = io('/', { transports: ['websocket', 'polling'] });
  }
  return socket;
}
