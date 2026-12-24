import React, { useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../src/auth.jsx';
import { useLang } from './lang.jsx';
import Login from './Login.jsx';
import Home from './Home.jsx';
import PatientFile from './PatientFile.jsx';

const OLD_PAGES = [
  ['/admin/new', 'bookings.create', 'New appointment', 'नया अपॉइंटमेंट'],
  ['/admin/today', 'bookings.read', 'Appointments today', 'आज के अपॉइंटमेंट'],
  ['/admin/schedule', 'schedule.own', 'My schedule', 'मेरा शेड्यूल'],
  ['/admin/cases', 'intake.read', 'All intake forms', 'सभी फ़ॉर्म'],
  ['/admin/intake-qr', 'intake.read', 'QR code for new patients', 'नए मरीज़ का QR कोड'],
  ['/admin/yoga-registrations', 'yoga.read', 'Yoga registrations', 'योग रजिस्ट्रेशन'],
  ['/admin/services', 'services.manage', 'Treatments and prices', 'उपचार और कीमत'],
  ['/admin/packages', 'services.manage', 'Packages', 'पैकेज'],
  ['/admin/staff', 'staff.manage', 'Staff and permissions', 'स्टाफ़ और अनुमति'],
];

function Bar() {
  const { staff, can, signOut } = useAuth();
  const { t, lang, change } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <header className="bar">
      <Link to="/" className="brand" onClick={() => setOpen(false)}><img src="/images/emblem.webp" alt="" width="44" height="44" />{t('Patient files', 'मरीज़ों की फ़ाइलें')}</Link>
      <button type="button" className="bar-button" onClick={() => change(lang === 'hi' ? 'en' : 'hi')} lang={lang === 'hi' ? 'en' : 'hi'}>{lang === 'hi' ? 'English' : 'हिन्दी'}</button>
      <button type="button" className="bar-button" aria-expanded={open} onClick={() => setOpen(!open)}>{t('More', 'और')}</button>
      {open && (
        <nav className="more">
          {OLD_PAGES.filter(([, need]) => can(need)).map(([href, , en, hi]) => <a key={href} href={href}>{t(en, hi)}</a>)}
          <p>{staff.name}</p>
          <button type="button" onClick={signOut}>{t('Sign out', 'साइन आउट')}</button>
        </nav>
      )}
    </header>
  );
}

export default function App() {
  const { loading, isStaff } = useAuth();
  const { t } = useLang();
  if (loading) return <p className="wait">{t('Opening…', 'खुल रहा है…')}</p>;
  if (!isStaff) return <Login />;
  return (
    <>
      <Bar />
      <main>
        <Routes>
          <Route index element={<Home />} />
          <Route path="/patient/:id" element={<PatientFile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
