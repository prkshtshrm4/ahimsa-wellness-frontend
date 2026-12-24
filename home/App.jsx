import React, { useEffect, useState } from 'react';
import catalogue from './catalogue.json';
import Pond, { Bloom } from './Pond.jsx';
import Lotus from './Lotus.jsx';
import Element from './Element.jsx';
import Fire from './Fire.jsx';
import { earth, water, air, space } from './stages.js';

const PHONE = 'tel:+919873124147';
// Set to true once the booking backend on Railway is running again. Until then, booking is by phone.
const ONLINE_BOOKING = false;
const MAPS = 'https://www.google.com/maps/search/?api=1&query=World+Peace+Centre+Sector+39+Gurugram';
const row = (key) => catalogue.rows.find((r) => r.catalogueKey === key);
const rupees = (r) => (r.catalogueKey === 'first-consultation' ? '₹500 (regular ₹1,500)' : r.priceLabel) || `₹${(r.priceInPaise / 100).toLocaleString('en-IN')}`;

function Prices({ items }) {
  return (
    <dl className="prices">
      {items.map(([key, name]) => <div key={key}><dt>{name || row(key).name}</dt><dd>{rupees(row(key))}</dd></div>)}
    </dl>
  );
}

const stays = [
  ['day-care', 'A day here', 'Stay, food and treatment, 8 AM to 7 PM'],
  ['foot-detox', 'Foot detox', 'Foot detox over two days'],
  ['detox', 'Detox programme', 'Stay, food and treatment'],
  ['spondylosis', 'Cervical and lumbar spondylosis', 'Treatment only'],
  ['body-servicing-treatment', 'Body servicing, treatment only', 'Treatment only, you go home each day'],
  ['asthma', 'Asthma treatment package', 'OPD treatment, alongside your prescribed medicines'],
  ['body-servicing-residential', 'Body servicing, staying with us', 'Stay, food and treatment'],
].map(([key, name, includes]) => ({ ...row(key), name, includes }));

const photos = [
  ['entrance', 'The front steps, with their two stone elephants', 'The white entrance steps of the World Peace Centre with a stone elephant on each side'],
  ['atrium', 'The atrium, seen from upstairs', 'The atrium from above, with a round flower pattern set into the marble floor'],
  ['shirodhara', 'Where shirodhara is given', 'A treatment room with a wooden stand holding a brass oil vessel above a couch'],
  ['hydro-table', 'One of the treatment rooms', 'A long white treatment table with a brass vessel hanging above it'],
  ['treatment', 'The treatment ward', 'A row of treatment beds with blue curtains'],
  ['yoga-hall', 'The hall, laid out for practice', 'A wide bright hall with large red and navy mats on the floor'],
];

const questions = [
  ['Which treatment should I choose?', 'You don’t have to choose. Come for a consultation first, and the team will suggest what suits you after hearing your history.'],
  ['What should I bring?', 'Your medical reports, a list of the medicines you take, and any questions you have.'],
  ['Can I continue my regular treatment?', 'Yes. Keep taking prescribed medicines unless your own doctor changes them, and tell them about any therapy you plan to start. Our care does not replace medical treatment you need, and results differ from person to person.'],
  ['How many visits will I need?', 'It depends on you. The team can talk about how often to come, and when to review, once they have seen you.'],
];

