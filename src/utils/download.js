import { getToken } from '../api.js';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/** Download a protected CSV/Excel export from the API. */
export async function downloadAdminFile(pathWithQuery, fallbackName = 'export.csv') {
  const token = getToken();
  const res = await fetch(`${API_BASE}/v1${pathWithQuery}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const data = await res.json();
      message = data?.error?.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message || 'Download failed.');
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') || '';
  const match = /filename="([^"]+)"/i.exec(cd);
  const filename = match?.[1] || fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
