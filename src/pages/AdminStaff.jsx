import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api.js';
import { c, font, s } from '../theme.js';
import { Spinner, Toast, Modal } from '../components/ui.jsx';
import PhoneInput from '../components/PhoneInput.jsx';
import { toE164, toLocalDigits, isValidIndianMobile } from '../utils/phone.js';

// Module catalogue — any of these can be granted independently to any staff.
const MODULES = [
  { key: 'bookings.read', label: 'Bookings calendar', group: 'Front desk' },
  { key: 'bookings.create', label: 'Walk-in booking', group: 'Front desk' },
  { key: 'bookings.manage', label: 'Manage bookings', group: 'Front desk' },
  { key: 'intake.read', label: 'View intake form results', group: 'Forms' },
  { key: 'intake.export', label: 'Export intake data (Excel)', group: 'Forms' },
  { key: 'cases.manage', label: 'Edit case sheets / clinical', group: 'Forms' },
  { key: 'yoga.read', label: 'View yoga registrations', group: 'Forms' },
  { key: 'yoga.export', label: 'Export yoga data (Excel)', group: 'Forms' },
  { key: 'services.manage', label: 'Services & pricing', group: 'Admin' },
  { key: 'staff.manage', label: 'Staff & permissions', group: 'Admin' },
  { key: 'payments.collect', label: 'Collect payments', group: 'Payments' },
  { key: 'payments.link', label: 'Send payment links', group: 'Payments' },
  { key: 'invoices.read', label: 'Invoices & payments', group: 'Payments' },
  { key: 'schedule.own', label: 'My schedule (own)', group: 'Therapist' },
  { key: 'reports.read', label: 'Reports & KPIs', group: 'Admin' },
];

const ROLE_PRESETS = {
  Doctor: {
    role: 'Doctor',
    grantedModules: ['cases.manage', 'intake.read', 'intake.export', 'bookings.read', 'schedule.own', 'invoices.read'],
    isTherapist: true,
  },
  Receptionist: {
    role: 'Receptionist',
    grantedModules: ['bookings.read', 'bookings.create', 'bookings.manage', 'payments.collect', 'payments.link', 'yoga.read', 'yoga.export'],
    isTherapist: false,
  },
  Therapist: {
    role: 'Therapist',
    grantedModules: ['schedule.own', 'bookings.read'],
    isTherapist: true,
  },
  Admin: {
    role: 'Admin / Owner',
    grantedModules: MODULES.map((m) => m.key),
    isTherapist: false,
  },
};

function emptyDraft() {
  return {
    name: '',
    email: '',
    phone: '',
    role: '',
    grantedModules: [],
    isTherapist: false,
    active: true,
  };
}

function draftFromStaff(st) {
  if (!st) return emptyDraft();
  return {
    name: st.name || '',
    email: st.email || '',
    phone: toLocalDigits(st.phone || ''),
    role: st.role || 'Staff',
    grantedModules: [...(st.grantedModules || [])],
    isTherapist: Boolean(st.isTherapist),
    active: st.active !== false,
  };
}

