import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getError } from '../api/client';
import PasswordInput from '../components/PasswordInput.jsx';
import { Field } from './AuthPages.jsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFieldError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setDone(data);
    } catch (err) {
      const { message, fields } = getError(err);
      if (fields.email) setFieldError(fields.email);
      else setError(message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <section className="nb-card bg-mint">
          <h1 className="text-2xl font-bold">📬 Check your email</h1>
          <p className="mt-2 font-medium">{done.message}</p>
          <p className="mt-2 text-sm font-medium">The link works for 1 hour and can be used once.</p>
        </section>

        {/* Only appears when the server has no email service set up (local development) */}
        {done.devResetToken && (
          <section className="nb-card bg-sun">
            <p className="font-bold">Development mode</p>
            <p className="mt-1 font-medium">No email server is configured, so here is your reset link directly:</p>
            <Link to={`/reset-password/${done.devResetToken}`} className="nb-btn mt-3 bg-white">Reset my password →</Link>
          </section>
        )}
        <Link to="/login" className="font-bold underline">← Back to log in</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={submit} className="nb-card flex flex-col gap-4" noValidate>
        <h1 className="text-3xl font-bold">Forgot password?</h1>
        <p className="font-medium">Enter your email and we will send you a link to choose a new password.</p>
        <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError} autoComplete="email" />
        {error && <p className="border-3 border-ink bg-rose px-3 py-2 font-bold" role="alert">{error}</p>}
        <button className="nb-btn bg-sky" disabled={busy || !email.trim()}>{busy ? 'Sending...' : 'Send reset link'}</button>
        <Link to="/login" className="font-bold underline">← Back to log in</Link>
      </form>
    </div>
  );
}

export function ResetPasswordPage() {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldError('');
    if (password !== confirm) return setFieldError('Passwords do not match.');
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      const { message, fields } = getError(err);
      if (fields.password) setFieldError(fields.password);
      else setError(message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-md">
        <section className="nb-card bg-mint">
          <h1 className="text-2xl font-bold">✅ Password updated</h1>
          <p className="mt-2 font-medium">You can now log in with your new password.</p>
          <Link to="/login" className="nb-btn mt-4 bg-white">Go to log in</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={submit} className="nb-card flex flex-col gap-4" noValidate>
        <h1 className="text-3xl font-bold">Choose a new password</h1>
        <PasswordInput label="New password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <PasswordInput label="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={fieldError} autoComplete="new-password" />
        {error && (
          <div className="border-3 border-ink bg-rose px-3 py-2 font-bold" role="alert">
            <p>{error}</p>
            <Link to="/forgot-password" className="underline">Request a new link</Link>
          </div>
        )}
        <button className="nb-btn bg-mint" disabled={busy || !password || !confirm}>{busy ? 'Saving...' : 'Update password'}</button>
      </form>
    </div>
  );
}
