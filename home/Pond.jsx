import React, { memo } from 'react';
import { petalPath } from './petal.js';

// Painted pads and lotuses, after the lotus ponds of Indian cloth painting.
const Pad = ({ x, y, r, turn = 0, tone = 0 }) => {
  const veins = Array.from({ length: 13 }, (_, i) => {
    const a = ((i * 24 + 36) * Math.PI) / 180;
    return `M0 0Q${Math.sin(a + 0.12) * r * 0.5} ${-Math.cos(a + 0.12) * r * 0.5} ${Math.sin(a) * r * 0.86} ${-Math.cos(a) * r * 0.86}`;
  }).join('');
  const s = Math.sin(0.24) * r;
  const c = -Math.cos(0.24) * r;
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d={`M0 0L${s} ${c}A${r} ${r} 0 1 1 ${-s} ${c}Z`} fill={['#14554a', '#1d6a57', '#2b7b61'][tone]} />
      <path d={veins} fill="none" stroke="#5ea586" strokeOpacity=".5" strokeWidth="1.4" />
      <circle r={r - 7} fill="none" stroke="#cfe8d4" strokeOpacity=".6" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0 9" pathLength={Math.round(r * 0.66) * 9} transform="rotate(-90)" />
    </g>
  );
};

const FAN = [-62, 62, -34, 34, 0];
export const Bloom = ({ x, y, s = 1, stem = 0, closed = false }) => (
  <g transform={`translate(${x} ${y})`}>
    {stem !== 0 && <path d={`M0 0Q${stem} 90 ${stem * 0.4} 260`} fill="none" stroke="#5ea586" strokeWidth="4" />}
    <g transform={`scale(${s})`}>
      {(closed ? [-15, 15, 0] : FAN).map((a, i) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={petalPath(38, 78)} fill={i % 2 ? '#e88fa6' : '#f3b3c1'} stroke="#b83d64" strokeWidth="1.5" />
          <path d="M0-14V-58" stroke="#b83d64" strokeOpacity=".55" strokeWidth="1.3" />
        </g>
      ))}
    </g>
  </g>
);

const pads = [
  [40, 210, 92, 30, 0], [205, 90, 58, -40, 1], [1395, 180, 98, -30, 0], [1250, 70, 54, 60, 1], [130, 430, 74, 100, 1],
  [1330, 420, 82, -80, 1], [-10, 660, 110, 40, 2], [1450, 670, 112, -50, 2], [255, 650, 80, -10, 0], [1185, 660, 76, 25, 0],
  [160, 840, 120, 70, 1], [1290, 850, 122, -70, 1], [400, 880, 96, 10, 2], [1050, 885, 100, -20, 2], [610, 915, 84, 50, 1], [835, 918, 86, -45, 1],
];
const blooms = [
  [96, 330, 1, 24], [262, 400, 0.8, -20, true], [46, 590, 1.1, 26], [1340, 335, 1.05, -26], [1165, 455, 0.75, 18, true], [1396, 600, 1.1, -22],
];

export default memo(function Pond() {
  return (
    <svg className="pond" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {pads.map(([x, y, r, turn, tone]) => <Pad key={`${x}-${y}`} {...{ x, y, r, turn, tone }} />)}
      {blooms.map(([x, y, s, stem, closed]) => <Bloom key={x} {...{ x, y, s, stem, closed }} />)}
    </svg>
  );
});
