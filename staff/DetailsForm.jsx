import React, { useState } from 'react';
import { api } from '../src/api.js';
import { useAuth } from '../src/auth.jsx';
import { useLang } from './lang.jsx';
import { Choice, Field, Problem, toPaise, useProblem } from './ui.jsx';
import { PatientRow } from './Home.jsx';

/** Starts a new file, or edits the front page of one. Only the name is needed. */
export default function DetailsForm({ start = {}, patient, done }) {
  const { t } = useLang();
  const { can } = useAuth();
  const say = useProblem();
  const from = patient || start;
  const [f, setF] = useState({
    name: from.name || '', phone: (from.phone || '').replace(/\D/g, '').slice(-10), age: from.age ?? '', gender: from.gender || '', address: from.address || '',
    occupation: from.occupation || '', alert: from.alert || '', paperFileNo: from.paperFileNo || '', due: from.openingDueInPaise ? String(from.openingDueInPaise / 100) : '',
  });
  const [matches, setMatches] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const set = (key) => (e) => setF({ ...f, [key]: e?.target ? e.target.value : e });

  async function save(e, sameNumberOk = false) {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setProblem('');
    const { due, ...rest } = f;
    const body = { ...rest, ...(can('payments.collect') ? { openingDueInPaise: toPaise(due) } : {}), sameNumberOk };
    try {
      if (patient) { await api.patch(`/desk/patients/${patient._id}`, body); done(patient._id); }
      else done((await api.post('/desk/patients', body)).patient._id);
    } catch (err) {
      if (err.code === 'number_has_file') setMatches(err.details.patients);
      else setProblem(say(err));
      setBusy(false);
    }
  }

  if (matches) {
    return (
      <div className="form">
        <p>{t('This mobile number already has a file. Is it one of these?', 'इस मोबाइल नंबर की फ़ाइल पहले से है। क्या यह इनमें से है?')}</p>
        <div className="list">{matches.map((p) => <PatientRow key={p._id} p={p} />)}</div>
        <Problem>{problem}</Problem>
        <button type="button" className="button" disabled={busy} onClick={() => save(null, true)}>{t(`No, ${f.name} is a different person`, `नहीं, ${f.name} अलग व्यक्ति हैं`)}</button>
        <button type="button" className="plain" onClick={() => setMatches(null)}>{t('Go back', 'वापस')}</button>
      </div>
    );
  }
  return (
    <form className="form" onSubmit={save}>
      <Field label={t('Name', 'नाम')}><input required autoFocus={!patient} value={f.name} onChange={set('name')} autoComplete="off" /></Field>
      <div className="two">
        <Field label={t('Mobile', 'मोबाइल')}><input type="tel" inputMode="numeric" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '').slice(-10) })} autoComplete="off" /></Field>
        <Field label={t('Age', 'उम्र')}><input inputMode="numeric" value={f.age} onChange={set('age')} /></Field>
      </div>
      <Choice label={t('Gender', 'लिंग')} value={f.gender} onChange={set('gender')} options={[['Female', t('Female', 'महिला')], ['Male', t('Male', 'पुरुष')], ['Other', t('Other', 'अन्य')]]} />
      <div className="two">
        <Field label={t('Old paper file number', 'पुरानी फ़ाइल का नंबर')}><input value={f.paperFileNo} onChange={set('paperFileNo')} /></Field>
        {can('payments.collect') && <Field label={t('Old amount due (₹)', 'पुराना बाकी (₹)')}><input inputMode="decimal" value={f.due} onChange={set('due')} /></Field>}
      </div>
      <Field label={t('Warning for all staff', 'सभी स्टाफ़ के लिए चेतावनी')} hint={t('Allergy, pregnancy, blood thinner, heart problem', 'एलर्जी, गर्भावस्था, खून पतला करने की दवा, दिल की बीमारी')}><input value={f.alert} onChange={set('alert')} /></Field>
      {patient && (
        <>
          <Field label={t('Address', 'पता')}><textarea rows="2" value={f.address} onChange={set('address')} /></Field>
          <Field label={t('Occupation', 'काम')}><input value={f.occupation} onChange={set('occupation')} /></Field>
        </>
      )}
      <Problem>{problem}</Problem>
      <button className="button" disabled={busy || !f.name.trim()}>{busy ? t('Saving…', 'सेव हो रहा है…') : patient ? t('Save', 'सेव करें') : t('Start file', 'फ़ाइल बनाएँ')}</button>
    </form>
  );
}
