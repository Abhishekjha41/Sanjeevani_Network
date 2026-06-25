import { motion } from 'framer-motion';
import {
  LayoutDashboard, Boxes, Siren, HeartHandshake, MessagesSquare, BrainCircuit, Activity, HeartPulse
} from 'lucide-react';
import { cls } from '../lib/format';

export type SectionId =
  | 'dashboard' | 'health' | 'inventory' | 'alerts' | 'volunteers' | 'forum' | 'prediction';

const NAV: { id: SectionId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Live Dashboard', icon: LayoutDashboard },
  { id: 'health', label: 'Health Vault', icon: HeartPulse },
  { id: 'inventory', label: 'Resource Inventory', icon: Boxes },
  { id: 'alerts', label: 'Emergency Alerts', icon: Siren },
  { id: 'volunteers', label: 'Volunteer Match', icon: HeartHandshake },
  { id: 'forum', label: 'Community Forum', icon: MessagesSquare },
  { id: 'prediction', label: 'AI Prediction', icon: BrainCircuit }
];

export default function Sidebar({
  active, onSelect, activeAlerts
}: {
  active: SectionId;
  onSelect: (id: SectionId) => void;
  activeAlerts: number;
}) {
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r border-white/5 bg-black/20 p-5 lg:flex">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-sanjeevani-400 to-sanjeevani-600 shadow-glow">
          <Activity className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="font-display text-lg font-extrabold leading-none text-white">Sanjeevani</h1>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-sanjeevani-300">Network</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={cls('nav-item relative', isActive && 'nav-item-active')}
            >
              {isActive && (
                <motion.span
                  layoutId="nav-accent"
                  className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-sanjeevani-300"
                />
              )}
              <Icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === 'alerts' && activeAlerts > 0 && (
                <span className="pill bg-red-500/20 text-red-300">{activeAlerts}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto card !p-4">
        <p className="text-xs leading-relaxed text-emerald-50/60">
          <span className="font-semibold text-sanjeevani-300">Sanjeevani</span> means
          “life-giving”. Every second saved is a life protected.
        </p>
        <p className="mt-3 text-[10px] uppercase tracking-widest text-white/30">
          Microsoft Intern Celebration
        </p>
      </div>
    </aside>
  );
}