export default function App() {
  const [menu, setMenu] = useState(false);
  // Links such as /#stays arrive before the page is drawn, so go to the section once it is.
  useEffect(() => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); }, []);
  useEffect(() => {
    const close = (e) => e.key === 'Escape' && setMenu(false);
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, []);
  const links = [['#earth', 'Treatments'], ['#stays', 'Stays and packages'], ['#centre', 'The centre'], ['#people', 'Doctors'], ['#visit', 'Visit']];

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <a className="brand" href="#" aria-label="Ahimsa Wellness Centre, home">
          <img src="/images/emblem.webp" alt="" width="56" height="56" />
          <span>Ahimsa<small>Wellness Centre</small></span>
        </a>
        <nav id="menu" className={menu ? 'open' : ''} aria-label="Main">
          {links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
        </nav>
        <a className="button top-book" href={ONLINE_BOOKING ? '/book' : '#visit'}>Book a visit</a>
        <button className="menu-button" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <Pond />
          <div className="hero-text">
            <h1 id="hero-title">The five elements, used gently</h1>
            <p>Naturopathy, yoga and acupuncture at the World Peace Centre in Gurugram.</p>
          </div>
          <Lotus />
          <p className="hero-hint">Choose a petal</p>
        </section>

        <section className="meaning" aria-labelledby="meaning-title">
          <h2 id="meaning-title"><span lang="hi">अहिंसा</span> Ahimsa means doing no harm.</h2>
          <p>Naturopathy sees the body as made of earth, water, fire, air and space, and works with the same five things. We listen first, then choose the gentlest place to start.</p>
        </section>

        <Element id="earth" name="Earth" hindi="पृथ्वी" side="left" stage={earth} hint="Draw in the clay with your finger or mouse.">
          <p>Cool, wet mud is laid on the skin, left to rest, and washed away. It is one of naturopathy’s oldest treatments.</p>
          <Prices items={[['mud-packs', 'Mud therapy packs'], ['herbal-plaster', 'Herbal plaster']]} />
        </Element>

        <Element id="water" name="Water" hindi="जल" side="right" stage={water} hint="Touch the water.">
          <p>Baths and wet packs, from the whole body down to just the feet and arms. Your practitioner sets the temperature and the time.</p>
          <Prices items={[['hydrotherapy', 'Baths and packs'], ['enema', 'Enema'], ['colon-cleaning', 'Colon cleaning']]} />
        </Element>

        <Fire hindi="अग्नि">
          <p>Warmth and light. Steam and warm compresses, sunlight on the skin, and light passed through colour.</p>
          <Prices items={[['steam', 'Steam and fomentation'], ['helio-chromo', 'Sun and colour therapy']]} />
        </Fire>

        <Element id="air" name="Air" hindi="वायु" side="right" stage={air} hint="Follow the circle for a few breaths. Go back to normal breathing if you feel light-headed.">
          <p>Yoga, breathing and relaxation, fitted to what your body can do today. Tell us about injuries and past practice before you begin.</p>
          <p><a className="button" href={PHONE}>Call about yoga sessions</a></p>
        </Element>

        <Element id="space" name="Space" hindi="आकाश" side="left" stage={space} hint="Stop moving and scrolling, and the stars will settle.">
          <p>Room to be still. In shirodhara you lie back while a thin, steady stream of warm oil is poured across your forehead.</p>
          <Prices items={[['shirodhara', 'Shirodhara, two rates']]} />
        </Element>

        <section className="hands" aria-labelledby="hands-title">
          <img src="/images/emblem.webp" alt="The Ahimsa logo: a dove above a lotus, held in two open hands" width="355" height="355" loading="lazy" />
          <div>
            <h2 id="hands-title">And two hands to hold it all</h2>
            <p>Look under the lotus in our logo and you will find a pair of open hands. They stand for the care that is given by touch, and for the conversation every visit starts with.</p>
            <Prices items={[['first-consultation', 'First consultation'], ['next-opd', 'Next OPD visit, with one therapy*'], ['full-body-massage', 'Full body massage'], ['partial-massage', 'Partial massage'], ['acupuncture'], ['acupressure'], ['magnetic-activation', 'Magnetic activation, liver or kidney']]} />
            <p className="fine">*Any one therapy except massage, potli and colon hydrotherapy.</p>
          </div>
        </section>

        <section id="stays" className="stays" aria-labelledby="stays-title">
          <div className="stays-head">
            <h2 id="stays-title">Stay a day, or stay ten</h2>
            <p>Each lotus is one day of care.</p>
          </div>
          <ul>
            {stays.map((s) => (
              <li key={s.catalogueKey}>
                <svg className="days" viewBox={`0 0 ${s.visitCount * 34 + 30} 44`} style={{ '--n': s.visitCount }} role="img" aria-label={`${s.visitCount} ${s.visitCount === 1 ? 'day' : 'days'}`}>
                  {Array.from({ length: s.visitCount }, (_, i) => <Bloom key={i} x={i * 34 + (i === s.visitCount - 1 ? 32 : 14)} y={40} s={0.44} closed={i !== s.visitCount - 1} />)}
                </svg>
                <div><h3>{s.name}</h3><p>{s.visitCount} {s.visitCount === 1 ? 'day' : 'days'}. {s.includes}.</p></div>
                <b>{rupees(s)}</b>
              </li>
            ))}
          </ul>
          <p className="fine">All prices on this page are from our printed brochure. Please confirm the current price, and whether a treatment suits you, when you call.</p>
        </section>

        <section id="centre" className="centre" aria-labelledby="centre-title">
          <h2 id="centre-title">Inside the World Peace Centre</h2>
          <div className="photos">
            {photos.map(([file, caption, alt]) => (
              <figure key={file} className={`photo-${file}`}>
                <img src={`/images/${file}.webp`} alt={alt} width="1500" height="1000" loading="lazy" />
                <figcaption>{caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="people" className="people" aria-labelledby="people-title">
          <h2 id="people-title">Who will look after you</h2>
          <article>
            <img src="/images/dr-pandey.webp" alt="Dr S. N. Pandey" width="879" height="1050" loading="lazy" />
            <div>
              <h3>Dr S. N. Pandey</h3>
              <p className="role">Director</p>
              <p>Dr Pandey joined the Central Council for Research in Yoga and Naturopathy in 1980 and worked there for more than 27 years.</p>
              <a className="link" href="https://drsnpandey.net/about-drsnp/" target="_blank" rel="noreferrer">Read his story</a>
              <div className="second">
                <h3>Dr Anushree Chauhan</h3>
                <p className="role">Medical Officer, Yoga and Naturopathy</p>
                <p>BNYS, PGD in Clinical Hypnosis.</p>
              </div>
            </div>
          </article>
        </section>

        <section className="questions" aria-labelledby="questions-title">
          <h2 id="questions-title">Before your first visit</h2>
          <div>{questions.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>
      </main>

      <footer id="visit" className="visit">
        <Pond />
        <div className="visit-card">
          <h2>Come and see us</h2>
          <p className="address">World Peace Centre, Sector 39<br />Gurugram, Haryana</p>
          <dl>
            <div><dt>Open</dt><dd>Every day, 8 AM to 7&nbsp;PM</dd></div>
            <div><dt>Treatments</dt><dd>8 AM to 1&nbsp;PM, 4 to 7&nbsp;PM</dd></div>
            <div><dt>Consultations</dt><dd>11 AM to 1&nbsp;PM, 5 to 7&nbsp;PM</dd></div>
          </dl>
          <div className="actions">
            {ONLINE_BOOKING && <a className="button" href="/book">Book a visit</a>}
            <a className={ONLINE_BOOKING ? 'button button-line' : 'button'} href={PHONE}>Call 98731 24147 to book</a>
            <a className="link" href={MAPS} target="_blank" rel="noreferrer">Get directions</a>
          </div>
        </div>
        <div className="foot">
          <p>© {new Date().getFullYear()} Ahimsa Wellness Centre, a unit of Ahimsa Vishwa Bharti</p>
          <p>{ONLINE_BOOKING && <a href="/dashboard">My bookings</a>} <a href="/staff/login">Staff sign in</a> <a href="https://www.instagram.com/ahimsawellnesscentre/" target="_blank" rel="noreferrer">Instagram</a> <a href="https://www.facebook.com/AhimsaAyurveda" target="_blank" rel="noreferrer">Facebook</a></p>
        </div>
      </footer>
      <div className="phone-bar"><a href={PHONE}>Call</a><a href={ONLINE_BOOKING ? '/book' : PHONE}>Book a visit</a></div>
    </>
  );
}
