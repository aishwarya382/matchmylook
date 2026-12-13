import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Camera, Bookmark, Store, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const role = user?.role || 'customer';
  const homePath = role === 'admin' ? '/admin' : role === 'seller' ? '/seller' : '/upload';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
      isActive ? 'text-stone-900' : 'text-stone-500 hover:text-stone-900'
    }`;

  return (
    <header className="glass-nav sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to={isAuthenticated ? homePath : '/'}
          className="inline-flex items-center"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 md:flex">
          {isAuthenticated ? (
            <>
              {role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </NavLink>
              )}
              {(role === 'seller' || role === 'admin') && (
                <NavLink to="/seller" className={navLinkClass}>
                  <Store className="h-4 w-4" />
                  Seller Studio
                </NavLink>
              )}
              <NavLink to="/upload" className={navLinkClass}>
                <Camera className="h-4 w-4" />
                Style Dress
              </NavLink>
              <NavLink to="/looks" className={navLinkClass}>
                <Bookmark className="h-4 w-4" />
                My Looks
              </NavLink>
              <div className="h-4 w-px bg-stone-300" />
              <span className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-stone-700">
                {role}
              </span>
              <span className="text-sm font-medium text-stone-800">
                {user?.name?.split(' ')[0]}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Sign in
              </NavLink>
              <Link
                to="/register"
                className="rounded-full bg-stone-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-stone-800"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 text-stone-700 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="glass-panel border-t border-white/70 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2.5">
            {isAuthenticated ? (
              <>
                <div className="flex items-center justify-between rounded-xl bg-white/60 px-3.5 py-2 text-xs text-stone-600">
                  <span className="truncate font-semibold text-stone-900">{user?.email}</span>
                  <span className="rounded-full bg-stone-900 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                    {role}
                  </span>
                </div>
                {role === 'admin' && (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-stone-800 hover:bg-white/60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </NavLink>
                )}
                {(role === 'seller' || role === 'admin') && (
                  <NavLink
                    to="/seller"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-stone-800 hover:bg-white/60"
                  >
                    <Store className="h-4 w-4" />
                    Seller Studio
                  </NavLink>
                )}
                <NavLink
                  to="/upload"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-stone-800 hover:bg-white/60"
                >
                  <Camera className="h-4 w-4" />
                  Style Dress
                </NavLink>
                <NavLink
                  to="/looks"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-stone-800 hover:bg-white/60"
                >
                  <Bookmark className="h-4 w-4" />
                  My Looks
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="mt-1 flex items-center justify-center gap-2 rounded-full border border-stone-300 py-2 text-sm font-medium text-stone-800"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-center text-sm font-medium text-stone-800 hover:bg-white/60"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-stone-900 py-2.5 text-center text-sm font-medium text-white"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
