import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Logo from '../components/Logo.jsx';
import Field from '../components/Field.jsx';

export default function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setError('');
    try {
      await register(form);
      navigate('/readings');
    } catch (err) {
      if (Object.keys(err.errors || {}).length) setErrors(err.errors);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <Logo />
        <h1>Create your account</h1>
        <p className="muted">Your readings are private: only you can see them.</p>
        {error && <p className="banner error-banner" role="alert">{error}</p>}
        <Field id="name" label="Name" error={errors.name}>
          <input id="name" autoComplete="name" value={form.name} onChange={set('name')} />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field id="password" label="Password" error={errors.password} hint="At least 8 characters.">
          <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        <button type="submit" className="primary" disabled={busy}>{busy ? 'Creating account…' : 'Sign up'}</button>
        <p className="muted small">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
