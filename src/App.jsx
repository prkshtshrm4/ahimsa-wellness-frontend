import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { PublicLayout, AppLayout } from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';

import Booking from './pages/Booking.jsx';
import Login from './pages/Login.jsx';
import StaffLogin from './pages/StaffLogin.jsx';
import Dashboard from './pages/Dashboard.jsx';
import InvoiceView from './pages/InvoiceView.jsx';
import AdminToday from './pages/AdminToday.jsx';
import AdminNewBooking from './pages/AdminNewBooking.jsx';
import AdminPackages from './pages/AdminPackages.jsx';
import AdminServices from './pages/AdminServices.jsx';
import AdminStaff from './pages/AdminStaff.jsx';
import TherapistSchedule from './pages/TherapistSchedule.jsx';
import Forbidden from './pages/Forbidden.jsx';
import LinkPhone from './pages/LinkPhone.jsx';
import Intake from './pages/Intake.jsx';
import AdminCases from './pages/AdminCases.jsx';
import AdminIntakeQr from './pages/AdminIntakeQr.jsx';
import Review from './pages/Review.jsx';
import YogaRegistration from './pages/YogaRegistration.jsx';
import AdminYogaRegistrations from './pages/AdminYogaRegistrations.jsx';

function RequireAuth({ children }) {
  const { identity, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner center />;
  if (!identity) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

function RequireStaff({ module, modules, children }) {
  const { identity, loading, isStaff, can, canAny } = useAuth();
  if (loading) return <Spinner center />;
  if (!identity) return <Navigate to="/staff/login" replace />;
  if (!isStaff) return <Navigate to="/dashboard" replace />;
  const required = modules?.length ? modules : module ? [module] : [];
  if (required.length && !canAny(...required) && !(required.length === 1 && can(required[0]))) {
    return <Forbidden module={required[0]} />;
  }
  return children;
}

/** The homepage is its own page (index.html, home/). Moving to "/" inside this app loads it from the server. */
function Homepage() {
  useEffect(() => { window.location.reload(); }, []);
  return <Spinner center />;
}

export default function App() {
  return (
    <Routes>
      {/* Standalone QR flows — no site chrome */}
      <Route path="/intake" element={<Intake />} />
      <Route path="/review" element={<Review />} />
      <Route path="/yogaregistration" element={<YogaRegistration />} />

      <Route index element={<Homepage />} />

      {/* Public */}
      <Route element={<PublicLayout />}>
        <Route path="/book" element={<Booking />} />
        <Route path="/login" element={<Login />} />
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route
          path="/link-phone"
          element={
            <RequireAuth>
              <LinkPhone />
            </RequireAuth>
          }
        />
      </Route>

      {/* Authenticated workspace */}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/invoice/:id" element={<InvoiceView />} />
        <Route path="/admin/today" element={<RequireStaff module="bookings.read"><AdminToday /></RequireStaff>} />
        <Route path="/admin/new" element={<RequireStaff module="bookings.create"><AdminNewBooking /></RequireStaff>} />
        <Route path="/admin/packages" element={<RequireStaff module="services.manage"><AdminPackages /></RequireStaff>} />
        <Route path="/admin/services" element={<RequireStaff module="services.manage"><AdminServices /></RequireStaff>} />
        <Route path="/admin/staff" element={<RequireStaff module="staff.manage"><AdminStaff /></RequireStaff>} />
        <Route path="/admin/cases" element={<RequireStaff modules={['intake.read', 'cases.manage']}><AdminCases /></RequireStaff>} />
        <Route path="/admin/cases/:id" element={<RequireStaff modules={['intake.read', 'cases.manage']}><AdminCases /></RequireStaff>} />
        <Route path="/admin/intake-qr" element={<RequireStaff modules={['intake.read', 'cases.manage']}><AdminIntakeQr /></RequireStaff>} />
        <Route path="/admin/yoga-registrations" element={<RequireStaff modules={['yoga.read', 'cases.manage']}><AdminYogaRegistrations /></RequireStaff>} />
        <Route path="/admin/yoga-registrations/:id" element={<RequireStaff modules={['yoga.read', 'cases.manage']}><AdminYogaRegistrations /></RequireStaff>} />
        <Route path="/admin/schedule" element={<RequireStaff module="schedule.own"><TherapistSchedule /></RequireStaff>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
