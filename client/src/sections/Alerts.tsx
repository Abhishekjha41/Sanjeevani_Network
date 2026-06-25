import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Siren, Plus, ShieldCheck, MapPin, CheckCheck, X } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { api } from '../api';
import { timeAgo, severityColor, severityDot } from '../lib/format';
import type { Alert, Volunteer } from '../types';

const CITIES = [
  { city: 'New Delhi', lat: 28.61, lng: 77.20 },
  { city: 'Mumbai', lat: 19.07, lng: 72.87 },
  { city: 'Chennai', lat: 13.08, lng: 80.27 },
  { city: 'Bengaluru', lat: 12.97, lng: 77.59 },
  { city: 'Kolkata', lat: 22.57, lng: 88.36 }
];
const TYPES = ['Blood Shortage', 'ICU Capacity', 'Oxygen Demand', 'Accident', 'Volunteer Call'];

export default function Alerts({ alerts }: { alerts: Alert[] }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(TYPES[0]);
  const [severity, setSeverity] = useState<'critical' | 'high' | 'medium'>('critical');
  const [cityIdx, setCityIdx] = useState(0);
  const [message, setMessage] = useState('');
  const [matches, setMatches] = useState<Volunteer[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const c = CITIES[cityIdx];
    try {
      const r = await api.raiseAlert({
        type, severity, city: c.city, lat: c.lat, lng: c.lng,
        message: message || `${type} reported in ${c.city}.`
      });
      setMatches(r.matches);
      setMessage('');
    } finally {
      setBusy(false);
    }
  }

  async function resolve(id: string) {
    await api.resolveAlert(id);
  }

  return (
    <div>
      <SectionHeader
        icon={<Siren className="h-6 w-6" />}
        title="Emergency Alert System"
        subtitle="Broadcast an SOS network-wide and auto-match the nearest verified volunteers."
        action={
          <button className="btn-primary" onClick={() => setOpen((v) => !v)}>
            <Plus className="h-4 w-4" /> Raise Alert
          </button>
        }
      />

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="mb-6 overflow-hidden"
          >
            <div className="card grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-white/50">Emergency type</label>
                  <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
                    {TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-white/50">Severity</label>
                    <select className="input" value={severity} onChange={(e) => setSeverity(e.target.value as 'critical')}>
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-white/50">City</label>
                    <select className="input" value={cityIdx} onChange={(e) => setCityIdx(Number(e.target.value))}>
                      {CITIES.map((c, i) => <option key={c.city} value={i}>{c.city}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-white/50">Message</label>
                  <textarea className="input min-h-[72px]" value={message} placeholder="Describe the emergency…"
                    onChange={(e) => setMessage(e.target.value)} />
                </div>
                <button className="btn-primary w-full" disabled={busy} onClick={submit}>
                  <Siren className="h-4 w-4" /> {busy ? 'Dispatching…' : 'Broadcast SOS'}
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="h-4 w-4 text-sanjeevani-300" /> AI-Matched Responders
                </h4>
                {!matches && <p className="py-8 text-center text-xs text-white/40">Broadcast an alert to see matched volunteers.</p>}
                <div className="space-y-2">
                  {matches?.map((m, i) => (
                    <motion.div key={m.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2">
                      <div>
                        <p className="text-sm font-medium text-white">{m.name}</p>
                        <p className="text-[11px] text-white/50">{m.skills.join(' · ')} · {m.distanceKm} km</p>
                      </div>
                      <span className="pill bg-sanjeevani-500/15 text-sanjeevani-200">{m.matchScore}% match</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-3">
        {alerts.map((a) => (
          <motion.div key={a.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`card flex items-center justify-between gap-4 border ${a.resolved ? 'opacity-50' : ''}`}>
            <div className="flex items-start gap-3">
              <span className={`mt-1 grid h-9 w-9 place-items-center rounded-xl ${severityColor[a.severity]}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${severityDot[a.severity]} ${!a.resolved && 'animate-pulse'}`} />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{a.type}</span>
                  <span className={`pill border ${severityColor[a.severity]}`}>{a.severity}</span>
                  {a.resolved && <span className="pill bg-white/10 text-white/60">resolved</span>}
                </div>
                <p className="mt-0.5 text-sm text-emerald-50/65">{a.message}</p>
                <p className="mt-1 flex items-center gap-3 text-[11px] text-white/45">
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {a.city}</span>
                  <span>{timeAgo(a.createdAt)}</span>
                </p>
              </div>
            </div>
            {!a.resolved ? (
              <button className="btn-ghost shrink-0 !px-3 !py-2 text-xs" onClick={() => resolve(a.id)}>
                <CheckCheck className="h-4 w-4" /> Resolve
              </button>
            ) : (
              <X className="h-4 w-4 shrink-0 text-white/30" />
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
