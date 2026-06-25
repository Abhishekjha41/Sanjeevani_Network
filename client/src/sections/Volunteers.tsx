import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { HeartHandshake, ShieldCheck, Star, MapPin, Zap, Search } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { api } from '../api';
import { cls } from '../lib/format';
import type { Volunteer } from '../types';

const CITIES = [
  { city: 'New Delhi', lat: 28.61, lng: 77.20 },
  { city: 'Mumbai', lat: 19.07, lng: 72.87 },
  { city: 'Chennai', lat: 13.08, lng: 80.27 },
  { city: 'Bengaluru', lat: 12.97, lng: 77.59 },
  { city: 'Kolkata', lat: 22.57, lng: 88.36 }
];

export default function Volunteers({ volunteers }: { volunteers: Volunteer[] }) {
  const [cityIdx, setCityIdx] = useState(0);
  const [matches, setMatches] = useState<Volunteer[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return volunteers.filter(
      (v) => v.name.toLowerCase().includes(q) || v.skills.some((s) => s.toLowerCase().includes(q)) || v.city.toLowerCase().includes(q)
    );
  }, [volunteers, query]);

  async function runMatch() {
    setBusy(true);
    const c = CITIES[cityIdx];
    try {
      const r = await api.match({ lat: c.lat, lng: c.lng, type: 'SOS' });
      setMatches(r.matches);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <SectionHeader
        icon={<HeartHandshake className="h-6 w-6" />}
        title="Verified Volunteer Matching"
        subtitle="AI ranks responders by proximity, skills, availability and reputation."
      />

      {/* Matcher */}
      <div className="card mb-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[180px]">
            <label className="mb-1 block text-xs text-white/50">Emergency location</label>
            <select className="input" value={cityIdx} onChange={(e) => setCityIdx(Number(e.target.value))}>
              {CITIES.map((c, i) => <option key={c.city} value={i}>{c.city}</option>)}
            </select>
          </div>
          <button className="btn-primary" disabled={busy} onClick={runMatch}>
            <Zap className="h-4 w-4" /> {busy ? 'Matching…' : 'Find Best Responders'}
          </button>
        </div>
        {matches && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((m, i) => (
              <motion.div key={m.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                className="rounded-xl border border-sanjeevani-500/30 bg-sanjeevani-500/[0.07] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{m.name}</span>
                  <span className="pill bg-sanjeevani-500/20 text-sanjeevani-200">{m.matchScore}%</span>
                </div>
                <p className="mt-1 text-[11px] text-white/55">{m.skills.join(' · ')}</p>
                <p className="mt-1 text-[11px] text-white/45">📍 {m.distanceKm} km away</p>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Roster */}
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3">
        <Search className="h-4 w-4 text-white/40" />
        <input className="w-full bg-transparent py-2.5 text-sm text-white placeholder-white/30 outline-none"
          placeholder="Search volunteers by name, skill or city…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((v, i) => (
          <motion.div key={v.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}
            className="card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-sanjeevani-400 to-sanjeevani-600 font-display font-bold text-white">
                  {v.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-white">
                    {v.name}
                    {v.verified && <ShieldCheck className="h-3.5 w-3.5 text-sanjeevani-300" />}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-white/45"><MapPin className="h-3 w-3" /> {v.city}</p>
                </div>
              </div>
              <span className={cls('pill', v.available ? 'bg-sanjeevani-500/15 text-sanjeevani-200' : 'bg-white/10 text-white/45')}>
                {v.available ? 'Available' : 'Busy'}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {v.skills.map((s) => (
                <span key={s} className="pill bg-white/[0.06] text-emerald-50/70">{s}</span>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2 text-[11px] text-white/50">
              <span className="flex items-center gap-1"><Star className="h-3 w-3 text-amber-300" /> {v.rating}</span>
              <span>{v.missions} missions</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
