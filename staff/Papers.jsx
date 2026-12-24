import React, { useEffect, useRef, useState } from 'react';
import { apiUrl, api, getBearerToken } from '../src/api.js';
import { useLang } from './lang.jsx';
import { Problem, Sheet, newId } from './ui.jsx';

/** Shrinks a phone photo so a page stays readable but uploads quickly. Redrawing also drops its location data. */
async function shrink(file) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1800 / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * k), height: Math.round(picture.height * k) });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('unreadable'))), 'image/jpeg', 0.78));
}
const headers = async () => ({ Authorization: `Bearer ${await getBearerToken()}` });

function Page({ id, alt, large, onClick }) {
  const [src, setSrc] = useState('');
  const box = useRef(null);
  useEffect(() => {
    let url; let gone = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const res = await fetch(apiUrl(`/desk/papers/${id}`), { headers: await headers() }).catch(() => null);
      if (!res?.ok || gone) return;
      url = URL.createObjectURL(await res.blob());
      if (gone) URL.revokeObjectURL(url); else setSrc(url);
    }, { rootMargin: '300px' });
    io.observe(box.current);
    return () => { gone = true; io.disconnect(); if (url) URL.revokeObjectURL(url); };
  }, [id]);
  const image = src ? <img src={src} alt={alt} /> : null;
  return large ? <div ref={box} className="page-large">{image}</div> : <button ref={box} type="button" className="page" onClick={onClick} aria-label={alt}>{image}</button>;
}

export default function Papers({ file, changed }) {
  const { t } = useLang();
  const [waiting, setWaiting] = useState([]); // photos not saved yet: { id, file }
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [open, setOpen] = useState(null);
  const input = useRef(null);
  const label = (i) => t(`Page ${i + 1}`, `पन्ना ${i + 1}`);

  async function send(queue) {
    setBusy(true); setProblem(''); setWaiting(queue);
    let left = queue;
    for (const item of queue) {
      try {
        const body = await shrink(item.file);
        const res = await fetch(apiUrl(`/desk/patients/${file.patient._id}/papers?requestId=${item.id}`), { method: 'POST', headers: { ...(await headers()), 'Content-Type': 'image/jpeg' }, body });
        if (!res.ok) throw new Error('failed');
        left = left.filter((x) => x !== item); setWaiting(left);
      } catch { /* stays in the list for another try */ }
    }
    if (left.length) setProblem(t(`${left.length} photos were not saved. Check the internet and try again.`, `${left.length} फ़ोटो सेव नहीं हुईं। इंटरनेट देखकर दोबारा कोशिश करें।`));
    setBusy(false); changed();
  }
  async function remove(id) {
    try { await api.post(`/desk/papers/${id}/remove`, {}); setOpen(null); changed(); } catch { setProblem(t('Not removed. Try again.', 'नहीं हटा। दोबारा कोशिश करें।')); }
  }
  return (
    <>
      <p className="papers-hint">{t('Take a photo of each page of the old file, and of reports. There is no need to type them again.', 'पुरानी फ़ाइल के हर पन्ने और रिपोर्ट की फ़ोटो लें। दोबारा टाइप करने की ज़रूरत नहीं।')}</p>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { const files = [...e.target.files].map((x) => ({ id: newId(), file: x })); e.target.value = ''; if (files.length) send([...waiting, ...files]); }} />
      <button type="button" className="button" disabled={busy} onClick={() => input.current.click()}>{busy ? t(`Saving, ${waiting.length} left…`, `सेव हो रहा है, ${waiting.length} बाकी…`) : t('Add photos', 'फ़ोटो जोड़ें')}</button>
      <Problem>{problem}</Problem>
      {!busy && waiting.length > 0 && <button type="button" className="button quiet" onClick={() => send(waiting)}>{t('Try again', 'दोबारा कोशिश करें')}</button>}
      <div className="pages">{file.papers.map((p, i) => <Page key={p._id} id={p._id} alt={label(i)} onClick={() => setOpen(i)} />)}</div>
      {open !== null && file.papers[open] && (
        <Sheet title={label(open)} close={() => setOpen(null)}>
          <Page key={file.papers[open]._id} id={file.papers[open]._id} alt={label(open)} large />
          <div className="turn">
            <button type="button" className="button quiet" disabled={!open} onClick={() => setOpen(open - 1)}>{t('Page before', 'पिछला पन्ना')}</button>
            <button type="button" className="button quiet" disabled={open === file.papers.length - 1} onClick={() => setOpen(open + 1)}>{t('Next page', 'अगला पन्ना')}</button>
            <button type="button" className="plain" onClick={() => remove(file.papers[open]._id)}>{t('Remove this page', 'यह पन्ना हटाएँ')}</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
