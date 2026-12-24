import React, { useEffect, useRef } from 'react';
import { runStage } from './stages.js';

/** A full-width element: a drawing that answers to touch, with its treatments beside it. */
export default function Element({ id, name, hindi, hint, side = 'left', stage, children }) {
  const canvas = useRef(null);
  const words = useRef(null);
  useEffect(() => runStage(canvas.current, (s) => stage(s, (said) => {
    if (!words.current) return;
    words.current.textContent = typeof said === 'string' ? said : said ? 'There it is' : 'Now keep still';
  })), [stage]);
  return (
    <section id={id} className={`element element-${id} side-${side}`} data-side={side} aria-labelledby={`${id}-title`}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="element-shade" />
      {(id === 'air' || id === 'space') && <p ref={words} className="element-words" aria-hidden="true" />}
      <div className="element-inner">
        <div className="element-text">
          <h2 id={`${id}-title`}>{name} <span lang="hi">{hindi}</span></h2>
          {children}
          {hint && <p className="hint">{hint}</p>}
        </div>
      </div>
    </section>
  );
}
