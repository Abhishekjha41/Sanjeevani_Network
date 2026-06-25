import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HeartPulse, Fingerprint, ScanLine, ShieldCheck, ShieldAlert, Droplet, AlertTriangle,
  Pill, Activity, Phone, Hash, Clock, Lock, LockOpen, BadgeCheck, KeyRound
} from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { api, getSocket } from '../api';
import { timeAgo, cls } from '../lib/format';
import type { HealthRecord, RegistryEntry, AccessEvent } from '../types';

type Method = 'biometric' | 'pin';

export default function HealthRecords() {
  const [registry, setRegistry] = useState<RegistryEntry[]>([]);
  const [log, setLog] = useState<AccessEvent[]>([]);
  const [healthId, setHealthId] = useState('');
  const [method, setMethod] = useState<Method>('biometric');
  const [pin, setPin] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ record: HealthRecord; accessHash: string } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    api.healthRegistry().then(setRegistry).catch(() => {});
    api.accessLog().then(setLog).catch(() => {});
    const socket = getSocket();
    const onAccess = (e: AccessEvent) => setLog((prev) => [e, ...prev].slice(0, 40));
    socket.on('record:access', onAccess);
    return () => { socket.off('record:access', onAccess); };
  }, []);

  // "Golden hour" countdown that starts ticking the moment you begin an access.
  function startClock() {
    setElapsed(0);
    if (timer.current) clearInterval(timer.current);
    const t0 = Date.now();
    timer.current = setInterval(() => setElapsed(Date.now() - t0), 100);
  }
  function stopClock() { if (timer.current) clearInterval(timer.current); }
  useEffect(() => () => stopClock(), []);

  const selected = useMemo(
    () => registry.find((r) => r.healthId === healthId), [registry, healthId]);

  async function unlock(viaPin?: boolean) {
    setError(null); setResult(null);
    if (!healthId.trim()) { setError('Enter or select a patient Health ID.'); return; }
    const useMethod: Method = viaPin ? 'pin' : method;
    startClock();
    if (useMethod === 'biometric') {
      setScanning(true);
      await new Promise((r) => setTimeout(r, 1700)); // simulated fingerprint scan
      setScanning(false);
    }
    try {
      const r = await api.accessRecord({
        healthId: healthId.trim(),
        method: useMethod,
        credential: useMethod === 'pin' ? pin : undefined,
        accessor: 'Trauma Bay · Dr. on duty'
      });
      stopClock();
      setResult({ record: r.record, accessHash: r.accessHash });
      setPin('');
    } catch (e) {
      stopClock();
      setError(e instanceof Error ? e.message : 'Access denied');
    }
  }

  return (
    <div>
      <SectionHeader
        icon={<HeartPulse className="h-6 w-6" />}
        title="Golden Hour Health Vault"
        subtitle="Instantly retrieve a patient's life-critical data — blood group, allergies, chronic conditions & medications — secured by biometric / PIN access on a decentralised network."
        action={
          <span className="pill border border-sanjeevani-500/30 bg-sanjeevani-500/10 text-sanjeevani-200">
            <ShieldCheck className="h-3.5 w-3.5" /> Encrypted · Audited
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* ---- Access console ---- */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card">
            <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-white">
              <KeyRound className="h-5 w-5 text-sanjeevani-300" /> Emergency Access
            </h3>

            <label className="mb-1 block text-xs text-white/50">Patient Health ID</label>
            <input
              className="input font-mono tracking-wide"
              placeholder="SJN-24100-1234"
              value={healthId}
              onChange={(e) => setHealthId(e.target.value.toUpperCase())}
            />

            <label className="mb-1 mt-3 block text-xs text-white/50">…or pick an enrolled patient (demo)</label>
            <select className="input" value={healthId} onChange={(e) => { setHealthId(e.target.value); setResult(null); setError(null); }}>
              <option value="">— select —</option>
              {registry.map((r) => (
                <option key={r.healthId} value={r.healthId}>{r.name} · {r.city} · {r.healthId}</option>
              ))}
            </select>

            {/* method toggle */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {(['biometric', 'pin'] as Method[]).map((m) => (
                <button key={m} onClick={() => { setMethod(m); setError(null); }}
                  className={cls('flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors',
                    method === m ? 'border-sanjeevani-400/50 bg-sanjeevani-500/15 text-sanjeevani-200' : 'border-white/10 text-white/55 hover:text-white')}>
                  {m === 'biometric' ? <Fingerprint className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {m === 'biometric' ? 'Biometric' : 'Secure PIN'}
                </button>
              ))}
            </div>

            {method === 'pin' && (
              <input
                className="input mt-3 text-center font-mono text-lg tracking-[0.4em]"
                placeholder="••••" maxLength={6} inputMode="numeric"
                value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              />
            )}

            {selected && (
              <p className="mt-2 text-[11px] text-white/40">
                Demo credential for <span className="text-sanjeevani-300">{selected.name}</span>: PIN <span className="font-mono text-white/70">{selected.demoPin}</span>
              </p>
            )}

            <button className="btn-primary mt-4 w-full" disabled={scanning} onClick={() => unlock()}>
              {scanning
                ? <><ScanLine className="h-4 w-4 animate-pulse" /> Scanning…</>
                : <><LockOpen className="h-4 w-4" /> Unlock Critical Records</>}
            </button>

            {/* fingerprint scan animation */}
            <AnimatePresence>
              {scanning && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="mt-4 grid place-items-center overflow-hidden">
                  <div className="relative grid h-24 w-24 place-items-center">
                    <Fingerprint className="h-20 w-20 text-sanjeevani-300/80" />
                    <motion.div className="absolute left-0 right-0 h-0.5 bg-sanjeevani-300 shadow-glow"
                      initial={{ top: 6 }} animate={{ top: [6, 90, 6] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
                  </div>
                  <p className="mt-1 text-xs text-sanjeevani-200">Verifying biometric identity…</p>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">
                <ShieldAlert className="h-4 w-4 shrink-0" /> {error}
              </motion.div>
            )}
          </div>

          {/* live audit log */}
          <div className="card">
            <h4 className="mb-2 flex items-center justify-between font-display text-sm font-semibold text-white">
              <span className="flex items-center gap-2"><Activity className="h-4 w-4 text-sanjeevani-300" /> Access Audit Trail</span>
              <span className="pill bg-white/10 text-white/55">{log.length}</span>
            </h4>
            <div className="space-y-1.5" style={{ maxHeight: 220, overflowY: 'auto' }}>
              {log.length === 0 && <p className="py-6 text-center text-xs text-white/40">No access events yet.</p>}
              {log.map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 truncate">
                    {e.granted ? <BadgeCheck className="h-3.5 w-3.5 text-sanjeevani-300" /> : <ShieldAlert className="h-3.5 w-3.5 text-red-400" />}
                    <span className="truncate text-white/75">{e.name}</span>
                    <span className="pill bg-white/5 text-white/45">{e.method}</span>
                  </span>
                  <span className="shrink-0 text-white/35">{timeAgo(e.ts)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ---- Record display ---- */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div key="rec" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="space-y-4">
                <RecordView record={result.record} accessHash={result.accessHash} elapsed={elapsed} />
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="card grid h-full min-h-[420px] place-items-center text-center">
                <div>
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-sanjeevani-500/10 text-sanjeevani-300">
                    <Lock className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-white">Records are sealed</h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-emerald-50/55">
                    In a trauma, the first minutes decide everything. Authenticate with the patient's
                    biometric or secure PIN to instantly reveal the data that lets doctors act —
                    not guess.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function RecordView({ record, accessHash, elapsed }: { record: HealthRecord; accessHash: string; elapsed: number }) {
  const seconds = (elapsed / 1000).toFixed(1);
  return (
    <>
      <div className="card relative overflow-hidden border-sanjeevani-500/30 !p-6">
        <div className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full bg-sanjeevani-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-sanjeevani-400 to-sanjeevani-600 font-display text-xl font-bold text-white">
              {record.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <h3 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
                {record.name}
                <BadgeCheck className="h-5 w-5 text-sanjeevani-300" />
              </h3>
              <p className="text-sm text-white/55">
                {record.age ? `${record.age} yrs · ` : ''}{record.gender} · {record.city} · <span className="font-mono">{record.healthId}</span>
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-sanjeevani-500/30 bg-black/20 px-4 py-2 text-center">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/40"><Clock className="h-3 w-3" /> Retrieved in</div>
            <div className="font-display text-2xl font-bold text-sanjeevani-300">{seconds}s</div>
          </div>
        </div>
      </div>

      {/* Blood group — the single most critical field */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card flex flex-col items-center justify-center border-red-500/30 bg-red-500/[0.06] py-5">
          <Droplet className="h-6 w-6 text-red-400" />
          <div className="mt-1 font-display text-4xl font-extrabold text-red-300">{record.bloodGroup}</div>
          <div className="text-[11px] uppercase tracking-wider text-white/45">Blood Group</div>
        </div>
        <div className="card sm:col-span-2">
          <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-300">
            <AlertTriangle className="h-4 w-4" /> Allergies — do not administer
          </h4>
          <div className="mt-2 flex flex-wrap gap-2">
            {record.allergies.length === 0 && <span className="text-sm text-white/50">None on record</span>}
            {record.allergies.map((a) => (
              <span key={a} className="pill border border-red-500/30 bg-red-500/15 text-red-200">{a}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field icon={<Activity className="h-4 w-4 text-amber-300" />} title="Chronic Conditions" items={record.chronic} tone="amber" />
        <Field icon={<Pill className="h-4 w-4 text-sanjeevani-300" />} title="Current Medications" items={record.medications} tone="green" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-sanjeevani-500/15 text-sanjeevani-300"><Phone className="h-5 w-5" /></span>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/40">Emergency Contact</p>
            <p className="text-sm font-semibold text-white">{record.emergency.name || '—'}</p>
            <p className="text-xs text-white/55">{record.emergency.phone}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3">
          <span className={cls('grid h-10 w-10 place-items-center rounded-xl', record.organDonor ? 'bg-sanjeevani-500/15 text-sanjeevani-300' : 'bg-white/5 text-white/40')}>
            <HeartPulse className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/40">Organ Donor</p>
            <p className="text-sm font-semibold text-white">{record.organDonor ? 'Yes — registered donor' : 'Not registered'}</p>
            <p className="text-xs text-white/45">Last updated {timeAgo(record.updatedAt)}</p>
          </div>
        </div>
      </div>

      {/* Security / ledger footer */}
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-2 border-white/5 !py-3 text-[11px]">
        <span className="flex items-center gap-1.5 text-white/50"><Hash className="h-3.5 w-3.5 text-sanjeevani-300" /> Access hash: <span className="font-mono text-white/70">{accessHash}</span></span>
        <span className="flex items-center gap-1.5 text-white/50"><ShieldCheck className="h-3.5 w-3.5 text-sanjeevani-300" /> Network anchor: <span className="font-mono text-white/70">{record.anchor}</span></span>
        <span className="flex items-center gap-1.5 text-white/40">Logged to immutable audit trail</span>
      </div>
    </>
  );
}

function Field({ icon, title, items, tone }: { icon: React.ReactNode; title: string; items: string[]; tone: 'amber' | 'green' }) {
  const pill = tone === 'amber' ? 'border-amber-500/30 bg-amber-500/10 text-amber-200' : 'border-sanjeevani-500/30 bg-sanjeevani-500/10 text-sanjeevani-200';
  return (
    <div className="card">
      <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/55">{icon} {title}</h4>
      <div className="mt-2 flex flex-wrap gap-2">
        {(!items || items.length === 0) && <span className="text-sm text-white/50">None on record</span>}
        {items?.map((it) => <span key={it} className={cls('pill border', pill)}>{it}</span>)}
      </div>
    </div>
  );
}
