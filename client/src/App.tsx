import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Wifi, WifiOff, Menu } from 'lucide-react';
import Sidebar, { type SectionId } from './components/Sidebar';
import Dashboard from './sections/Dashboard';
import HealthRecords from './sections/HealthRecords';
import Inventory from './sections/Inventory';
import Alerts from './sections/Alerts';
import Volunteers from './sections/Volunteers';
import Forum from './sections/Forum';
import Prediction from './sections/Prediction';
import { api, getSocket } from './api';
import { cls } from './lib/format';
import type {
  Alert, Facility, ForumPost, Inventory as Inv, Stats, Volunteer
} from './types';

const NAV_LABELS: Record<SectionId, string> = {
  dashboard: 'Live Dashboard',
  health: 'Golden Hour Health Vault',
  inventory: 'Resource Inventory',
  alerts: 'Emergency Alerts',
  volunteers: 'Volunteer Match',
  forum: 'Community Forum',
  prediction: 'AI Prediction'
};

export default function App() {
  const [section, setSection] = useState<SectionId>('dashboard');
  const [connected, setConnected] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [clock, setClock] = useState(new Date());

  const [stats, setStats] = useState<Stats | null>(null);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [inventory, setInventory] = useState<Inv | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [forum, setForum] = useState<ForumPost[]>([]);

  useEffect(() => {
    Promise.all([
      api.stats().then(setStats),
      api.facilities().then(setFacilities),
      api.inventory().then(setInventory),
      api.alerts().then(setAlerts),
      api.volunteers().then(setVolunteers),
      api.forum().then(setForum)
    ]).catch(() => {});

    const socket = getSocket();
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('stats:update', (s: Stats) => setStats(s));
    socket.on('inventory:tick', () => { api.inventory().then(setInventory).catch(() => {}); api.facilities().then(setFacilities).catch(() => {}); });
    socket.on('inventory:update', () => { api.inventory().then(setInventory).catch(() => {}); api.facilities().then(setFacilities).catch(() => {}); });
    socket.on('alert:new', (a: Alert) => setAlerts((prev) => [a, ...prev].slice(0, 60)));
    socket.on('alert:update', (a: Alert) => setAlerts((prev) => prev.map((x) => (x.id === a.id ? a : x))));
    socket.on('forum:new', (p: ForumPost) => setForum((prev) => [p, ...prev]));
    socket.on('forum:update', (p: ForumPost) => setForum((prev) => prev.map((x) => (x.id === p.id ? p : x))));

    const t = setInterval(() => setClock(new Date()), 1000);
    return () => { socket.removeAllListeners(); clearInterval(t); };
  }, []);

  const activeAlerts = alerts.filter((a) => !a.resolved).length;

  function select(id: SectionId) {
    setSection(id);
    setMobileNav(false);
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar active={section} onSelect={select} activeAlerts={activeAlerts} />

      {/* Mobile nav drawer */}
      <AnimatePresence>
        {mobileNav && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileNav(false)}>
            <motion.div initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} onClick={(e) => e.stopPropagation()}
              className="h-full w-64">
              <div className="h-full bg-ink-900">
                <Sidebar active={section} onSelect={select} activeAlerts={activeAlerts} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex items-center justify-between gap-3 border-b border-white/5 bg-black/20 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 lg:hidden" onClick={() => setMobileNav(true)}>
              <Menu className="h-5 w-5 text-white" />
            </button>
            <div className="lg:hidden">
              <span className="flex items-center gap-1.5 font-display font-bold text-white">
                <Activity className="h-4 w-4 text-sanjeevani-300" /> Sanjeevani
              </span>
            </div>
            <h2 className="hidden font-display text-lg font-semibold text-white lg:block">{NAV_LABELS[section]}</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs tabular-nums text-white/40 sm:block">
              {clock.toLocaleTimeString('en-IN', { hour12: false })} IST
            </span>
            <span className={cls('pill border', connected
              ? 'border-sanjeevani-500/30 bg-sanjeevani-500/10 text-sanjeevani-200'
              : 'border-red-500/30 bg-red-500/10 text-red-300')}>
              {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-5 lg:p-7">
          <AnimatePresence mode="wait">
            <motion.div key={section}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}>
              {section === 'dashboard' && <Dashboard stats={stats} facilities={facilities} alerts={alerts} />}
              {section === 'health' && <HealthRecords />}
              {section === 'inventory' && <Inventory inventory={inventory} />}
              {section === 'alerts' && <Alerts alerts={alerts} />}
              {section === 'volunteers' && <Volunteers volunteers={volunteers} />}
              {section === 'forum' && <Forum posts={forum} />}
              {section === 'prediction' && <Prediction />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
