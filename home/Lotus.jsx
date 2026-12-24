import React from 'react';
import { petalPath } from './petal.js';

const L = 470;
const W = 205;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const waves = (step, amp, half) => range(18).map((i) => {
  const y = -40 - i * step;
  return `M-120 ${y}` + range(6).map(() => `q${half / 2} ${-amp} ${half} 0t${half} 0`).join('');
}).join('');

const motifs = {
  earth: range(9).map((i) => <path key={i} d={`M-130 ${-70 - i * 44}q65 ${-46 + (i % 3) * 14} 130 0t130 0V${-40 - i * 44}q-65 20-130 0t-130 0Z`} fill={i % 2 ? '#7a3a22' : '#c0714a'} />),
  water: <path d={waves(25, 15, 24)} fill="none" stroke="#bfe6e4" strokeWidth="3" />,
  fire: (
    <g transform="translate(0 -322)">
      {range(24).map((i) => <path key={i} d="M-7-62L0-420 7-62Z" transform={`rotate(${i * 15})`} fill={i % 2 ? '#d9641f' : '#fbd98a'} />)}
      <circle r="58" fill="#d9641f" /><circle r="46" fill="#fff0c4" />
    </g>
  ),
  air: range(9).map((i) => <path key={i} d={`M${-104 + i * 26} 0C${-150 + i * 26}-150 ${-40 + i * 26}-230 ${-100 + i * 26}-480`} fill="none" stroke="#2f7a5b" strokeWidth="3" />),
  space: (
    <>
      {range(80).map((i) => <circle key={i} cx={((i * 61.8034) % 200) - 100} cy={-30 - i * 5.4} r={1.6 + (i % 4)} fill="#f3e9c9" />)}
      <path d="M12-412a36 36 0 1 0 38 50a40 40 0 0 1-38-50Z" fill="#f7d889" />
    </>
  ),
};

export const elements = [
  { id: 'earth', name: 'Earth', angle: -72, fill: '#9b4d2e', ink: '#fff', pill: '#6b2f1a' },
  { id: 'water', name: 'Water', angle: -37, fill: '#1c7f8c', ink: '#fff', pill: '#0f5560' },
  { id: 'fire', name: 'Fire', angle: 0, fill: '#f2a93b', ink: '#5c2208', pill: '#ffe3a0' },
  { id: 'air', name: 'Air', angle: 37, fill: '#d3eadd', ink: '#0b3a33', pill: '#f2fbf5' },
  { id: 'space', name: 'Space', angle: 72, fill: '#2b2869', ink: '#fff', pill: '#1a1848' },
];
const shape = petalPath(W, L);
const inner = petalPath(W * 0.9, L * 0.93);
const back = petalPath(150, 505);
const front = petalPath(120, 190);
const drawOrder = [0, 4, 1, 3, 2];

/** The lotus from the Ahimsa logo. Each petal is a link to its element. */
export default function Lotus() {
  return (
    <svg className="lotus" viewBox="0 0 1100 620" role="group" aria-label="A lotus with five petals, one for each element">
      <defs><clipPath id="petal"><path d={shape} /></clipPath></defs>
      <g transform="translate(550 560)">
        {[-90, 90, -54, 54, -18, 18].map((a) => (
          <g key={a} className="petal-turn" style={{ '--a': `${a}deg` }}>
            <path d={back} fill="#eea0b3" stroke="#b83d64" strokeWidth="2.5" />
            <path d="M0-300V-470M-18-330Q-16-420-6-462M18-330Q16-420 6-462" fill="none" stroke="#b83d64" strokeOpacity=".6" strokeWidth="2" />
          </g>
        ))}
        {drawOrder.map((n) => {
          const e = elements[n];
          const r = n === 2 ? -226 : [0, 4].includes(n) ? -285 : -300;
          return (
            <a key={e.id} href={`#${e.id}`} className="petal-turn petal-link" style={{ '--a': `${e.angle}deg` }} aria-label={`${e.name}: see treatments`}>
              <g className="petal-lift">
                <path d={shape} fill={e.fill} />
                <g clipPath="url(#petal)">{motifs[e.id]}</g>
                <path d={shape} fill="none" stroke="#f3d48b" strokeWidth="4" className="petal-edge" />
                <path d={inner} transform="translate(0 -14)" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0 10" />
                <g transform={`translate(0 ${r})`}>
                  <g className="petal-name">
                    <rect x="-62" y="-27" width="124" height="54" rx="27" fill={e.pill} />
                    <text textAnchor="middle" y="11" fill={e.ink}>{e.name}</text>
                  </g>
                </g>
              </g>
            </a>
          );
        })}
        {[-66, 66, -34, 34, 0].map((a) => (
          <g key={a} className="petal-turn" style={{ '--a': `${a}deg`, pointerEvents: 'none' }}>
            <path d={front} fill={a % 4 ? '#f6bfcb' : '#f3aebd'} stroke="#b83d64" strokeWidth="2.5" />
            <path d="M0-70V-150M-12-84Q-11-126-4-146M12-84Q11-126 4-146" fill="none" stroke="#b83d64" strokeOpacity=".55" strokeWidth="1.8" />
          </g>
        ))}
      </g>
    </svg>
  );
}
