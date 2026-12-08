import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!form.email || !form.password) return setError('Email and password are required');
    if (mode === 'register' && !form.name.trim()) return setError('Name is required');
    if (mode === 'register' && form.phone && !/^\d{10}$/.test(form.phone)) {
      return setError('Phone must be a 10-digit number');
    }
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: form });
        setMode('login');
        setInfo('Registration successful. Please log in.');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });
        login(data.user, data.token);
        navigate(data.user.role === 'doctor' ? '/doctor' : '/book');
      }
    } catch (err) {
      setError(err.errors?.[0] || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card form" onSubmit={handleSubmit} noValidate>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create patient account'}</h2>
        <p className="muted">MediSlot Clinic · book and track your appointments</p>
        {info && <div className="alert alert-ok">{info}</div>}
        {error && <div className="alert alert-err" role="alert">{error}</div>}
        {mode === 'register' && (
          <label>Full name<input value={form.name} onChange={set('name')} /></label>
        )}
        <label>Email<input type="email" value={form.email} onChange={set('email')} /></label>
        <label>Password
          <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={set('password')} />
        </label>
        <label className="radio">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} /> Show password
        </label>
        {mode === 'register' && (
          <label>Phone (10 digits)<input value={form.phone} onChange={set('phone')} inputMode="numeric" maxLength={10} /></label>
        )}
        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}
        </button>
        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setInfo(''); }}>
          {mode === 'login' ? 'New patient? Create an account' : 'Already registered? Login'}
        </button>
      </form>
    </div>
  );
}
