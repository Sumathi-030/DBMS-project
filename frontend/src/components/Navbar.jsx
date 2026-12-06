import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cx } from '../lib/cx';
import { buttonClasses } from './Button';
import Container from './Container';
import Logo from './Logo';

const LINKS = [
  { to: '/projects', label: 'Projects' },
  { to: '/yarns', label: 'Yarns' },
  { to: '/tutorials', label: 'Tutorials' },
];

const desktopLink = ({ isActive }) =>
  cx(
    'rounded-full px-4 py-2 text-sm font-bold transition-colors',
    isActive ? 'bg-lilac-100 text-ink' : 'text-ink/70 hover:bg-lilac-50 hover:text-ink',
  );

const mobileLink = ({ isActive }) =>
  cx(
    'block rounded-lg px-3 py-3 text-base font-bold',
    isActive ? 'bg-lilac-100 text-ink' : 'text-ink/80 hover:bg-lilac-50 hover:text-ink',
  );

export default function Navbar() {
  const { user, isAuthed, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const signOut = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-surface">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Logo />
          {isAuthed && (
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} className={desktopLink}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          )}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthed ? (
            <>
              <span
                className="inline-flex max-w-[15rem] items-center gap-1.5 rounded-full bg-tide-50 px-3 py-1.5 text-xs font-bold text-tide-700"
                title={user?.email}
              >
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{user?.email}</span>
              </span>
              <button type="button" onClick={signOut} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
                Sign in
              </Link>
              <Link to="/register" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="-mr-2 rounded-lg p-2 text-ink hover:bg-lilac-50 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </Container>

      {open && (
        <div id="mobile-menu" className="border-t border-ink/10 bg-surface md:hidden">
          <Container className="space-y-1 py-3">
            {isAuthed ? (
              <>
                {LINKS.map((l) => (
                  <NavLink key={l.to} to={l.to} className={mobileLink}>
                    {l.label}
                  </NavLink>
                ))}
                <p className="truncate px-3 pt-3 text-sm text-ink/70">{user?.email}</p>
                <button type="button" onClick={signOut} className={`${mobileLink({ isActive: false })} w-full text-left`}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={mobileLink}>
                  Sign in
                </NavLink>
                <NavLink to="/register" className={mobileLink}>
                  Create account
                </NavLink>
              </>
            )}
          </Container>
        </div>
      )}
    </header>
  );
}
