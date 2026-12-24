import React, { useEffect, useState } from 'react';
import { useAuth } from '../src/auth.jsx';
import { sendPhoneOtp, confirmPhoneOtp, resetRecaptcha } from '../src/firebase.js';
import { useLang } from './lang.jsx';
import { Field, Problem } from './ui.jsx';

export default function Login() {
  const { signInWithToken, signOut, identity } = useAuth();
  const { t, lang, change } = useLang();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => () => resetRecaptcha(), []);

  async function send(e) {
    e.preventDefault();
    setBusy(true); setProblem('');
    try {
      resetRecaptcha();
      setSent(await sendPhoneOtp(`+91${phone}`, 'robot-check'));
    } catch {
      resetRecaptcha();
      setProblem(t('The code could not be sent. Check the number and try again.', 'कोड नहीं भेजा जा सका। नंबर देखकर दोबारा कोशिश करें।'));
    }
    setBusy(false);
  }
  async function check(e) {
    e.preventDefault();
    setBusy(true); setProblem('');
    let signedIn;
    try { signedIn = await confirmPhoneOtp(sent, code); } catch {
      setProblem(t('That code is not right. Try again.', 'कोड सही नहीं है। दोबारा कोशिश करें।'));
      setBusy(false);
      return;
    }
    const me = await signInWithToken(signedIn.token, { user: signedIn.user, asPatient: false });
    if (!me) setProblem(t('Could not connect. Try again in a minute.', 'कनेक्ट नहीं हुआ। एक मिनट बाद कोशिश करें।'));
    setBusy(false);
  }
  const notStaff = identity?.type === 'patient';

  return (
    <div className="login">
      <img src="/images/emblem.webp" alt="" width="110" height="110" />
      <h1>{t('Ahimsa staff', 'अहिंसा स्टाफ़')}</h1>
      <div id="robot-check" />
      {notStaff ? (
        <>
          <Problem>{t('This number is not on the staff list. Ask the manager to add it.', 'यह नंबर स्टाफ़ सूची में नहीं है। मैनेजर से जुड़वाएँ।')}</Problem>
          <button className="button" onClick={() => { signOut(); setSent(null); setCode(''); }}>{t('Use another number', 'दूसरा नंबर')}</button>
        </>
      ) : !sent ? (
        <form onSubmit={send}>
          <Field label={t('Your mobile number', 'आपका मोबाइल नंबर')}><input type="tel" inputMode="numeric" autoComplete="tel-national" autoFocus value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(-10))} /></Field>
          <Problem>{problem}</Problem>
          <button className="button" disabled={busy || phone.length !== 10}>{busy ? t('Sending…', 'भेज रहे हैं…') : t('Send code', 'कोड भेजें')}</button>
        </form>
      ) : (
        <form onSubmit={check}>
          <Field label={t(`Code sent to ${phone}`, `${phone} पर भेजा गया कोड`)}><input inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field>
          <Problem>{problem}</Problem>
          <button className="button" disabled={busy || code.length !== 6}>{busy ? t('Checking…', 'जाँच रहे हैं…') : t('Sign in', 'साइन इन')}</button>
          <button type="button" className="plain" onClick={() => { setSent(null); setCode(''); }}>{t('Change number', 'नंबर बदलें')}</button>
        </form>
      )}
      <button type="button" className="plain" onClick={() => change(lang === 'hi' ? 'en' : 'hi')}>{lang === 'hi' ? 'English' : 'हिन्दी'}</button>
    </div>
  );
}
