import { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Loader2, User, Store, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../api/client';
import { isFirebaseClientConfigured } from '../config/firebase';
import BrandLogo from '../components/BrandLogo';

const ROLES = [
  { value: 'customer', label: 'Customer', icon: User },
  { value: 'seller', label: 'Seller', icon: Store },
  { value: 'admin', label: 'Admin', icon: ShieldCheck },
];

const getHomeRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'seller') return '/seller';
  return '/upload';
};

export default function AuthPage({ defaultMode = 'login' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register, loginWithFirebase, isAuthenticated, user } = useAuth();

  const [mode, setMode] = useState(defaultMode);
  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(location.pathname === '/register' ? 'register' : 'login');
  }, [location.pathname]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target = location.state?.from?.pathname || getHomeRouteForRole(user.role);
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'register' && name.trim().length < 2) {
      toast.error('Enter your name (min 2 characters).');
      return;
    }
    if (!email.trim() || !password) {
      toast.error('Email and password are required.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      let signedUser;
      if (mode === 'register') {
        signedUser = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          ...(role === 'seller' && storeName.trim() ? { storeName: storeName.trim() } : {}),
          ...(role === 'admin' && adminCode.trim() ? { adminCode: adminCode.trim() } : {}),
        });
        toast.success('Account created.');
      } else {
        signedUser = await login({ email: email.trim(), password, role });
        toast.success(`Signed in as ${signedUser.role}.`);
      }
      navigate(getHomeRouteForRole(signedUser.role), { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseClientConfigured()) {
      toast.error('Add VITE_FIREBASE_* keys in client/.env to enable Google Sign-In.');
      return;
    }
    setSubmitting(true);
    try {
      const signedUser = await loginWithFirebase(role);
      toast.success(`Signed in as ${signedUser.role}.`);
      navigate(getHomeRouteForRole(signedUser.role), { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Google Sign-In failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-10">
      <div className="glass-panel w-full rounded-3xl p-6 sm:p-8">
        <div className="text-center">
          <div className="flex justify-center">
            <BrandLogo showWordmark={false} size="lg" />
          </div>
          <h1 className="mt-4 font-editorial text-3xl font-semibold text-stone-900">
            {mode === 'register' ? 'Create Account' : 'Sign In'}
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Choose your portal role.
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="mt-5 grid grid-cols-2 rounded-full bg-sand/80 p-1">
          <Link
            to="/login"
            className={`rounded-full py-2 text-center text-xs font-semibold transition ${
              mode === 'login' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'
            }`}
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className={`rounded-full py-2 text-center text-xs font-semibold transition ${
              mode === 'register' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'
            }`}
          >
            Create Account
          </Link>
        </div>

        {/* Role Portal Selector */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {ROLES.map((item) => {
            const Icon = item.icon;
            const active = role === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setRole(item.value)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'border-stone-900 bg-stone-900 text-white shadow-sm'
                    : 'border-stone-200/80 bg-white/60 text-stone-600 hover:border-stone-400 hover:text-stone-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aanya Kapoor"
                required
                className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && role === 'seller' && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Boutique / Brand Name
              </label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Zari & Silk Studio"
                className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && role === 'admin' && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Admin Invite Code
              </label>
              <input
                type="password"
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="Enter ADMIN_INVITE_CODE"
                required
                className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Min 6 characters' : 'Password'}
              required
              minLength={mode === 'register' ? 6 : 1}
              className="w-full rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'register'
              ? `Register as ${role.charAt(0).toUpperCase() + role.slice(1)}`
              : `Sign In as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
          </button>
        </form>

        <div className="mt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="glass-pill flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-stone-800 transition hover:border-stone-900 disabled:opacity-60"
          >
            Continue with Google (Firebase)
          </button>
        </div>
      </div>
    </div>
  );
}
