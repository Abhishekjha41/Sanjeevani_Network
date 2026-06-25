import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

export default function StatCard({
  icon: Icon, label, value, accent, sub, delay = 0
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  accent: string;
  sub?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="card relative overflow-hidden"
    >
      <div
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-20 blur-2xl"
        style={{ background: accent }}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-emerald-50/50">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `${accent}22`, color: accent }}>
          <Icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
        </span>
      </div>
      <div className="mt-3 font-display text-3xl font-bold text-white tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-emerald-50/45">{sub}</div>}
    </motion.div>
  );
}
