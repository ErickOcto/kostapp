import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Icon, Logo } from './ui';

const NAV = [
  { to: '/owner', label: 'Dashboard', icon: 'grid', end: true },
  { to: '/owner/rooms', label: 'Rooms', icon: 'door' },
  { to: '/owner/tenants', label: 'Tenants', icon: 'users' },
  { to: '/owner/payments', label: 'Payments', icon: 'card' },
];

export default function OwnerLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false); // close the mobile drawer after navigating
  }

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar__brand"><Logo dark /></div>
        <nav className="sidebar__nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `navlink ${isActive ? 'is-active' : ''}`}>
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__foot">
          <div className="sidebar__user">
            <strong>{user?.name}</strong>
            <span>Property owner</span>
          </div>
          <button type="button" className="navlink" onClick={logout}><Icon name="logout" /> Logout</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="shell__main">
        <div className="mobilebar">
          <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={20} /></button>
          <Logo />
        </div>
        <Outlet />
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
