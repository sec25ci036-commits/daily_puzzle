import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getError } from '../api/client';
import PasswordInput from '../components/PasswordInput.jsx';

export function Field({ label, error, ...props }) {
  return (
    <label className="flex flex-col gap-1 font-bold">
      {label}
      <input className="nb-input" {...props} />
      {error && <span className="text-sm">⚠️ {error}</span>}
    </label>
  );
}

function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFields({});
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      const { message, fields } = getError(err);
      setError(message);
      setFields(fields);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={submit} className="nb-card flex flex-col gap-4" noValidate>
        <h1 className="text-3xl font-bold">{isRegister ? 'Create account' : 'Log in'}</h1>
        {isRegister && <Field label="Name" value={form.name} onChange={set('name')} error={fields.name} autoComplete="name" />}
        <Field label="Email" type="email" value={form.email} onChange={set('email')} error={fields.email} autoComplete="email" />
        <div>
          <PasswordInput
            label="Password"
            value={form.password}
            onChange={set('password')}
            error={fields.password}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          {!isRegister && (
            <Link to="/forgot-password" className="mt-2 inline-block font-bold underline">Forgot password?</Link>
          )}
        </div>
        {error && !Object.keys(fields).length && (
          <p className="border-3 border-ink bg-rose px-3 py-2 font-bold" role="alert">{error}</p>
        )}
        <button className="nb-btn bg-mint" disabled={busy}>{busy ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="font-medium">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link className="font-bold underline" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </form>
    </div>
  );
}

export const LoginPage = () => <AuthForm mode="login" />;
export const RegisterPage = () => <AuthForm mode="register" />;
