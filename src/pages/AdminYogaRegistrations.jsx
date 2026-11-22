import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { c, font, s } from '../theme.js';
import { Spinner, Toast } from '../components/ui.jsx';
import { DATE_PRESETS, rangeForPreset } from '../utils/datePresets.js';
import { downloadAdminFile } from '../utils/download.js';

const GENDER_LABEL = {
  female: 'Female',
  male: 'Male',
  other: 'Other',
  prefer_not_to_say: 'Prefer not to say',
};

const SLOT_LABEL = {
  '7-8am': '7–8 am',
  '8-9am': '8–9 am',
  '4-5pm': '4–5 pm',
};

function formatWhen(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminYogaRegistrations() {
  const { id } = useParams();
  if (id) return <YogaDetail id={id} />;
  return <YogaList />;
}

function YogaList() {
  const { can } = useAuth();
  const canExport = can('yoga.export');
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [preset, setPreset] = useState('30d');
  const [from, setFrom] = useState(() => rangeForPreset('30d').from);
  const [to, setTo] = useState(() => rangeForPreset('30d').to);
  const [toast, setToast] = useState(null);
  const [busyExport, setBusyExport] = useState(false);

  const load = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    api
      .get(`/admin/yoga-registrations?${params}`)
      .then((d) => setRows(d.registrations || []))
      .catch((e) => setToast({ tone: 'error', msg: e.message }));
  };

  useEffect(() => {
    load();
  }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  function applyPreset(id) {
    setPreset(id);
    const range = rangeForPreset(id);
    if (range) {
      setFrom(range.from);
      setTo(range.to);
    }
  }

  async function exportExcel() {
    if (!canExport) return;
    setBusyExport(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      await downloadAdminFile(`/admin/yoga-registrations/export?${params}`, 'yoga-registrations.csv');
      setToast({ tone: 'info', msg: 'Excel download started.' });
    } catch (e) {
      setToast({ tone: 'error', msg: e.message });
    } finally {
      setBusyExport(false);
    }
  }

  return (
    <div style={s.page} className="ah-fade">
      {toast && (
        <Toast tone={toast.tone} onClose={() => setToast(null)}>
          {toast.msg}
        </Toast>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 18,
        }}
      >
        <div>
          <div style={s.eyebrow}>YOGA</div>
          <h1 style={{ ...s.h1, fontSize: 26 }}>Registrations</h1>
          <p style={{ margin: '6px 0 0', color: c.muted, fontSize: 13.5, maxWidth: 460 }}>
            Open any response for a full view. Filter by date and export when permitted.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link
            to="/yogaregistration"
            target="_blank"
            rel="noreferrer"
            style={{ ...s.btnGhost, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
          >
            Open form
          </Link>
          {canExport && (
            <button type="button" onClick={exportExcel} disabled={busyExport} style={s.btnPrimary}>
              {busyExport ? 'Preparing…' : 'Download Excel'}
            </button>
          )}
        </div>
      </div>

      <div className="ah-filter-bar">
        <div className="ah-preset-row">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`ah-preset${preset === p.id ? ' is-on' : ''}`}
              onClick={() => applyPreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="ah-date-row">
          <label>
            From
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setPreset('custom');
                setFrom(e.target.value);
              }}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setPreset('custom');
                setTo(e.target.value);
              }}
            />
          </label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search name, WhatsApp, email"
            style={{ ...s.input, marginTop: 0, flex: 1, minWidth: 180 }}
          />
          <button type="button" onClick={load} style={s.btnGhost}>
            Apply
          </button>
        </div>
        {!canExport && (
          <p style={{ margin: '8px 0 0', fontSize: 12, color: c.muted }}>
            Excel download needs the <strong>Export yoga data</strong> module.
          </p>
        )}
      </div>

      {!rows ? (
        <Spinner center />
      ) : rows.length === 0 ? (
        <div style={{ ...s.cardBox, textAlign: 'center', padding: 40, color: c.muted }}>
          No registrations in this date range.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12.5, color: c.muted, marginBottom: 4 }}>{rows.length} result{rows.length === 1 ? '' : 's'}</div>
          {rows.map((row) => (
            <button
              key={row._id}
              type="button"
              onClick={() => navigate(`/admin/yoga-registrations/${row._id}`)}
              style={{
                padding: '14px 16px',
                borderRadius: 12,
                border: `1px solid ${c.border}`,
                background: '#fff',
                textAlign: 'left',
                cursor: 'pointer',
                color: 'inherit',
                font: 'inherit',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{row.name}</div>
                  <div style={{ fontSize: 12.5, color: c.muted, marginTop: 3 }}>
                    {row.whatsapp} · {row.email}
                  </div>
                </div>
                <span style={{ fontSize: 11, color: c.muted }}>{formatWhen(row.createdAt)}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {(row.slots || []).map((slot) => (
                  <span
                    key={slot}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '4px 8px',
                      borderRadius: 999,
                      background: c.greenSoft,
                      border: `1px solid ${c.greenBorder}`,
                      color: c.greenText,
                    }}
                  >
                    {SLOT_LABEL[slot] || slot}
                  </span>
                ))}
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '4px 8px',
                    borderRadius: 999,
                    background: c.amberBg,
                    border: `1px solid ${c.amberBorder}`,
                    color: c.amberText,
                  }}
                >
                  {GENDER_LABEL[row.gender] || row.gender}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function YogaDetail({ id }) {
  const navigate = useNavigate();
  const [row, setRow] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api
      .get(`/admin/yoga-registrations/${id}`)
      .then((d) => setRow(d.registration))
      .catch((e) => setToast({ tone: 'error', msg: e.message }));
  }, [id]);

  if (!row && !toast) return <Spinner center />;

  return (
    <div style={{ ...s.page, maxWidth: 720 }} className="ah-fade">
      {toast && (
        <Toast tone={toast.tone} onClose={() => setToast(null)}>
          {toast.msg}
        </Toast>
      )}
      <button type="button" onClick={() => navigate('/admin/yoga-registrations')} style={{ ...s.btnGhost, marginBottom: 14 }}>
        ← All registrations
      </button>
      {row && (
        <div style={s.cardBox}>
          <div style={s.eyebrow}>YOGA REGISTRATION</div>
          <h1 style={{ ...s.h1, fontSize: 28, marginTop: 6 }}>{row.name}</h1>
          <p style={{ margin: '6px 0 18px', color: c.muted, fontSize: 13 }}>Submitted {formatWhen(row.createdAt)}</p>

          <div style={{ display: 'grid', gap: 14 }}>
            <Detail label="WhatsApp" value={row.whatsapp} />
            <Detail label="Email" value={row.email} />
            <Detail label="Gender" value={GENDER_LABEL[row.gender] || row.gender} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', color: c.mutedWarm, textTransform: 'uppercase' }}>
                Preferred slots
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {(row.slots || []).map((slot) => (
                  <span
                    key={slot}
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: c.greenSoft,
                      border: `1px solid ${c.greenBorder}`,
                      color: c.greenText,
                    }}
                  >
                    {SLOT_LABEL[slot] || slot}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 22, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href={`https://wa.me/${String(row.whatsapp || '').replace(/\D/g, '')}`} target="_blank" rel="noreferrer" style={{ ...s.btnPrimary, textDecoration: 'none' }}>
              WhatsApp
            </a>
            <a href={`mailto:${row.email}`} style={{ ...s.btnGhost, textDecoration: 'none' }}>
              Email
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', color: c.mutedWarm, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: 15, marginTop: 4, fontFamily: font.sans }}>{value || '—'}</div>
    </div>
  );
}
