import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../src/api.js';
import { useAuth } from '../src/auth.jsx';
import { useLang } from './lang.jsx';
import { METHODS, Problem, Sheet, addDays, money, prettyPhone, today, useDates, useProblem } from './ui.jsx';
import DetailsForm from './DetailsForm.jsx';

export function PatientRow({ p }) {
  const { t } = useLang();
  const when = useDates();
  return (
    <Link className="row" to={`/patient/${p._id}`}>
      <span><b>{p.name}</b><small>{[p.fileNo, p.paperFileNo && t(`Old file ${p.paperFileNo}`, `पुरानी फ़ाइल ${p.paperFileNo}`), prettyPhone(p.phone), p.age && t(`${p.age} years`, `${p.age} साल`)].filter(Boolean).join(', ')}</small></span>
      <span className="row-end">{p.dueInPaise > 0 && <b className="due">{t('Due', 'बाकी')} {money(p.dueInPaise)}</b>}<small>{p.lastVisitDate ? when(p.lastVisitDate) : t('No visits yet', 'कोई विज़िट नहीं')}</small></span>
    </Link>
  );
}

function Search({ onNew }) {
  const { t } = useLang();
  const say = useProblem();
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null);
  const [problem, setProblem] = useState('');
  const latest = useRef(0);
  useEffect(() => {
    const id = ++latest.current;
    if (!q.trim()) { setFound(null); setProblem(''); return undefined; }
    const timer = setTimeout(async () => {
      try {
        const d = await api.get(`/desk/patients?q=${encodeURIComponent(q.trim())}`);
        if (id === latest.current) { setFound(d.patients); setProblem(''); }
      } catch (e) { if (id === latest.current) setProblem(say(e)); }
    }, 250);
    return () => clearTimeout(timer);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="find">
      <label htmlFor="find">{t('Find a patient', 'मरीज़ खोजें')}</label>
      <input id="find" type="search" autoComplete="off" placeholder={t('Name, mobile or file number', 'नाम, मोबाइल या फ़ाइल नंबर')} value={q} onChange={(e) => setQ(e.target.value)} />
      <Problem>{problem}</Problem>
      {found && (
        <div className="list results">
          {found.map((p) => <PatientRow key={p._id} p={p} />)}
          {!found.length && <p className="empty">{t('No file found.', 'कोई फ़ाइल नहीं मिली।')}</p>}
          {onNew && <button type="button" className="row add" onClick={() => onNew(q.trim())}>{t(`Start a new file for “${q.trim()}”`, `“${q.trim()}” की नई फ़ाइल बनाएँ`)}</button>}
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { t } = useLang();
  const { canAny } = useAuth();
  const go = useNavigate();
  const when = useDates();
  const say = useProblem();
  const [date, setDate] = useState(today());
  const [day, setDay] = useState(null);
  const [problem, setProblem] = useState('');
  const [adding, setAdding] = useState(null);
  const desk = canAny('bookings.create', 'bookings.manage', 'cases.manage', 'intake.read');

  useEffect(() => {
    let current = true;
    const load = () => api.get(`/desk/day?date=${date}`).then((d) => { if (current) { setDay(d); setProblem(''); } }).catch((e) => current && setProblem(say(e)));
    setDay(null); load();
    const again = () => document.visibilityState === 'visible' && load();
    const timer = setInterval(again, 60000);
    document.addEventListener('visibilitychange', again);
    return () => { current = false; clearInterval(timer); document.removeEventListener('visibilitychange', again); };
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openExpected(e) {
    try {
      const patientId = e.patientId || (await api.post(`/desk/bookings/${e._id}/file`, {})).patientId;
      go(`/patient/${patientId}${e.kind === 'booking' ? `?booking=${e._id}` : ''}`);
    } catch (err) { setProblem(say(err)); }
  }
  const total = Object.values(day?.received || {}).reduce((a, b) => a + b, 0);

  return (
    <>
      <Search onNew={desk ? (typed) => setAdding(typed) : null} />
      {desk && <button type="button" className="button wide" onClick={() => setAdding('')}>{t('New patient', 'नया मरीज़')}</button>}
      <div className="day-head">
        <h1>{when(date)}</h1>
        <div>
          <button type="button" className="plain" onClick={() => setDate(addDays(date, -1))}>{t('Day before', 'पिछला दिन')}</button>
          <button type="button" className="plain" onClick={() => setDate(addDays(date, 1))}>{t('Day after', 'अगला दिन')}</button>
          {date !== today() && <button type="button" className="plain" onClick={() => setDate(today())}>{t('Today', 'आज')}</button>}
        </div>
      </div>
      <Problem>{problem}</Problem>
      {!day ? !problem && <p className="wait">{t('Loading…', 'लोड हो रहा है…')}</p> : (
        <div className="day">
          <section>
            <h2>{t('Coming', 'आने वाले')}</h2>
            <div className="list">
              {day.expected.map((e) => (
                <button type="button" className="row" key={e.kind + e._id} onClick={() => openExpected(e)}>
                  <span><b>{e.name}</b><small>{e.kind === 'booking' ? e.what : t('Asked to come back', 'दोबारा बुलाया गया')}{e.phone && `, ${prettyPhone(e.phone)}`}</small></span>
                  {e.time && <span className="row-end"><b>{e.time}</b></span>}
                </button>
              ))}
              {!day.expected.length && <p className="empty">{t('No appointments or follow-ups.', 'कोई अपॉइंटमेंट या फ़ॉलो-अप नहीं।')}</p>}
            </div>
          </section>
          <section>
            <h2>{t('Seen', 'देखे गए')}</h2>
            <div className="list">
              {day.visits.map((v) => (
                <Link className="row" key={v._id} to={`/patient/${v.patientId}`}>
                  <span><b>{v.name}</b><small>{v.treatments.join(', ') || t('Note only', 'केवल नोट')}</small></span>
                  <span className="row-end">{v.chargeInPaise > 0 && <b>{money(v.chargeInPaise)}</b>}<small>{v.seenBy}</small></span>
                </Link>
              ))}
              {!day.visits.length && <p className="empty">{t('Visits you add will show here.', 'जोड़ी गई विज़िट यहाँ दिखेंगी।')}</p>}
            </div>
          </section>
          {day.forms.length > 0 && (
            <section>
              <h2>{t('New forms from the QR code', 'QR कोड से आए फ़ॉर्म')}</h2>
              <div className="list">{day.forms.map((f) => <Link className="row" key={f._id} to={f.patientId ? `/patient/${f.patientId}?tab=sheet` : '/'}><span><b>{f.name}</b><small>{prettyPhone(f.phone)}</small></span></Link>)}</div>
            </section>
          )}
          {day.received && (
            <section>
              <h2>{t('Money received', 'मिला पैसा')}</h2>
              <dl className="totals">
                {METHODS.filter(([id]) => day.received[id]).map(([id, en, hi]) => <div key={id}><dt>{t(en, hi)}</dt><dd>{money(day.received[id])}</dd></div>)}
                <div><dt>{t('Total', 'कुल')}</dt><dd>{money(total)}</dd></div>
              </dl>
            </section>
          )}
        </div>
      )}
      {adding !== null && (
        <Sheet title={t('New patient', 'नया मरीज़')} close={() => setAdding(null)}>
          <DetailsForm start={/^[\d\s+]+$/.test(adding) ? { phone: adding } : { name: adding }} done={(id) => go(`/patient/${id}`)} />
        </Sheet>
      )}
    </>
  );
}
