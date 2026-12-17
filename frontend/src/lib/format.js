import { config } from './config';

const idr = new Intl.NumberFormat('id-ID');

export const rupiah = (n) => `Rp ${idr.format(Number(n) || 0)}`;

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export function monthLabel(month) {
  if (!month) return '';
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function thisMonth() {
  return new Date().toLocaleDateString('en-CA', { timeZone: config.appTz }).slice(0, 7);
}

export const STATUS = {
  paid: { label: 'Paid', tone: 'success' },
  unpaid: { label: 'Unpaid', tone: 'warning' },
  waiting_review: { label: 'Waiting review', tone: 'info' },
  occupied: { label: 'Occupied', tone: 'success' },
  available: { label: 'Available', tone: 'neutral' },
  active: { label: 'Active', tone: 'success' },
  moved_out: { label: 'Moved out', tone: 'neutral' },
  unassigned: { label: 'Unassigned', tone: 'neutral' },
  overdue: { label: 'Overdue', tone: 'danger' },
  no_bill: { label: 'No bill', tone: 'danger' },
};
