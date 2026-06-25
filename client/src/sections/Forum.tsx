import { useState } from 'react';
import { motion } from 'framer-motion';
import { MessagesSquare, ArrowBigUp, MessageCircle, Plus, Send } from 'lucide-react';
import SectionHeader from '../components/SectionHeader';
import { api } from '../api';
import { timeAgo, cls } from '../lib/format';
import type { ForumPost } from '../types';

const TAGS: Record<string, string> = {
  request: 'bg-red-500/15 text-red-300',
  offer: 'bg-sanjeevani-500/15 text-sanjeevani-200',
  support: 'bg-blue-500/15 text-blue-300'
};

const FILTERS = ['all', 'request', 'offer', 'support'] as const;

export default function Forum({ posts }: { posts: ForumPost[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ author: '', city: '', title: '', body: '', tag: 'support' as ForumPost['tag'] });
  const [busy, setBusy] = useState(false);

  const shown = posts.filter((p) => filter === 'all' || p.tag === filter);

  async function submit() {
    if (!form.title.trim()) return;
    setBusy(true);
    try {
      await api.addPost({
        author: form.author || 'Anonymous',
        role: 'Community',
        city: form.city || 'India',
        title: form.title,
        body: form.body,
        tag: form.tag
      });
      setForm({ author: '', city: '', title: '', body: '', tag: 'support' });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <SectionHeader
        icon={<MessagesSquare className="h-6 w-6" />}
        title="Community Forum & Support"
        subtitle="Request help, offer resources, and find support groups — together."
        action={<button className="btn-primary" onClick={() => setOpen((v) => !v)}><Plus className="h-4 w-4" /> New Post</button>}
      />

      {open && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="card mb-6 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <input className="input" placeholder="Your name" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            <input className="input" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <select className="input" value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value as ForumPost['tag'] })}>
              <option value="request">Request</option>
              <option value="offer">Offer</option>
              <option value="support">Support</option>
            </select>
          </div>
          <input className="input" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea className="input min-h-[72px]" placeholder="Share details…" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <button className="btn-primary w-full sm:w-auto" disabled={busy} onClick={submit}><Send className="h-4 w-4" /> Post to community</button>
        </motion.div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={cls('pill border capitalize', filter === f ? 'border-sanjeevani-400/50 bg-sanjeevani-500/15 text-sanjeevani-200' : 'border-white/10 text-white/55')}>
            {f}
          </button>
        ))}
      </div>

      <div className="grid gap-3">
        {shown.map((p) => (
          <motion.div key={p.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card">
            <div className="flex items-start gap-3">
              <button onClick={() => api.upvote(p.id)}
                className="flex flex-col items-center rounded-lg border border-white/10 bg-black/20 px-2 py-1.5 text-white/60 transition-colors hover:border-sanjeevani-400/40 hover:text-sanjeevani-300">
                <ArrowBigUp className="h-4 w-4" />
                <span className="text-xs font-semibold tabular-nums">{p.upvotes}</span>
              </button>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cls('pill capitalize', TAGS[p.tag])}>{p.tag}</span>
                  <h3 className="font-semibold text-white">{p.title}</h3>
                </div>
                <p className="mt-1 text-sm text-emerald-50/65">{p.body}</p>
                <div className="mt-2 flex items-center gap-3 text-[11px] text-white/45">
                  <span className="font-medium text-emerald-50/70">{p.author}</span>
                  <span>· {p.role} · {p.city}</span>
                  <span>· {timeAgo(p.createdAt)}</span>
                  <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" /> {p.replies}</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
