import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const LoginPage = () => {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const validateForm = () => {
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!password) {
      return 'Please enter your password.';
    }
    if (mode === 'register') {
      if (!name.trim()) return 'Please enter your full name.';
      if (!/^\d{10}$/.test(phone.trim())) {
        return 'Phone number must be exactly 10 digits.';
      }
      if (password.length < 6) {
        return 'Password must be at least 6 characters long.';
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email: email.trim(), password }
          : { name: name.trim(), email: email.trim(), phone: phone.trim(), password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to sign in. Please check your credentials.');
        return;
      }

      if (mode === 'register') {
        setSuccessMsg('Patient account created. You can now sign in with your email and password.');
        setMode('login');
        setPassword('');
        setShowPassword(false);
        return;
      }

      login({ user: data.user, token: data.token });
      navigate(data.user.role === 'doctor' ? '/doctor' : '/book', { replace: true });
    } catch {
      setError('Unable to connect to MediSlot right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMsg('');
  };

  return (
    <main className="auth-layout page-enter">
      <section>
        <div className="emblem-wrapper" style={{ marginBottom: '20px' }}>
          <div className="emblem-ring" aria-hidden="true" />
          <div className="emblem-ring-inner" aria-hidden="true" />
          <div className="emblem-core" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </div>
        </div>

        <p
          style={{
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontSize: '0.76rem',
            fontWeight: 700,
            color: 'var(--forest)',
            marginBottom: '8px',
          }}
        >
          Multi-Speciality Care Coordination
        </p>
        <h1 className="editorial-accent" style={{ fontSize: '2.35rem', lineHeight: 1.15, marginBottom: '14px' }}>
          Calm, conflict-free clinic scheduling.
        </h1>
        <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.98rem', maxWidth: '450px', marginBottom: '22px' }}>
          Reserve verified 30-minute consultation slots, choose in-person or video visits with a 20%
          discount, and follow your visit status in real time.
        </p>

        <div className="surface-cream" style={{ maxWidth: '450px', display: 'grid', gap: '8px', fontSize: '0.88rem' }}>
          <div style={{ fontWeight: 600, color: 'var(--forest)' }}>What you can do in MediSlot</div>
          <div>1. Browse specialist availability and transparent consultation fees</div>
          <div>2. Book conflict-free morning slots (09:00 – 12:30)</div>
          <div>3. Track check-in, consultation, and completion updates</div>
        </div>
      </section>

      <section className="surface-card">
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }} role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => switchMode('register')}
          >
            Register Patient
          </button>
        </div>

        <h2 style={{ fontSize: '1.45rem', marginBottom: '4px' }}>
          {mode === 'login' ? 'Welcome back' : 'Create patient account'}
        </h2>
        <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.9rem', marginBottom: '18px' }}>
          {mode === 'login'
            ? 'Sign in with your registered email and password.'
            : 'New patients can register below to book clinic appointments.'}
        </p>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}
        {successMsg && (
          <div className="alert alert-success" role="status" style={{ marginBottom: '16px' }}>
            {successMsg}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Patel"
                  autoComplete="name"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="phone">
                  Mobile Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  className="form-control"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  autoComplete="tel"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {mode === 'register' && (
              <span className="form-hint">Must be at least 6 characters long.</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading && <span className="spinner-ring light" aria-hidden="true" />}
            {loading
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign In to MediSlot'
                : 'Create Patient Account'}
          </button>
        </form>
      </section>
    </main>
  );
};

export default LoginPage;
