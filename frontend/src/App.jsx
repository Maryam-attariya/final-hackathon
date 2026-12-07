import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homeFor } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Track from './pages/Track';
import Services from './pages/customer/Services';
import BookService from './pages/customer/BookService';
import MyBookings from './pages/customer/MyBookings';
import BookingDetail from './pages/BookingDetail';
import Receipt from './pages/Receipt';
import Wallet from './pages/customer/Wallet';
import ProviderJobs from './pages/provider/ProviderJobs';
import ProviderProfile from './pages/provider/ProviderProfile';
import Availability from './pages/provider/Availability';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProviders from './pages/admin/AdminProviders';
import AdminBookings from './pages/admin/AdminBookings';
import AdminUsers from './pages/admin/AdminUsers';
import AdminReference from './pages/admin/AdminReference';
import HelpCentre from './pages/HelpCentre';

function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homeFor(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/track/:trackingNo" element={<Track />} />
      <Route element={<ProtectedRoute roles={['customer']} />}>
        <Route path="/services" element={<Services />} />
        <Route path="/book/:serviceId" element={<BookService />} />
        <Route path="/bookings" element={<MyBookings />} />
        <Route path="/bookings/:id" element={<BookingDetail />} />
        <Route path="/bookings/:id/receipt" element={<Receipt />} />
        <Route path="/wallet" element={<Wallet />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/help" element={<HelpCentre />} />
      </Route>

      <Route element={<ProtectedRoute roles={['provider']} />}>
        <Route path="/provider" element={<ProviderJobs />} />
        <Route path="/provider/jobs/:id" element={<BookingDetail />} />
        <Route path="/provider/profile" element={<ProviderProfile />} />
        <Route path="/provider/availability" element={<Availability />} />
      </Route>

      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/providers" element={<AdminProviders />} />
        <Route path="/admin/bookings" element={<AdminBookings />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/reference" element={<AdminReference />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
