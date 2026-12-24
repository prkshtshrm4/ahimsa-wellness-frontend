import React, { useState } from 'react';

// Minutes after midnight. From the centre's printed timings.
const TREATMENTS = [[480, 780], [960, 1140]];
const CONSULTATIONS = [[660, 780], [1020, 1140]];
const FROM = 480;
const TO = 1140;
const inside = (slots, m) => slots.some(([a, b]) => m >= a && m < b);
export const clock = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''} ${m < 720 ? 'AM' : 'PM'}`;

function nowInGurugram() {
  const d = new Date(Date.now() + 330 * 60000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}
const SKY = [[0, [250, 205, 130]], [0.45, [252, 224, 160]], [0.78, [245, 168, 84]], [1, [205, 84, 62]]];
function sky(p) {
  const i = Math.max(1, SKY.findIndex(([at]) => at >= p));
  const [a, from] = SKY[i - 1];
  const [b, to] = SKY[i];
  return `rgb(${from.map((v, k) => Math.round(v + ((to[k] - v) * (p - a)) / (b - a))).join(',')})`;
}

export default function Fire({ hindi, children }) {
  const [time, setTime] = useState(() => {
    const n = Math.round(nowInGurugram() / 15) * 15;
    return n >= FROM && n <= TO ? n : 660;
  });
  const p = (time - FROM) / (TO - FROM);
  const treat = inside(TREATMENTS, time);
  const consult = inside(CONSULTATIONS, time);
  const next = [...TREATMENTS].find(([a]) => a > time);
  return (
    <section id="fire" className="element element-fire side-left" aria-labelledby="fire-title" style={{ background: sky(p) }}>
      <div className="sun-track" aria-hidden="true">
        <svg className="sun" viewBox="-300 -300 600 600" style={{ '--p': p, '--up': Math.sin(Math.PI * (0.1 + p * 0.85)) }}>
          {Array.from({ length: 32 }, (_, i) => <path key={i} d={i % 2 ? 'M-15-128Q-22-200 0-276 22-200 15-128Z' : 'M-9-128L0-226 9-128Z'} transform={`rotate(${i * 11.25})`} fill={i % 2 ? '#e2701f' : '#b8401c'} />)}
          <circle r="124" fill="#b8401c" /><circle r="114" fill="#f9b83f" /><circle r="84" fill="#fbd27a" />
          <circle r="99" fill="none" stroke="#b8401c" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 14.13" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0C-16-24-14-50 0-68 14-50 16-24 0 0Z" transform={`rotate(${i * 30})`} fill="#e2701f" stroke="#fbd27a" strokeWidth="2" />)}
          <circle r="13" fill="#fff0c4" />
        </svg>
      </div>
      <div className="element-inner">
        <div className="element-text">
          <h2 id="fire-title">Fire <span lang="hi">{hindi}</span></h2>
          {children}
        </div>
        <div className="day">
          <label htmlFor="day-time">Move the sun through our day</label>
          <input id="day-time" type="range" min={FROM} max={TO} step="15" value={time} onChange={(e) => setTime(+e.target.value)} aria-valuetext={clock(time)} />
          <p className="day-now" aria-live="polite">
            <b>{clock(time)}</b>
            <span>
              {time >= TO ? 'Closed. We open again at 8 AM.' : treat ? (consult ? 'Treatments and consultations are open.' : 'Treatments are open.') : `Treatments pause until ${clock(next[0])}.`}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