export default function AdminStaff() {
  const [staff, setStaff] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(emptyDraft());
  const [toast, setToast] = useState(null);
  const [inviting, setInviting] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => staff?.find((st) => st._id === selectedId) || null,
    [staff, selectedId]
  );

  const dirty = useMemo(() => {
    if (!selected) return false;
    const base = draftFromStaff(selected);
    return (
      draft.name.trim() !== base.name.trim() ||
      draft.email.trim().toLowerCase() !== base.email.trim().toLowerCase() ||
      toLocalDigits(draft.phone) !== base.phone ||
      draft.role.trim() !== base.role.trim() ||
      Boolean(draft.isTherapist) !== Boolean(base.isTherapist) ||
      Boolean(draft.active) !== Boolean(base.active) ||
      draft.grantedModules.slice().sort().join('|') !== base.grantedModules.slice().sort().join('|')
    );
  }, [draft, selected]);

  const load = () =>
    api.get('/admin/staff').then((d) => {
      setStaff(d.staff);
      setSelectedId((prev) => {
        const nextId = d.staff.find((s2) => s2._id === prev)?._id || d.staff[0]?._id || null;
        const next = d.staff.find((s2) => s2._id === nextId);
        setDraft(draftFromStaff(next));
        return nextId;
      });
    });

  useEffect(() => {
    load().catch((e) => setToast({ tone: 'error', msg: e.message }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function selectStaff(st) {
    if (dirty && !window.confirm('Discard unsaved changes for this person?')) return;
    setSelectedId(st._id);
    setDraft(draftFromStaff(st));
  }

  function toggleModule(key) {
    setDraft((prev) => {
      const has = prev.grantedModules.includes(key);
      return {
        ...prev,
        grantedModules: has
          ? prev.grantedModules.filter((k) => k !== key)
          : [...prev.grantedModules, key],
      };
    });
  }

  async function save() {
    if (!selected) return;
    if (!draft.name.trim()) {
      setToast({ tone: 'error', msg: 'Name is required.' });
      return;
    }
    if (!draft.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setToast({ tone: 'error', msg: 'Enter a valid email.' });
      return;
    }
    if (!isValidIndianMobile(draft.phone)) {
      setToast({ tone: 'error', msg: 'Enter a valid 10-digit mobile number.' });
      return;
    }

    setBusy(true);
    try {
      const res = await api.patch(`/admin/staff/${selected._id}`, {
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone: toE164(draft.phone),
        role: draft.role.trim() || 'Staff',
        grantedModules: draft.grantedModules,
        isTherapist: draft.isTherapist,
        active: draft.active,
      });
      setStaff((list) => list.map((x) => (x._id === res.staff._id ? res.staff : x)));
      setDraft(draftFromStaff(res.staff));
      setToast({ tone: 'info', msg: 'Staff details & access saved.' });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'last_admin') {
        setToast({ tone: 'error', msg: 'You cannot remove the last remaining admin.' });
      } else {
        setToast({ tone: 'error', msg: e.message });
      }
    } finally {
      setBusy(false);
    }
  }

  if (!staff) return <Spinner center />;

  const groups = [...new Set(MODULES.map((m) => m.group))];

  return (
    <div style={s.page} className="ah-fade">
      {toast && (
        <Toast tone={toast.tone} onClose={() => setToast(null)}>
          {toast.msg}
        </Toast>
      )}
      {inviting && (
        <InviteModal
          onClose={() => setInviting(false)}
          onDone={() => {
            setInviting(false);
            load();
          }}
        />
      )}

      <div style={{ marginBottom: 18 }}>
        <div style={s.eyebrow}>TEAM ACCESS</div>
        <h1 style={{ ...s.h1, fontSize: 26 }}>Staff & permissions</h1>
        <p style={{ margin: '6px 0 0', color: c.muted, fontSize: 13.5, maxWidth: 560 }}>
          Edit name, email, mobile, and grant any module — including intake results and yoga registrations.
        </p>
      </div>

      <div className="ah-staff-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 320px) 1fr', gap: 20, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={s.sectionLabel}>TEAM · {staff.length}</div>
            <button type="button" onClick={() => setInviting(true)} style={{ ...s.btnGhost, padding: '8px 12px', fontSize: 13 }}>
              ＋ Invite
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {staff.map((st) => {
              const active = selectedId === st._id;
              return (
                <button
                  key={st._id}
                  type="button"
                  onClick={() => selectStaff(st)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '13px 14px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: active ? c.greenSoft : '#fff',
                    border: `1px solid ${active ? c.teal : c.border}`,
                    color: 'inherit',
                    font: 'inherit',
                  }}
                >
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: c.teal, color: c.ivory, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, flexShrink: 0 }}>
                    {st.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{st.name}</div>
                    <div style={{ fontSize: 12, color: c.muted, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {st.role} · {st.phone}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: c.mutedWarm }}>{st.grantedModules.length}</div>
                </button>
              );
            })}
          </div>
        </div>

        {selected && (
          <div style={s.cardBox}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <div style={{ fontFamily: font.serif, fontSize: 22 }}>{draft.name || selected.name}</div>
                <div style={{ fontSize: 12.5, color: c.muted, marginTop: 2 }}>Edit contact details and module access</div>
              </div>
              <button
                type="button"
                onClick={save}
                disabled={busy || !dirty}
                style={{ ...s.btnPrimary, opacity: busy || !dirty ? 0.5 : 1 }}
              >
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
              <label style={s.label}>
                Name
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  style={s.input}
                  autoComplete="name"
                />
              </label>
              <label style={s.label}>
                Role
                <input
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  style={s.input}
                  placeholder="Admin / Doctor / Receptionist"
                />
              </label>
              <label style={s.label}>
                Email
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  style={s.input}
                  autoComplete="email"
                />
              </label>
              <label style={s.label}>
                Mobile number
                <PhoneInput
                  value={draft.phone}
                  onChange={(digits) => setDraft({ ...draft, phone: digits })}
                />
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, isTherapist: !draft.isTherapist })}
                style={{
                  ...s.btnGhost,
                  background: draft.isTherapist ? c.greenSoft : '#fff',
                  borderColor: draft.isTherapist ? c.teal : c.line,
                }}
              >
                {draft.isTherapist ? '✓ Therapist' : 'Mark as therapist'}
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, active: !draft.active })}
                style={{
                  ...s.btnGhost,
                  background: draft.active ? c.greenSoft : '#fff',
                  borderColor: draft.active ? c.teal : c.line,
                }}
              >
                {draft.active ? '✓ Active' : 'Inactive'}
              </button>
            </div>

            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Modules this person can access</div>
            <div style={{ fontSize: 12, color: c.muted, marginBottom: 12, lineHeight: 1.5 }}>
              Tick any combination. New form modules (intake / yoga) can be given without full doctor access.
            </div>

            {groups.map((group) => (
              <div key={group} style={{ marginBottom: 14 }}>
                <div style={{ ...s.sectionLabel, marginBottom: 8 }}>{group.toUpperCase()}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
                  {MODULES.filter((m) => m.group === group).map((m) => {
                    const on = draft.grantedModules.includes(m.key);
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => toggleModule(m.key)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '12px 13px',
                          borderRadius: 11,
                          cursor: 'pointer',
                          textAlign: 'left',
                          background: on ? c.greenSoft : '#fff',
                          border: `1px solid ${on ? c.teal : c.line}`,
                          color: 'inherit',
                          font: 'inherit',
                        }}
                      >
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 6,
                            border: `1.5px solid ${on ? c.teal : c.line}`,
                            background: on ? c.teal : 'transparent',
                            color: '#fff',
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {on ? '✓' : ''}
                        </div>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{m.label}</div>
                          <div style={{ fontSize: 11, color: c.mutedWarm }}>{m.key}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 860px) {
          .ah-staff-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

function InviteModal({ onClose, onDone }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'Doctor' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const preset = ROLE_PRESETS[form.role];

  async function submit() {
    if (!isValidIndianMobile(form.phone)) {
      setErr('Enter a valid 10-digit mobile number.');
      return;
    }
    try {
      setBusy(true);
      const modules = preset?.grantedModules || ['bookings.read'];
      await api.post('/admin/staff/invite', {
        name: form.name,
        email: form.email,
        role: preset?.role || form.role,
        phone: toE164(form.phone),
        grantedModules: modules,
        isTherapist: preset?.isTherapist || false,
      });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} width={460}>
      <div style={{ fontFamily: font.serif, fontSize: 20, marginBottom: 4 }}>Invite a team member</div>
      <div style={{ fontSize: 12.5, color: c.muted, marginBottom: 16 }}>
        They sign in with their registered mobile via OTP. You can change email, phone, and modules anytime after.
      </div>
      {err && <div style={{ fontSize: 12.5, color: c.dangerText, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={s.label}>Name<input value={form.name} onChange={set('name')} style={s.input} /></label>
        <label style={s.label}>Email<input value={form.email} onChange={set('email')} placeholder="name@email.com" style={s.input} /></label>
        <label style={s.label}>
          Mobile number
          <PhoneInput value={form.phone} onChange={(digits) => setForm({ ...form, phone: digits })} />
        </label>
        <label style={s.label}>
          Role preset
          <select value={form.role} onChange={set('role')} style={s.input}>
            <option value="Doctor">Doctor</option>
            <option value="Receptionist">Receptionist</option>
            <option value="Therapist">Therapist</option>
            <option value="Admin">Admin / Owner</option>
          </select>
        </label>
        {preset && (
          <div style={{ fontSize: 12, color: c.muted, lineHeight: 1.45, background: c.greenSoft, border: `1px solid ${c.greenBorder}`, borderRadius: 9, padding: '10px 12px' }}>
            Preset modules: {preset.grantedModules.map((k) => MODULES.find((m) => m.key === k)?.label || k).join(' · ')}. Tweak after inviting.
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
        <button type="button" onClick={onClose} style={s.btnGhost}>Cancel</button>
        <button
          type="button"
          onClick={submit}
          disabled={busy || !form.name || !form.email || !isValidIndianMobile(form.phone)}
          style={{ ...s.btnPrimary, opacity: busy || !form.name || !form.email || !isValidIndianMobile(form.phone) ? 0.5 : 1 }}
        >
          Add staff
        </button>
      </div>
    </Modal>
  );
}
