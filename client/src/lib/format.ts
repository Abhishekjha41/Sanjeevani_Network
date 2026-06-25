import type { Severity } from '../types';

export function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export const severityColor: Record<string, string> = {
  critical: 'bg-red-500/15 text-red-300 border-red-500/30',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low: 'bg-sanjeevani-500/15 text-sanjeevani-200 border-sanjeevani-500/30'
};

export const severityDot: Record<Severity, string> = {
  critical: 'bg-red-400',
  high: 'bg-orange-400',
  medium: 'bg-amber-400',
  low: 'bg-sanjeevani-400'
};

export const riskColor: Record<string, string> = {
  high: 'text-red-300',
  medium: 'text-amber-300',
  low: 'text-sanjeevani-300'
};

export const facilityMeta: Record<string, { label: string; color: string; emoji: string }> = {
  hospital: { label: 'Hospital', color: '#5fcf9d', emoji: '\u{1F3E5}' },
  blood_bank: { label: 'Blood Bank', color: '#f87171', emoji: '\u{1FA78}' },
  ngo: { label: 'NGO', color: '#60a5fa', emoji: '\u{1F91D}' }
};

export function cls(...xs: (string | false | undefined | null)[]): string {
  return xs.filter(Boolean).join(' ');
}
