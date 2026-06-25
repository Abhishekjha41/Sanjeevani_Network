import { motion } from 'framer-motion';
import {
  Droplets, BedDouble, Wind, Users, Building2, Siren, MapPin, TrendingUp
} from 'lucide-react';
import StatCard from '../components/StatCard';
import NetworkMap from '../components/NetworkMap';
import { timeAgo, severityColor, severityDot } from '../lib/format';
import type { Alert, Facility, Stats } from '../types';

export default function Dashboard({
  stats, facilities, alerts
}: {
  stats: Stats | null;
  facilities: Facility[];
  alerts: Alert[];
}) {
  const live = alerts.filter((a) => !a.resolved);
  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card relative overflow-hidden !p-7"
      >
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-sanjeevani-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="pill border border-sanjeevani-500/30 bg-sanjeevani-500/10 text-sanjeevani-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sanjeevani-300" /> Live network
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              One network. <span className="text-sanjeevani-300">Every life</span> connected.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-emerald-50/60">
              Real-time healthcare resource sharing across hospitals, blood banks, NGOs and
              volunteers — built to close the gap between need and help in an emergency.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-white/10 bg-black/20 px-5 py-3">
              <div className="font-display text-2xl font-bold text-sanjeevani-300">{stats?.cities ?? '—'}</div>
              <div className="text-[11px] uppercase tracking-wider text-white/40">Cities</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 px-5 py-3">
              <div className="font-display text-2xl font-bold text-sanjeevani-300">{stats?.facilities ?? '—'}</div>
              <div className="text-[11px] uppercase tracking-wider text-white/40">Partners</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={Droplets} label="Blood Units" value={stats?.bloodUnits ?? '—'} accent="#f87171" sub="across network" delay={0.02} />
        <StatCard icon={BedDouble} label="ICU Beds" value={stats?.icuBeds ?? '—'} accent="#5fcf9d" sub={`${stats?.generalBeds ?? 0} general`} delay={0.06} />
        <StatCard icon={Wind} label="O₂ Cylinders" value={stats?.oxygenCylinders ?? '—'} accent="#60a5fa" sub="ready to dispatch" delay={0.1} />
        <StatCard icon={Users} label="Volunteers" value={stats?.activeVolunteers ?? '—'} accent="#fbbf24" sub={`${stats?.volunteers ?? 0} verified`} delay={0.14} />
      </div>

      {/* Map + alerts */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <MapPin className="h-5 w-5 text-sanjeevani-300" /> Live Resource Map
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-white/50">
              <Legend color="#5fcf9d" label="Hospital" />
              <Legend color="#f87171" label="Blood bank" />
              <Legend color="#60a5fa" label="NGO" />
            </div>
          </div>
          <NetworkMap facilities={facilities} alerts={alerts} height={420} />
        </div>

        <div className="card flex flex-col">
          <h3 className="mb-3 flex items-center justify-between font-display text-lg font-semibold text-white">
            <span className="flex items-center gap-2"><Siren className="h-5 w-5 text-red-400" /> Live SOS Feed</span>
            <span className="pill bg-red-500/15 text-red-300">{live.length} active</span>
          </h3>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1" style={{ maxHeight: 420 }}>
            {live.length === 0 && (
              <p className="py-10 text-center text-sm text-white/40">No active emergencies. All clear.</p>
            )}
            {live.map((a) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                className={`rounded-xl border p-3 ${severityColor[a.severity]}`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`h-2 w-2 rounded-full ${severityDot[a.severity]} animate-pulse`} />
                    {a.type}
                  </span>
                  <span className="text-[11px] opacity-70">{timeAgo(a.createdAt)}</span>
                </div>
                <p className="mt-1 text-xs opacity-80">{a.message}</p>
                <p className="mt-1 text-[11px] opacity-60">📍 {a.city}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Impact strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Impact icon={Building2} title="Reduced Response Time" body="Nearest-resource routing cuts the search from hours to seconds." />
        <Impact icon={TrendingUp} title="Predictive Readiness" body="AI forecasts shortages days ahead so partners stock up in time." />
        <Impact icon={Users} title="Empowered Communities" body="Verified volunteers matched instantly to those who need them most." />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} /> {label}
    </span>
  );
}

function Impact({ icon: Icon, title, body }: { icon: typeof Building2; title: string; body: string }) {
  return (
    <div className="card flex gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sanjeevani-500/15 text-sanjeevani-300">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <h4 className="font-semibold text-white">{title}</h4>
        <p className="mt-0.5 text-xs text-emerald-50/55">{body}</p>
      </div>
    </div>
  );
}
