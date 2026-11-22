function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayYmd() {
  return ymd(new Date());
}

export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' },
];

export function rangeForPreset(id) {
  const now = new Date();
  const to = ymd(now);
  if (id === 'today') return { from: to, to };
  if (id === '7d') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { from: ymd(d), to };
  }
  if (id === '30d') {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    return { from: ymd(d), to };
  }
  if (id === 'month') {
    return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to };
  }
  if (id === 'all') return { from: '', to: '' };
  return null;
}
