import { useState } from 'react';
import { motion } from 'framer-motion';
import { Boxes, Droplets, BedDouble, Wind, Pill, Send, CheckCircle2 } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import type { Inventory as Inv } from '../types';
import { api } from '../api';

const BLOOD_ORDER = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

function level(n: number, max: number) {
  const pct = Math.min(100, (n / max) * 100);
  const color = pct < 20 ? '#f87171' : pct < 45 ? '#fbbf24' : '#5fcf9d';
  return { pct, color };
}

export default function Inventory({ inventory }: { inventory: Inv | null }) {
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bloodType, setBloodType] = useState('O-');

  async function request(resource: string, type?: string) {
    setBusy(true);
    setResult(null);
    try {
      const r = await api.request({ resource, bloodType: type, lat: 28.61, lng: 77.20 });
      setResult(`✅ ${resource === 'blood' ? type : resource.toUpperCase()} secured from ${r.fulfilledBy}, ${r.city} (${r.distanceKm} km) · ${r.contact}`);
    } catch (e) {
      setResult(`⚠️ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  if (!inventory) return <p className="text-white/50">Loading inventory…</p>;
  const maxBlood = Math.max(...Object.values(inventory.blood), 1);

  return (
    <div>
      <SectionHeader
        icon={<Boxes className="h-6 w-6" />}
        title="Resource Inventory"
        subtitle="Live, network-wide stock of blood, beds, oxygen and medicines."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Blood */}
        <div className="card lg:col-span-2">
          <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Droplets className="h-5 w-5 text-red-400" /> Blood Bank
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {BLOOD_ORDER.map((bt) => {
              const n = inventory.blood[bt] ?? 0;
              const { pct, color } = level(n, maxBlood);
              return (
                <div key={bt} className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-lg font-bold text-white">{bt}</span>
                    <span className="text-sm tabular-nums" style={{ color }}>{n}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full rounded-full" style={{ background: color }}
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Request panel */}
        <div className="card">
          <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Send className="h-5 w-5 text-sanjeevani-300" /> Request Resource
          </h3>
          <p className="mb-3 text-xs text-emerald-50/55">
            Routes your request to the nearest facility with available stock.
          </p>
          <label className="mb-1 block text-xs text-white/50">Blood type</label>
          <select className="input mb-3" value={bloodType} onChange={(e) => setBloodType(e.target.value)}>
            {BLOOD_ORDER.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <button className="btn-primary !px-2 text-xs" disabled={busy} onClick={() => request('blood', bloodType)}>Blood</button>
            <button className="btn-ghost !px-2 text-xs" disabled={busy} onClick={() => request('icu')}>ICU Bed</button>
            <button className="btn-ghost !px-2 text-xs" disabled={busy} onClick={() => request('oxygen')}>Oxygen</button>
          </div>
          {result && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="mt-3 flex items-start gap-2 rounded-xl border border-sanjeevani-500/30 bg-sanjeevani-500/10 p-3 text-xs text-sanjeevani-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sanjeevani-300" /> {result}
            </motion.div>
          )}
        </div>
      </div>

      {/* Beds + Oxygen */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ResourceTile icon={BedDouble} color="#5fcf9d" title="Beds"
          rows={[['ICU', inventory.beds.icu], ['General', inventory.beds.general], ['Ventilator', inventory.beds.ventilator]]} />
        <ResourceTile icon={Wind} color="#60a5fa" title="Oxygen"
          rows={[['Cylinders', inventory.oxygen.cylinders], ['Concentrators', inventory.oxygen.concentrators]]} />
        <div className="card">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
            <Pill className="h-5 w-5 text-amber-300" /> Top Medicines
          </h3>
          <div className="space-y-1.5">
            {Object.entries(inventory.medicines).slice(0, 6).map(([m, n]) => (
              <div key={m} className="flex items-center justify-between text-sm">
                <span className="text-emerald-50/70">{m}</span>
                <span className="tabular-nums text-white">{n}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ResourceTile({ icon: Icon, color, title, rows }: {
  icon: typeof BedDouble; color: string; title: string; rows: [string, number][];
}) {
  return (
    <div className="card">
      <h3 className="mb-3 flex items-center gap-2 font-display text-base font-semibold text-white">
        <Icon className="h-5 w-5" style={{ color }} /> {title}
      </h3>
      <div className="grid gap-2">
        {rows.map(([label, n]) => (
          <div key={label} className="flex items-center justify-between rounded-lg bg-black/20 px-3 py-2">
            <span className="text-sm text-emerald-50/70">{label}</span>
            <span className="font-display text-lg font-bold tabular-nums" style={{ color }}>{n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
