import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../src/api.js';
import { useAuth } from '../src/auth.jsx';
import { useLang } from './lang.jsx';
import { Choice, Field, METHODS, Problem, Sheet, money, newId, prettyPhone, today, toPaise, useDates, useProblem } from './ui.jsx';
import VisitForm from './VisitForm.jsx';
import DetailsForm from './DetailsForm.jsx';
import CaseSheets from './CaseSheet.jsx';
import Papers from './Papers.jsx';

function PaymentForm({ patient, done }) {
  const { t } = useLang();
  const say = useProblem();
  const requestId = useRef(newId());
  const [f, setF] = useState({ amount: patient.dueInPaise > 0 ? String(patient.dueInPaise / 100) : '', method: '', particulars: '', date: today() });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  async function save(e) {
    e.preventDefault();
    if (!f.method) { setProblem(t('Choose how the money was paid.', 'पैसा कैसे दिया, चुनें।')); return; }
    setBusy(true); setProblem('');
    try {
      await api.post(`/desk/patients/${patient._id}/receipts`, { amountInPaise: toPaise(f.amount), method: f.method, particulars: f.particulars, date: f.date, requestId: requestId.current });
      done();
    } catch (err) { setProblem(say(err)); setBusy(false); }
  }
  return (
    <form className="form" onSubmit={save}>
      <Field label={t('Amount received (₹)', 'मिली रकम (₹)')}><input autoFocus inputMode="decimal" className="big" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
      <Choice label={t('Paid by', 'भुगतान का तरीका')} value={f.method} onChange={(method) => setF({ ...f, method })} options={METHODS.map(([id, en, hi]) => [id, t(en, hi)])} />
      <Field label={t('For', 'किसके लिए')}><input value={f.particulars} onChange={(e) => setF({ ...f, particulars: e.target.value })} /></Field>
      <Field label={t('Date', 'तारीख')}><input type="date" required max={today()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      <Problem>{problem}</Problem>
      <button className="button" disabled={busy || !toPaise(f.amount)}>{busy ? t('Saving…', 'सेव हो रहा है…') : t('Save payment', 'भुगतान सेव करें')}</button>
    </form>
  );
}

function RemoveForm({ url, done }) {
  const { t } = useLang();
  const say = useProblem();
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState('');
  return (
    <form className="form" onSubmit={async (e) => { e.preventDefault(); try { await api.post(url, { reason }); done(); } catch (err) { setProblem(say(err)); } }}>
      <p>{t('The entry stays in the file with a line through it, and stops counting in the balance.', 'एंट्री कटी हुई दिखेगी और हिसाब में नहीं गिनी जाएगी।')}</p>
      <Field label={t('Why?', 'क्यों?')}><input autoFocus required value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      <Problem>{problem}</Problem>
      <button className="button">{t('Strike out entry', 'एंट्री काटें')}</button>
    </form>
  );
}

const vitalNames = [['bp', 'BP', 'BP'], ['pulse', 'Pulse', 'नाड़ी'], ['weight', 'Weight', 'वज़न'], ['sugar', 'Sugar', 'शुगर']];

export default function PatientFile() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { t } = useLang();
  const { can, canAny, staff } = useAuth();
  const when = useDates();
  const say = useProblem();
  const [file, setFile] = useState(null);
  const [problem, setProblem] = useState('');
  const [sheet, setSheet] = useState(null);
  const [saved, setSaved] = useState('');
  const load = useCallback(() => api.get(`/desk/patients/${id}`).then((d) => { setFile(d); setProblem(''); return d; }).catch((e) => setProblem(say(e))), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setFile(null);
    load().then((d) => { const b = d?.bookings.find((x) => x._id === params.get('booking')); if (b && b.status !== 'completed') setSheet({ kind: 'visit', booking: b }); });
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!saved) return undefined; const x = setTimeout(() => setSaved(''), 3500); return () => clearTimeout(x); }, [saved]);

  if (!file) return problem ? <Problem>{problem}</Problem> : <p className="wait">{t('Opening file…', 'फ़ाइल खुल रही है…')}</p>;
  const { patient: p } = file;
  const desk = canAny('bookings.create', 'bookings.manage', 'cases.manage', 'intake.read');
  const seesMoney = p.dueInPaise !== undefined;
  const senior = canAny('cases.manage', 'bookings.manage');
  const tab = params.get('tab') || 'visits';
  const tabs = [['visits', t('Visits', 'विज़िट'), file.visits.filter((v) => !v.removed?.at).length], ['sheet', t('Case sheet', 'केस शीट'), file.caseSheets.length], seesMoney && ['money', t('Payments', 'भुगतान')], desk && ['papers', t('Papers', 'काग़ज़'), file.papers.length]].filter(Boolean);
  const finish = (message) => () => { setSheet(null); setSaved(message); load(); };
  const mayChange = (v) => senior || (String(v.createdBy?.staffId) === String(staff._id) && Date.now() - Date.parse(v.createdAt) < 864e5);
  const digits = p.phone.replace(/\D/g, '');
  const upcoming = file.bookings.filter((b) => ['confirmed', 'partiallyPaid', 'pendingPayment'].includes(b.status));

  return (
    <article className="file">
      <Link to="/" className="plain back">{t('All patients', 'सभी मरीज़')}</Link>
      <header className="file-head">
        <div>
          <h1>{p.name}</h1>
          <p>{[p.fileNo, p.paperFileNo && t(`old file ${p.paperFileNo}`, `पुरानी फ़ाइल ${p.paperFileNo}`), p.age && t(`${p.age} years`, `${p.age} साल`), p.gender && t(p.gender, { Female: 'महिला', Male: 'पुरुष' }[p.gender] || p.gender), p.address].filter(Boolean).join(', ')}</p>
          <p className="contact">
            {p.phone && <a href={`tel:${p.phone}`}>{prettyPhone(p.phone)}</a>}
            {digits && <a href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer">WhatsApp</a>}
            {desk && <button type="button" onClick={() => setSheet({ kind: 'details' })}>{t('Edit details', 'जानकारी बदलें')}</button>}
            <button type="button" onClick={() => print()}>{t('Print', 'प्रिंट')}</button>
          </p>
        </div>
        {seesMoney && <p className={`balance ${p.dueInPaise > 0 ? 'owes' : ''}`}><span>{p.dueInPaise > 0 ? t('Due', 'बाकी') : p.dueInPaise < 0 ? t('Paid in advance', 'एडवांस') : t('Nothing due', 'कुछ बाकी नहीं')}</span>{p.dueInPaise !== 0 && <b>{money(Math.abs(p.dueInPaise))}</b>}</p>}
      </header>
      {p.alert && <p className="alert"><b>{t('Warning', 'चेतावनी')}</b> {p.alert}</p>}
      <div className="actions">
        <button type="button" className="button" onClick={() => setSheet({ kind: 'visit' })}>{t('Add visit', 'विज़िट जोड़ें')}</button>
        {can('payments.collect') && <button type="button" className="button quiet" onClick={() => setSheet({ kind: 'payment' })}>{t('Take payment', 'भुगतान लें')}</button>}
      </div>
      <Problem>{problem}</Problem>
      <div className="tabs" role="tablist">{tabs.map(([key, text, n]) => <button type="button" role="tab" key={key} aria-selected={tab === key} onClick={() => setParams({ tab: key }, { replace: true })}>{text}{n > 0 && <small>{n}</small>}</button>)}</div>

      {tab === 'visits' && (
        <ol className="visits">
          {upcoming.map((b) => (
            <li key={b._id} className="coming"><h3>{when(b.date)}, {b.startTime}</h3><p>{t('Appointment', 'अपॉइंटमेंट')}: {b.name}</p>{b.date <= today() && <button type="button" className="button quiet" onClick={() => setSheet({ kind: 'visit', booking: b })}>{t('Patient has come', 'मरीज़ आ गए')}</button>}</li>
          ))}
          {file.visits.map((v) => (
            <li key={v._id} className={v.removed?.at ? 'struck' : ''}>
              <h3>{when(v.date)}{v.chargeInPaise > 0 && <span>{money(v.chargeInPaise)}</span>}</h3>
              {v.treatments.length > 0 && <p className="did">{v.treatments.map((x) => x.name).join(', ')}</p>}
              {v.vitals && vitalNames.some(([k]) => v.vitals[k]) && <p className="vitals">{vitalNames.filter(([k]) => v.vitals[k]).map(([k, en, hi]) => <span key={k}>{t(en, hi)} <b>{v.vitals[k]}</b></span>)}</p>}
              {v.notes && <p className="note">{v.notes}</p>}
              {v.nextVisitDate && <p>{t('Come back', 'दोबारा आएँ')}: {when(v.nextVisitDate)}</p>}
              <p className="fine">{v.seenBy && `${t('Seen by', 'देखा')} ${v.seenBy}. `}{t('Written by', 'लिखा')} {v.createdBy?.name}{v.editedBy?.name && `, ${t('changed by', 'बदला')} ${v.editedBy.name}`}{v.removed?.at && `. ${t('Struck out by', 'काटा')} ${v.removed.name}: ${v.removed.reason}`}</p>
              {!v.removed?.at && mayChange(v) && <p className="contact"><button type="button" onClick={() => setSheet({ kind: 'visit', visit: v })}>{t('Change', 'बदलें')}</button><button type="button" onClick={() => setSheet({ kind: 'remove', url: `/desk/visits/${v._id}/remove` })}>{t('Strike out', 'काटें')}</button></p>}
            </li>
          ))}
          {file.bookings.filter((b) => b.status === 'completed' && !file.visits.some((v) => v.bookingId === b._id)).map((b) => <li key={b._id}><h3>{when(b.date)}</h3><p className="did">{b.name}</p><p className="fine">{t('From an appointment', 'अपॉइंटमेंट से')}, {b.reference}</p></li>)}
          {!file.visits.length && !file.bookings.length && <p className="empty">{t('No visits yet. Tap “Add visit” when the patient is seen.', 'अभी कोई विज़िट नहीं। मरीज़ को देखने पर “विज़िट जोड़ें” दबाएँ।')}</p>}
        </ol>
      )}
      {tab === 'sheet' && <CaseSheets file={file} changed={load} />}
      {tab === 'papers' && desk && <Papers file={file} changed={load} />}
      {tab === 'money' && seesMoney && (
        <div className="ledger">
          <section>
            <h2>{t('Received', 'मिला')}</h2>
            {file.receipts.map((r) => (
              <div key={r._id} className={`entry ${r.removed?.at ? 'struck' : ''}`}>
                <span><b>{money(r.amountInPaise)}</b> {t(...METHODS.find(([m]) => m === r.method).slice(1))}<small>{when(r.date)}{r.particulars && `, ${r.particulars}`}. {t('Taken by', 'लिया')} {r.createdBy?.name}{r.removed?.at && `. ${t('Struck out by', 'काटा')} ${r.removed.name}: ${r.removed.reason}`}</small></span>
                {!r.removed?.at && can('payments.collect') && <button type="button" className="plain" onClick={() => setSheet({ kind: 'remove', url: `/desk/receipts/${r._id}/remove` })}>{t('Strike out', 'काटें')}</button>}
              </div>
            ))}
            {!file.receipts.length && <p className="empty">{t('No payments yet.', 'अभी कोई भुगतान नहीं।')}</p>}
          </section>
          <section>
            <h2>{t('Charged', 'शुल्क')}</h2>
            {p.openingDueInPaise > 0 && <div className="entry"><span><b>{money(p.openingDueInPaise)}</b><small>{t('Due from the old paper file', 'पुरानी फ़ाइल का बाकी')}</small></span></div>}
            {file.visits.filter((v) => v.chargeInPaise > 0 && !v.removed?.at).map((v) => <div key={v._id} className="entry"><span><b>{money(v.chargeInPaise)}</b><small>{when(v.date)}, {v.treatments.map((x) => x.name).join(', ')}</small></span></div>)}
            {file.bookings.filter((b) => ['partiallyPaid', 'confirmed', 'completed'].includes(b.status) && b.totalInPaise > 0).map((b) => <div key={b._id} className="entry"><span><b>{money(b.balanceInPaise)}</b><small>{when(b.date)}, {b.name}. {t(`Unpaid part of ${money(b.totalInPaise)} appointment`, `${money(b.totalInPaise)} के अपॉइंटमेंट का बाकी`)}</small></span></div>)}
          </section>
        </div>
      )}

      {saved && <p className="saved" role="status">{saved}</p>}
      {sheet?.kind === 'visit' && <Sheet title={sheet.visit ? t('Change visit', 'विज़िट बदलें') : p.name} close={() => setSheet(null)}><VisitForm patientId={p._id} visit={sheet.visit} booking={sheet.booking} done={finish(t('Visit saved', 'विज़िट सेव हो गई'))} /></Sheet>}
      {sheet?.kind === 'payment' && <Sheet title={t('Take payment', 'भुगतान लें')} close={() => setSheet(null)}><PaymentForm patient={p} done={finish(t('Payment saved', 'भुगतान सेव हो गया'))} /></Sheet>}
      {sheet?.kind === 'details' && <Sheet title={t('Edit details', 'जानकारी बदलें')} close={() => setSheet(null)}><DetailsForm patient={p} done={finish(t('Details saved', 'जानकारी सेव हो गई'))} /></Sheet>}
      {sheet?.kind === 'remove' && <Sheet title={t('Strike out entry', 'एंट्री काटें')} close={() => setSheet(null)}><RemoveForm url={sheet.url} done={finish(t('Entry struck out', 'एंट्री काट दी गई'))} /></Sheet>}
    </article>
  );
}
