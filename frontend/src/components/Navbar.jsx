import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { fmtDateTime } from './ui';

const links = {
  customer: [['/services', 'Services'], ['/bookings', 'My bookings'], ['/wallet', 'Wallet'], ['/help', 'Help']],
  provider: [['/provider', 'Jobs'], ['/provider/profile', 'My profile'], ['/provider/availability', 'Availability'], ['/help', 'Help']],
  admin: [['/admin', 'Dashboard'], ['/admin/providers', 'Providers'], ['/admin/bookings', 'Bookings'], ['/admin/users', 'Users'], ['/admin/reference', 'Reference data'], ['/help', 'Help']],
};

function Bell() {
  const { notifications, unreadCount, markRead, markAllRead } = useSocket();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const openItem = async (n) => {
    if (!n.isRead) await markRead(n._id);
    setOpen(false);
    if (n.booking) navigate(user.role === 'provider' ? `/provider/jobs/${n.booking}` : user.role === 'admin' ? '/admin/bookings' : `/bookings/${n.booking}`);
  };

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-full p-2 hover:bg-slate-100" aria-label="Notifications">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" /></svg>
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <span className="text-sm font-semibold">Notifications</span>
            <button onClick={markAllRead} className="text-xs font-medium text-brand-700 hover:underline">Mark all read</button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 && <p className="p-6 text-center text-sm text-slate-500">Nothing yet</p>}
            {notifications.map((n) => (
              <button key={n._id} onClick={() => openItem(n)} className={`block w-full border-b px-4 py-3 text-left hover:bg-slate-50 ${n.isRead ? '' : 'bg-brand-50'}`}>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                  <span className="text-sm font-semibold">{n.title}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">{fmtDateTime(n.createdAt)}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link to={user ? homeFor(user.role) : '/'} className="flex items-center gap-2 text-lg font-extrabold text-brand-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">S</span> Sahulat
        </Link>
        <nav className="flex flex-1 flex-wrap gap-1">
          {user && links[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/provider' || to === '/admin'}
              className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <div className="flex items-center gap-3">
            <span title={connected ? 'Live updates connected' : 'Offline'} className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <Bell />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-[11px] uppercase tracking-wide text-slate-400">{user.role}</p>
            </div>
            <button className="btn-outline" onClick={() => { logout(); navigate('/login'); }}>Logout</button>
          </div>
        )}
      </div>
    </header>
  );
}
