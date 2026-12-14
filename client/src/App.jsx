import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AdminLayout } from './components/layout/AdminLayout.jsx';
import { GuestOnly, RequireRole } from './components/layout/RequireRole.jsx';
import { SiteLayout } from './components/layout/SiteLayout.jsx';
import { LoadingBlock } from './components/ui/States.jsx';
import CitizenDashboard from './pages/citizen/CitizenDashboard.jsx';
import ComplaintStatusPage from './pages/citizen/ComplaintStatusPage.jsx';
import MyComplaints from './pages/citizen/MyComplaints.jsx';
import ReceiptPage from './pages/citizen/ReceiptPage.jsx';
import ReportIssue from './pages/citizen/ReportIssue.jsx';
import TrackComplaint from './pages/citizen/TrackComplaint.jsx';
import Landing from './pages/public/Landing.jsx';
import Login from './pages/public/Login.jsx';
import NotFound from './pages/public/NotFound.jsx';
import Register from './pages/public/Register.jsx';

// The admin console (charts, maps) is loaded only for administrators.
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminComplaints = lazy(() => import('./pages/admin/AdminComplaints.jsx'));
const AdminComplaintDetail = lazy(() => import('./pages/admin/AdminComplaintDetail.jsx'));
const AdminMap = lazy(() => import('./pages/admin/AdminMap.jsx'));
const AdminDepartments = lazy(() => import('./pages/admin/AdminDepartments.jsx'));
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics.jsx'));
const AdminSms = lazy(() => import('./pages/admin/AdminSms.jsx'));

export default function App() {
  return (
    <Suspense fallback={<LoadingBlock className="py-32" />}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Landing />} />
          <Route element={<GuestOnly />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
          </Route>
          <Route path="citizen" element={<RequireRole role="citizen" />}>
            <Route index element={<CitizenDashboard />} />
            <Route path="report" element={<ReportIssue />} />
            <Route path="receipt/:complaintId" element={<ReceiptPage />} />
            <Route path="complaints" element={<MyComplaints />} />
            <Route path="complaints/:complaintId" element={<ComplaintStatusPage />} />
            <Route path="track" element={<TrackComplaint />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="admin" element={<RequireRole role="admin" />}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="complaints" element={<AdminComplaints />} />
            <Route path="complaints/:id" element={<AdminComplaintDetail />} />
            <Route path="map" element={<AdminMap />} />
            <Route path="departments" element={<AdminDepartments />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="sms" element={<AdminSms />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
