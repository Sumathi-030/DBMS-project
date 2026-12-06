import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import Container from '../components/Container';
import { TextField } from '../components/Field';
import { InlineAlert } from '../components/feedback';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { DEMO_USER } from '../api/mock/db';
import { USE_MOCK } from '../lib/config';
import { getErrorMessage } from '../lib/errors';

export default function Login() {
  usePageTitle('Sign in');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/projects';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = 'Enter a valid email address.';
    if (!form.password) found.password = 'Enter your password.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setFormError('');
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md rounded-xl border border-ink/15 bg-surface p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Sign in</h1>
        <p className="mt-1.5 text-ink/80">Pick up your projects where you left off.</p>

        {USE_MOCK && (
          <div className="mt-5 rounded-lg bg-tide-50 p-4 text-sm text-tide-700">
            <p>
              Demo mode is on, so no server is needed. Sign in with <strong>{DEMO_USER.email}</strong> and{' '}
              <strong>{DEMO_USER.password}</strong>, or create an account.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => setForm({ email: DEMO_USER.email, password: DEMO_USER.password })}
            >
              Fill in the demo account
            </Button>
          </div>
        )}

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {formError && <InlineAlert>{formError}</InlineAlert>}
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            error={errors.email}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={set('password')}
            error={errors.password}
          />
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink/80">
          New here?{' '}
          <Link to="/register" className="font-semibold text-tide-600 underline underline-offset-2 hover:text-tide-700">
            Create an account
          </Link>
        </p>
      </div>
    </Container>
  );
}
