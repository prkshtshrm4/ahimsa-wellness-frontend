import React, { createContext, useContext, useState } from 'react';

// Every label is written where it is used, in both languages: t('Payments', 'भुगतान')
const Lang = createContext();
const read = () => { try { return localStorage.getItem('staff-lang') || 'en'; } catch { return 'en'; } };

export function LangProvider({ children }) {
  const [lang, setLang] = useState(read);
  const change = (next) => { setLang(next); try { localStorage.setItem('staff-lang', next); } catch { /* not remembered */ } };
  return <Lang.Provider value={{ lang, change, t: (en, hi) => (lang === 'hi' ? hi : en) }}>{children}</Lang.Provider>;
}
export const useLang = () => useContext(Lang);
