import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from '../store.jsx';
import { ErrorBoundary, Mock } from './ui.jsx';

export default function Layout() {
  const { user, logout, resetDemo } = useStore();
  const [q, setQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false); // close the phone menu after navigating
  }, [pathname]);

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <a
        className="sr-only skip-link"
        href="#main"
        onClick={(e) => {
          // HashRouter owns the URL hash, so move focus by hand instead of following the anchor.
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header__bar">
          <Link className="site-header__brand" to="/">BCS</Link>
          <button type="button" className="menu-toggle btn btn--sm" aria-expanded={menuOpen} aria-controls="site-nav" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? 'Close' : 'Menu'}
          </button>
          <nav className={`site-nav ${menuOpen ? 'site-nav--open' : ''}`} id="site-nav" aria-label="Main">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/fees">Fees</NavLink>
            <NavLink to="/volunteer">Volunteer</NavLink>
            <form role="search" onSubmit={onSearch}>
              <label className="sr-only" htmlFor="site-search">Search services</label>
              <input id="site-search" type="search" placeholder="Search services, classes…" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="submit">Search</button>
            </form>
            {user ? (
              <>
                {user.role === 'staff' && <NavLink to="/staff">Staff tools</NavLink>}
                {user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
                {user.role === 'admin' && <NavLink to="/staff">Staff tools</NavLink>}
                <NavLink to="/account">My account</NavLink>
                <span className="site-nav__user">{user.name}</span>
                <button
                  className="link-btn"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/signin">Sign in</NavLink>
            )}
          </nav>
        </div>
        <div className="banner">
          <h1>Best Community Service</h1>
        </div>
      </header>
      <ErrorBoundary resetKey={pathname}>
        <Outlet />
      </ErrorBoundary>
      <footer className="site-footer">
        <span>Best Community Service · 100 Main Street · (515) 555-0100 · Demo prototype — all data is fake. <Mock what="All data is fake and stored only in this browser" /></span>
        <button
          onClick={() => {
            resetDemo();
            navigate('/');
          }}
        >
          Reset demo data
        </button>
      </footer>
    </>
  );
}
