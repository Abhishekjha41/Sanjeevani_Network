import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, AreaChart, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine
} from 'recharts';
import { BrainCircuit, TrendingUp, TrendingDown, Minus, Sparkles, Cpu } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { api } from '../api';
import { riskColor, cls } from '../lib/format';
import type { Forecast } from '../types';

const RESOURCES = [
  { id: 'blood', label: 'Blood', color: '#f87171' },
  { id: 'beds', label: 'Beds', color: '#5fcf9d' },
  { id: 'oxygen', label: 'Oxygen', color: '#60a5fa' },
  { id: 'medicines', label: 'Medicines', color: '#fbbf24' }
];

export default function Prediction() {
  const [resource, setResource] = useState('blood');
  const [data, setData] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.predict(resource).then((d) => { if (alive) { setData(d); setLoading(false); } }).catch(() => setLoading(false));
    return () => { alive = false; };
  }, [resource]);

  const meta = RESOURCES.find((r) => r.id === resource)!;

  const chart = data
    ? [
        ...data.history.map((v, i) => ({ name: `D-${data.history.length - i}`, actual: v })),
        ...data.forecast.map((v, i) => ({
          name: `D+${i + 1}`, forecast: v,
          band: data.upper && data.lower ? [data.lower[i], data.upper[i]] : undefined
        }))
      ]
    : [];

  const RiskIcon = data?.risk === 'high' ? TrendingUp : data?.risk === 'low' ? TrendingDown : Minus;

  return (
    <div>
      <SectionHeader
        icon={<BrainCircuit className="h-6 w-6" />}
        title="AI Resource Prediction"
        subtitle="7-day demand forecasting with shortage-risk scoring, powered by a Python ML service."
        action={
          <span className="pill border border-sanjeevani-500/30 bg-sanjeevani-500/10 text-sanjeevani-200">
            <Cpu className="h-3.5 w-3.5" /> {data?.source === 'ai' ? 'scikit-learn' : 'heuristic'} engine
          </span>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {RESOURCES.map((r) => (
          <button key={r.id} onClick={() => setResource(r.id)}
            className={cls('pill border', resource === r.id ? 'border-white/20 bg-white/10 text-white' : 'border-white/10 text-white/55')}>
            <span className="h-2 w-2 rounded-full" style={{ background: r.color }} /> {r.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold capitalize text-white">{resource} demand · next 7 days</h3>
            {loading && <span className="text-xs text-white/40">computing…</span>}
          </div>
          <div style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="g-actual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={meta.color} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={meta.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} interval={2} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#0d2018', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }}
                />
                <Area type="monotone" dataKey="band" stroke="none" fill={meta.color} fillOpacity={0.1} />
                <Area type="monotone" dataKey="actual" stroke={meta.color} strokeWidth={2} fill="url(#g-actual)" />
                <Line type="monotone" dataKey="forecast" stroke={meta.color} strokeWidth={2.5} strokeDasharray="6 5" dot={false} />
                <ReferenceLine x={`D-1`} stroke="rgba(255,255,255,0.25)" strokeDasharray="2 2" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex items-center gap-2 text-xs text-white/45">
            <span className="inline-block h-2 w-5 rounded-full" style={{ background: meta.color }} /> actual
            <span className="ml-3 inline-block h-0 w-5 border-t-2 border-dashed" style={{ borderColor: meta.color }} /> forecast
          </p>
        </div>

        <div className="space-y-4">
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="card">
            <h4 className="text-xs font-medium uppercase tracking-wider text-white/45">Shortage risk</h4>
            <div className={cls('mt-2 flex items-center gap-2 font-display text-3xl font-bold capitalize', data && riskColor[data.risk])}>
              <RiskIcon className="h-7 w-7" /> {data?.risk ?? '—'}
            </div>
            <p className="mt-1 text-xs text-white/50">
              {data?.risk === 'high' && 'Demand is climbing fast — restock and pre-position supplies now.'}
              {data?.risk === 'medium' && 'Demand trending up — monitor closely over the next 48 hours.'}
              {data?.risk === 'low' && 'Supply is keeping pace with projected demand.'}
            </p>
          </motion.div>

          <div className="card">
            <h4 className="text-xs font-medium uppercase tracking-wider text-white/45">Model confidence</h4>
            <div className="mt-2 flex items-end gap-2">
              <span className="font-display text-3xl font-bold text-white">
                {data?.confidence ? Math.round(data.confidence * 100) : '—'}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-sanjeevani-400 to-sanjeevani-600"
                initial={{ width: 0 }} animate={{ width: `${(data?.confidence ?? 0) * 100}%` }} />
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-white/50">
              <Sparkles className="h-3.5 w-3.5 text-sanjeevani-300" /> Trend slope: {data?.slope ?? '—'} units/day
            </p>
          </div>

          <div className="card">
            <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-white/45">7-day projection</h4>
            <div className="grid grid-cols-7 gap-1">
              {data?.forecast.map((v, i) => (
                <div key={i} className="flex flex-col items-center">
                  <div className="flex h-16 w-full items-end rounded bg-black/20">
                    <motion.div className="w-full rounded" style={{ background: meta.color }}
                      initial={{ height: 0 }}
                      animate={{ height: `${(v / Math.max(...(data?.forecast ?? [1]))) * 100}%` }} />
                  </div>
                  <span className="mt-1 text-[9px] text-white/40">{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
