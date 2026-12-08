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
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const validateForm = () => {
    if (!email.trim() || !password) {
      return 'Email and password are required.';
    }
    if (mode === 'register') {
      if (!name.trim()) return 'Full name is required.';
      if (!/^\d{10}$/.test(phone.trim())) return 'Phone number must be exactly 10 digits.';
      if (password.length < 6) return 'Password must be at least 6 characters.';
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
        setError(data.message || 'Authentication failed. Please check your details.');
        return;
      }

      if (mode === 'register') {
        setSuccessMsg('Account created successfully. Please sign in with your credentials.');
        setMode('login');
        setPassword('');
        return;
      }

      login({ user: data.user, token: data.token });
      navigate(data.user.role === 'doctor' ? '/doctor' : '/book', { replace: true });
    } catch {
      setError('Unable to reach MediSlot server. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-layout page-enter">
      <section>
        <div className="emblem-wrapper" style={{ marginBottom: '22px' }}>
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
            letterSpacing: '0.1em',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: 'var(--forest)',
            marginBottom: '10px',
          }}
        >
          Multi-Speciality Care Coordination
        </p>
        <h1 style={{ fontSize: '3.1rem', lineHeight: 1.06, marginBottom: '16px' }}>
          Calm, conflict-free clinic scheduling.
        </h1>
        <p style={{ color: 'var(--charcoal-muted)', fontSize: '1.02rem', maxWidth: '460px' }}>
          Book verified time slots with specialists, choose in-person or discounted video
          consultations, and track your visit status in real time.
        </p>

        <div
          className="surface-cream"
          style={{ marginTop: '28px', maxWidth: '460px', fontSize: '0.88rem' }}
        >
          <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--forest)' }}>
            Seeded Clinic Accounts
          </strong>
          <div>Patient: <code>patient@medislot.in</code> / <code>Patient@123</code></div>
          <div>Doctor: <code>doctor@medislot.in</code> / <code>Doctor@123</code></div>
        </div>
      </section>

      <section className="surface-card">
        <div style={{ display: 'flex', gap: '8px', marginBottom: '22px' }}>
          <button
            type="button"
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
          >
            Register Patient
          </button>
        </div>

        <h2 style={{ fontSize: '1.8rem', marginBottom: '6px' }}>
          {mode === 'login' ? 'Welcome back' : 'Create patient account'}
        </h2>
        <p style={{ color: 'var(--charcoal-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
          {mode === 'login'
            ? 'Enter your credentials to access your MediSlot portal.'
            : 'Register as a patient to book and manage clinic appointments.'}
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
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="phone">
                  Phone Number (10 digits)
                </label>
                <input
                  id="phone"
                  type="tel"
                  className="form-control"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  maxLength={10}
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
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading && <span className="spinner-ring light" aria-hidden="true" />}
            {loading
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign In to MediSlot'
                : 'Register Account'}
          </button>
        </form>
      </section>
    </main>
  );
};

export default LoginPage;
