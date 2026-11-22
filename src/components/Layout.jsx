import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Logo } from './ui.jsx';
import { c, font } from '../theme.js';
import WellnessHeader from './WellnessHeader.jsx';
import '../wellness.css';

const HEADERS = [
  { match: /^\/dashboard/, title: 'My bookings', subtitle: 'Patient · account' },
  { match: /^\/book/, title: 'Book a session', subtitle: 'Patient' },
  { match: /^\/invoice/, title: 'Invoice', subtitle: 'Patient · billing' },
  { match: /^\/admin\/today/, title: 'Today at the centre', subtitle: 'Front desk' },
  { match: /^\/admin\/new/, title: 'New booking', subtitle: 'Front desk · walk-in' },
  { match: /^\/admin\/packages/, title: 'Packages', subtitle: 'Admin' },
  { match: /^\/admin\/services/, title: 'Services & pricing', subtitle: 'Admin' },
  { match: /^\/admin\/staff/, title: 'Staff & permissions', subtitle: 'Admin' },
  { match: /^\/admin\/cases/, title: 'Case sheets', subtitle: 'Doctors · intake' },
  { match: /^\/admin\/intake-qr/, title: 'Intake QR', subtitle: 'Drive desk' },
  { match: /^\/admin\/yoga-registrations\/[^/]+/, title: 'Yoga registration', subtitle: 'Detail' },
  { match: /^\/admin\/yoga-registrations/, title: 'Yoga registrations', subtitle: 'Classes' },
  { match: /^\/admin\/schedule/, title: 'My schedule today', subtitle: 'Therapist' },
];
function headerFor(pathname) {
  return HEADERS.find((h) => h.match.test(pathname)) || { title: 'Ahimsa Wellness', subtitle: '' };
}

export function PublicLayout() {
  const { isPatient, isStaff } = useAuth();
  const { pathname } = useLocation();
  const onBookPage = /^\/book/.test(pathname);
  return <div className="wellness-public-shell">
    <a className="wellness-skip" href="#main-content">Skip to content</a>
    <WellnessHeader />
    <main id="main-content" style={{ flex: 1, paddingBottom: isPatient && !isStaff && !onBookPage ? 72 : 0 }}><Outlet /></main>
    {isPatient && !isStaff && !onBookPage && <PatientBottomNav />}
  </div>;
}

const iconStyle = { fontSize: 15, width: 18, textAlign: 'center' };

function NavItem({ to, icon, label }) {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 12px',
        borderRadius: 9,
        fontSize: 13.5,
        fontWeight: 600,
        cursor: 'pointer',
        color: isActive ? c.teal : '#4b524e',
        background: isActive ? c.greenSoft : 'transparent',
        border: `1px solid ${isActive ? 'rgba(28,75,67,.14)' : 'transparent'}`,
      })}
    >
      <span style={iconStyle}>{icon}</span>
      <span>{label}</span>
    </NavLink>
  );
}

function NavGroup({ label, children }) {
  return (
    <>
      <div style={{ fontSize: 10.5, letterSpacing: '.16em', fontWeight: 700, color: c.mutedWarm, padding: '16px 10px 8px' }}>
        {label}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{children}</div>
    </>
  );
}

function PatientBottomNav() {
  const { pathname } = useLocation();
  const active = (re) => re.test(pathname);

  return (
    <nav className="ah-patient-bottom-nav" aria-label="Patient navigation">
      <div className="ah-patient-bottom-nav-inner">
        <NavLink to="/" className={`ah-patient-tab${active(/^\/$/) ? ' active' : ''}`}>
          <span className="ah-patient-tab-icon">⌂</span>
          Home
        </NavLink>
        <NavLink to="/book" className={`ah-patient-tab${active(/^\/book/) ? ' active' : ''}`}>
          <span className="ah-patient-tab-icon">✦</span>
          Book
        </NavLink>
        <NavLink to="/dashboard" className={`ah-patient-tab${active(/^\/dashboard|^\/invoice/) ? ' active' : ''}`}>
          <span className="ah-patient-tab-icon">▤</span>
          Bookings
        </NavLink>
      </div>
    </nav>
  );
}

