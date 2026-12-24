import React, { useEffect, useRef, useState } from 'react';
import { api } from '../src/api.js';
import { useAuth } from '../src/auth.jsx';
import { useLang } from './lang.jsx';
import { Choice, Field, METHODS, Problem, addDays, money, newId, today, toPaise, useProblem } from './ui.jsx';

let known; // treatments rarely change, so they are asked for once
const loadTreatments = () => (known ||= api.get('/desk/treatments').then((d) => d.treatments).catch((e) => { known = null; throw e; }));

/** One visit: what was done, a short note, and the money. */
export default function VisitForm({ patientId, visit, booking, done }) {
  const { t } = useLang();
  const { can, staff } = useAuth();
  const say = useProblem();
  const requestId = useRef(newId());
  const cash = can('payments.collect');
  const [list, setList] = useState([]);
  const [picked, setPicked] = useState(() => (visit?.treatments || []).map((x) => x.serviceId).filter(Boolean));
  const [f, setF] = useState({
    date: visit?.date || today(), notes: visit?.notes || '', seenBy: visit?.seenBy ?? (cash ? '' : staff.name), next: visit?.nextVisitDate || '',
    bp: '', pulse: '', weight: '', sugar: '', ...visit?.vitals, charge: visit ? String((visit.chargeInPaise || 0) / 100) : null, paid: '', method: '',
  });
  const [vitals, setVitals] = useState(Boolean(visit?.vitals && Object.keys(visit.vitals).length));
  const [packages, setPackages] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const set = (key) => (e) => setF((old) => ({ ...old, [key]: e?.target ? e.target.value : e }));

  useEffect(() => {
    loadTreatments().then((rows) => {
      setList(rows);
      const match = booking && rows.find((s) => s.name === booking.name);
      if (match) setPicked([match._id]);
    }).catch((e) => setProblem(say(e)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const usual = picked.reduce((n, id) => n + (list.find((s) => s._id === id)?.priceInPaise || 0), 0);
  const charge = f.charge === null ? usual : toPaise(f.charge);
  const billed = booking || visit?.bookingId;
  const toggle = (id) => {
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    if (f.charge !== null) setF({ ...f, charge: null });
  };

  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const paid = toPaise(f.paid);
    if (paid && !f.method) { setProblem(t('Choose how the money was paid.', 'पैसा कैसे दिया, चुनें।')); return; }
    setBusy(true); setProblem('');
    const body = {
      date: f.date, serviceIds: picked, notes: f.notes, seenBy: f.seenBy, nextVisitDate: f.next, vitals: { bp: f.bp, pulse: f.pulse, weight: f.weight, sugar: f.sugar },
      ...(cash && !billed ? { chargeInPaise: charge } : {}),
    };
    try {
      if (visit) await api.patch(`/desk/visits/${visit._id}`, body);
      else await api.post(`/desk/patients/${patientId}/visits`, { ...body, requestId: requestId.current, ...(booking ? { bookingId: booking._id } : {}), ...(paid ? { received: { amountInPaise: paid, method: f.method } } : {}) });
      done();
    } catch (err) { setProblem(say(err)); setBusy(false); }
  }

  const chips = (kind) => list.filter((s) => s.kind === kind || picked.includes(s._id) && kind === 'service').map((s) => (
    <button type="button" key={s._id} aria-pressed={picked.includes(s._id)} onClick={() => toggle(s._id)}>{s.name}{cash && <small>{s.priceLabel || money(s.priceInPaise)}</small>}</button>
  ));
  const nextOptions = [[addDays(f.date, 1), t('Next day', 'अगले दिन')], [addDays(f.date, 7), t('1 week', '1 हफ़्ता')], [addDays(f.date, 15), t('15 days', '15 दिन')], [addDays(f.date, 30), t('1 month', '1 महीना')]];

  return (
    <form className="form" onSubmit={save}>
      <fieldset className="choice treatments"><legend>{t('What was done?', 'क्या उपचार हुआ?')}</legend>
        <div>{chips('service')}{packages ? chips('package') : <button type="button" className="faint" onClick={() => setPackages(true)}>{t('Packages', 'पैकेज')}</button>}</div>
      </fieldset>
      <Field label={t('Note', 'नोट')} hint={t('How they feel, advice, diet, medicines', 'तबीयत, सलाह, खान-पान, दवा')}><textarea rows="4" value={f.notes} onChange={set('notes')} /></Field>
      {vitals ? (
        <div className="four">
          <Field label={t('BP', 'BP')}><input value={f.bp} onChange={set('bp')} placeholder="120/80" /></Field>
          <Field label={t('Pulse', 'नाड़ी')}><input inputMode="numeric" value={f.pulse} onChange={set('pulse')} /></Field>
          <Field label={t('Weight, kg', 'वज़न, kg')}><input inputMode="decimal" value={f.weight} onChange={set('weight')} /></Field>
          <Field label={t('Sugar', 'शुगर')}><input inputMode="numeric" value={f.sugar} onChange={set('sugar')} /></Field>
        </div>
      ) : <button type="button" className="plain left" onClick={() => setVitals(true)}>{t('Add BP, pulse, weight or sugar', 'BP, नाड़ी, वज़न या शुगर जोड़ें')}</button>}
      {cash && !billed && (
        <div className="money-box">
          <div className="two">
            <Field label={t('Charge (₹)', 'शुल्क (₹)')}><input inputMode="decimal" value={f.charge ?? (usual ? String(usual / 100) : '')} onChange={set('charge')} /></Field>
            {!visit && <Field label={t('Received now (₹)', 'अभी मिला (₹)')}><input inputMode="decimal" value={f.paid} onChange={set('paid')} /></Field>}
          </div>
          {!visit && charge > 0 && toPaise(f.paid) !== charge && <button type="button" className="plain left" onClick={() => setF({ ...f, paid: String(charge / 100) })}>{t(`Full ${money(charge)} received`, `पूरे ${money(charge)} मिले`)}</button>}
          {!visit && toPaise(f.paid) > 0 && <Choice label={t('Paid by', 'भुगतान का तरीका')} value={f.method} onChange={set('method')} options={METHODS.map(([id, en, hi]) => [id, t(en, hi)])} />}
        </div>
      )}
      {billed && <p className="fine">{t('The charge is already on the appointment.', 'शुल्क अपॉइंटमेंट में जुड़ा है।')}</p>}
      <Choice label={t('Come back in', 'दोबारा कब आएँ')} value={f.next} onChange={set('next')} options={nextOptions} />
      <div className="three">
        <Field label={t('Or choose a day', 'या तारीख चुनें')}><input type="date" min={f.date} value={f.next} onChange={set('next')} /></Field>
        <Field label={t('Seen by', 'किसने देखा')}><input value={f.seenBy} onChange={set('seenBy')} /></Field>
        <Field label={t('Date of visit', 'विज़िट की तारीख')}><input type="date" max={today()} required value={f.date} onChange={set('date')} /></Field>
      </div>
      <Problem>{problem}</Problem>
      <button className="button sticky" disabled={busy || (!picked.length && !f.notes.trim())}>{busy ? t('Saving…', 'सेव हो रहा है…') : t('Save visit', 'विज़िट सेव करें')}</button>
    </form>
  );
}
