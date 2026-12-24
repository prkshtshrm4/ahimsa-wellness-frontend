import React, { useEffect, useState } from 'react';
import { api } from '../src/api.js';
import { useAuth } from '../src/auth.jsx';
import { useLang } from './lang.jsx';
import { Field, Problem, useDates, useProblem } from './ui.jsx';

// Same order as the printed case sheet.
const FIELDS = [
  ['complaintPhysical', 'Physical complaints', 'शारीरिक तकलीफ़'], ['complaintMental', 'Mental', 'मानसिक'], ['complaintSocial', 'Social', 'सामाजिक'], ['complaintSexual', 'Sexual', 'यौन'],
  ['addictions', 'Addictions', 'नशे की आदत'], ['dietaryHabits', 'Dietary habits', 'खान-पान'], ['sleepHabits', 'Sleep habits', 'नींद'], ['pastHistory', 'Past history', 'पुरानी बीमारी'],
  ['investigationsDone', 'Investigations done', 'जाँचें'], ['medicationsAtPresent', 'Medicines at present', 'अभी की दवाएँ'],
  ['facialDiagnosis', 'Facial diagnosis', 'चेहरे का निदान'], ['irisDiagnosis', 'Iris diagnosis', 'आँख की पुतली का निदान'], ['pulseDiagnosis', 'Pulse diagnosis', 'नाड़ी निदान'], ['navelDiagnosis', 'Navel diagnosis', 'नाभि निदान'], ['tongueDiagnosis', 'Tongue diagnosis', 'जीभ का निदान'],
  ['provisionalDiagnosis', 'Provisional diagnosis', 'प्रारंभिक निदान'], ['finalDiagnosis', 'Final diagnosis', 'अंतिम निदान'],
  ['dateOfAdmission', 'Date of admission', 'भर्ती की तारीख', 'date'], ['dateOfDischarge', 'Date of discharge', 'छुट्टी की तारीख', 'date'], ['notes', 'Notes', 'नोट'],
];

function One({ sheet, changed }) {
  const { t } = useLang();
  const { can } = useAuth();
  const when = useDates();
  const say = useProblem();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    if (!f) return undefined;
    const warn = (e) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [f]);
  async function save(e) {
    e.preventDefault(); setBusy(true); setProblem('');
    try { await api.patch(`/admin/cases/${sheet._id}`, f); await changed(); setF(null); } catch (err) { setProblem(say(err)); }
    setBusy(false);
  }
  const title = <h3>{sheet.patientNo}, {when(new Date(Date.parse(sheet.createdAt) + 330 * 60000).toISOString().slice(0, 10))}</h3>;
  if (sheet.limited) return <div className="paper-sheet">{title}<p>{t('Filled in. Only doctors can read the answers.', 'भरा हुआ है। जवाब केवल डॉक्टर देख सकते हैं।')}</p></div>;
  if (f) {
    return (
      <form className="form paper-sheet" onSubmit={save}>{title}
        {FIELDS.map(([key, en, hi, type]) => <Field key={key} label={t(en, hi)}>{type ? <input type="date" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} /> : <textarea rows="2" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />}</Field>)}
        <Problem>{problem}</Problem>
        <button className="button sticky" disabled={busy}>{busy ? t('Saving…', 'सेव हो रहा है…') : t('Save case sheet', 'केस शीट सेव करें')}</button>
        <button type="button" className="plain" onClick={() => setF(null)}>{t('Cancel', 'रद्द करें')}</button>
      </form>
    );
  }
  const filled = FIELDS.filter(([key]) => sheet[key]);
  return (
    <div className="paper-sheet">{title}
      <dl>{filled.map(([key, en, hi, type]) => <div key={key}><dt>{t(en, hi)}</dt><dd>{type ? when(sheet[key]) : sheet[key]}</dd></div>)}</dl>
      {!filled.length && <p>{t('Nothing written yet.', 'अभी कुछ नहीं लिखा।')}</p>}
      <p className="fine">{sheet.consentAccepted ? t(`Consent signed by ${sheet.consentSignedName || sheet.name}`, `सहमति: ${sheet.consentSignedName || sheet.name}`) : t('No digital consent. Keep the signed paper form, and add its photo.', 'डिजिटल सहमति नहीं है। हस्ताक्षर वाला फ़ॉर्म रखें और उसकी फ़ोटो जोड़ें।')}</p>
      {can('cases.manage') && <button type="button" className="button quiet" onClick={() => setF(Object.fromEntries(FIELDS.map(([key]) => [key, sheet[key] || ''])))}>{t('Write in case sheet', 'केस शीट में लिखें')}</button>}
    </div>
  );
}

export default function CaseSheets({ file, changed }) {
  const { t } = useLang();
  const { can } = useAuth();
  const say = useProblem();
  const [problem, setProblem] = useState('');
  async function start() {
    try { await api.post(`/desk/patients/${file.patient._id}/case-sheet`, {}); await changed(); } catch (e) { setProblem(say(e)); }
  }
  return (
    <>
      {file.caseSheets.map((s) => <One key={s._id} sheet={s} changed={changed} />)}
      {!file.caseSheets.length && <p className="empty">{t('No case sheet yet. The patient can fill it by scanning the QR code, using the same name and mobile number.', 'अभी केस शीट नहीं है। मरीज़ उसी नाम और मोबाइल नंबर से QR कोड स्कैन करके भर सकते हैं।')}</p>}
      <Problem>{problem}</Problem>
      {can('cases.manage') && <button type="button" className={`button ${file.caseSheets.length ? 'quiet' : ''}`} onClick={start}>{t('Start a case sheet', 'नई केस शीट')}</button>}
    </>
  );
}
