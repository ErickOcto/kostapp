import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../lib/auth';
import { Button, Field, Logo } from '../components/ui';

function AuthShell({ children }) {
  return (
    <div className="auth">
      <section className="auth__hero">
        <Logo inverse />
        <div>
          <h2>Rooms, tenants and rent in one place.</h2>
          <p>Owners track every room and payment. Tenants check their bill and upload proof of payment.</p>
        </div>
        <small>Boarding house management</small>
      </section>
      <section className="auth__panel">
        <div className="auth__form">{children}</div>
        <small className="auth__note">Sample dataset active · <Link to="/members">Meet the team</Link></small>
      </section>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.identifier, form.password);
      navigate(homeFor(user), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <h1>Welcome back</h1>
      <p className="muted">Log in to your account</p>
      <form onSubmit={submit} className="stack">
        <Field label="Email or username">
          <input required autoComplete="username" placeholder="owner@kostapp.id" value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
        </Field>
        <Field label="Password">
          <input required type="password" autoComplete="current-password" placeholder="Enter your password"
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        {error && <div className="alert alert--danger">{error}</div>}
        <Button type="submit" size="lg" block disabled={busy}>{busy ? 'Logging in…' : 'Login'}</Button>
      </form>
      <p className="center muted">Don&apos;t have an account? <Link to="/register">Register</Link></p>
      <div className="demo-box">
        <strong>Sample accounts (in-memory demo data)</strong>
        <span>Owner: owner@kostapp.id / owner123</span>
        <span>Tenant: andi@email.com / andi123</span>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'tenant' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    setBusy(true);
    try {
      const user = await register(form);
      navigate(homeFor(user), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <h1>Create an account</h1>
      <p className="muted">Sign up as a kost owner or a tenant</p>
      <form onSubmit={submit} className="stack">
        <Field label="Full name"><input required placeholder="Andi Pratama" value={form.name} onChange={set('name')} /></Field>
        <Field label="Email"><input required type="email" placeholder="name@email.com" value={form.email} onChange={set('email')} /></Field>
        <Field label="Password">
          <input required type="password" minLength={6} placeholder="At least 6 characters" value={form.password} onChange={set('password')} />
        </Field>
        <fieldset className="field">
          <legend className="field__label">I am a</legend>
          <div className="radio-cards">
            {['owner', 'tenant'].map((r) => (
              <label key={r} className={`radio-card ${form.role === r ? 'is-checked' : ''}`}>
                <input type="radio" name="role" value={r} checked={form.role === r} onChange={set('role')} />
                {r === 'owner' ? 'Owner' : 'Tenant'}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <div className="alert alert--danger">{error}</div>}
        <Button type="submit" size="lg" block disabled={busy}>{busy ? 'Creating account…' : 'Register'}</Button>
      </form>
      <p className="center muted">Already have an account? <Link to="/login">Login</Link></p>
    </AuthShell>
  );
}