export function AppLayout() {
  const { isStaff, isPatient, staff, patient, can, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { title, subtitle } = headerFor(pathname);

  const initials = (name = '') =>
    name
      .split(' ')
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();

  const who = isStaff ? staff : patient;
  const patientShell = isPatient && !isStaff;

  return (
    <div className={`ah-app-shell${patientShell ? ' ah-app-shell--patient' : ''}`}>
      <aside className="ah-app-sidebar">
        <div style={{ padding: '20px 18px 16px', borderBottom: `1px solid ${c.borderSoft}` }}>
          <Logo size={44} showWord sub={isStaff ? 'STAFF WORKSPACE' : 'WELLNESS · GURUGRAM'} />
        </div>

        <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 12px' }}>
          {isPatient && (
            <NavGroup label="PATIENT">
              <NavItem to="/book" icon="✦" label="Book a session" />
              <NavItem to="/dashboard" icon="▤" label="My bookings" />
            </NavGroup>
          )}

          {isStaff && (can('bookings.read') || can('bookings.create') || can('services.manage') || can('staff.manage') || can('cases.manage') || can('intake.read') || can('yoga.read')) && (
            <NavGroup label="FRONT DESK & ADMIN">
              {can('bookings.read') && <NavItem to="/admin/today" icon="▤" label="Today's bookings" />}
              {can('bookings.create') && <NavItem to="/admin/new" icon="＋" label="New walk-in" />}
              {(can('intake.read') || can('cases.manage')) && <NavItem to="/admin/cases" icon="☰" label="Case sheets" />}
              {(can('intake.read') || can('cases.manage')) && <NavItem to="/admin/intake-qr" icon="▦" label="Intake QR" />}
              {(can('yoga.read') || can('cases.manage')) && <NavItem to="/admin/yoga-registrations" icon="◯" label="Yoga registrations" />}
              {can('services.manage') && <NavItem to="/admin/packages" icon="◇" label="Packages" />}
              {can('services.manage') && <NavItem to="/admin/services" icon="≡" label="Services & pricing" />}
              {can('staff.manage') && <NavItem to="/admin/staff" icon="◎" label="Staff & permissions" />}
            </NavGroup>
          )}

          {isStaff && can('schedule.own') && (
            <NavGroup label="THERAPIST">
              <NavItem to="/admin/schedule" icon="◷" label="My schedule" />
            </NavGroup>
          )}
        </nav>

        <div
          onClick={() => navigate('/')}
          style={{
            margin: '0 12px 8px',
            padding: '11px 12px',
            borderRadius: 9,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            fontSize: 13,
            fontWeight: 600,
            color: c.teal,
            background: c.greenSoft,
            border: '1px solid rgba(28,75,67,.14)',
          }}
        >
          <span>◱</span> View public site
        </div>
        <div style={{ padding: '12px 16px', borderTop: `1px solid ${c.borderSoft}`, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: c.teal,
              color: c.ivory,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {initials(who?.name)}
          </div>
          <div style={{ lineHeight: 1.2, flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{who?.name}</div>
            <div style={{ fontSize: 11, color: c.muted }}>{isStaff ? staff?.role : 'Patient'}</div>
          </div>
          <span onClick={signOut} title="Sign out" style={{ cursor: 'pointer', color: c.muted, fontSize: 14 }}>
            ⎋
          </span>
        </div>
      </aside>

      <main className="ah-app-main">
        {patientShell && (
          <div className="ah-patient-mobile-header">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: font.serif, fontSize: 17, fontWeight: 500 }}>{title}</div>
              <div style={{ fontSize: 11, color: c.muted }}>{patient?.name}</div>
            </div>
            <button type="button" onClick={signOut} style={{ ...{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${c.line}`, background: '#fff', fontSize: 12, fontWeight: 600, color: c.bodyText, cursor: 'pointer' } }}>
              Sign out
            </button>
          </div>
        )}

        <header className="ah-app-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div style={{ fontFamily: font.serif, fontSize: 19, fontWeight: 500 }}>{title}</div>
            {subtitle && (
              <div className="ah-app-topbar-meta" style={{ fontSize: 11, color: c.muted, borderLeft: `1px solid ${c.line}`, paddingLeft: 12 }}>
                {subtitle}
              </div>
            )}
          </div>
          <div className="ah-app-topbar-meta">
            <div className="ah-app-topbar-domain">ahimsawellnesscentre.com</div>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: c.sage }} />
          </div>
        </header>

        <div className="ah-app-content" style={{ flex: 1, overflowY: 'auto' }}>
          <Outlet />
        </div>

        {patientShell && <PatientBottomNav />}
      </main>
    </div>
  );
}
