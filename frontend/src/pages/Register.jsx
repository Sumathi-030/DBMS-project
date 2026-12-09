import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import Container from '../components/Container';
import { TextField } from '../components/Field';
import { InlineAlert } from '../components/feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import usePageTitle from '../hooks/usePageTitle';
import { getErrorMessage } from '../lib/errors';

export default function Register() {
  usePageTitle('Create an account');
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.username.trim()) found.username = 'Enter a username.';
    else if (form.username.trim().length > 50) found.username = 'Keep your username under 50 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = 'Enter a valid email address.';
    if (form.password.length < 8) found.password = 'Use at least 8 characters.';
    if (form.confirm !== form.password) found.confirm = "The passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setFormError('');
    try {
      await register({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      toast.success('Account created. Start by creating a project.');
      navigate('/projects', { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md rounded-xl border border-ink/15 bg-surface p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Create an account</h1>
        <p className="mt-1.5 text-ink/80">Save your projects, patterns and favourite tutorials.</p>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {formError && <InlineAlert>{formError}</InlineAlert>}
          <TextField
            label="Username"
            autoComplete="username"
            value={form.username}
            onChange={set('username')}
            error={errors.username}
            maxLength={50}
          />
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
            autoComplete="new-password"
            hint="At least 8 characters."
            value={form.password}
            onChange={set('password')}
            error={errors.password}
          />
          <TextField
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={set('confirm')}
            error={errors.confirm}
          />
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink/80">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-tide-600 underline underline-offset-2 hover:text-tide-700">
            Sign in
          </Link>
        </p>
      </div>
    </Container>
  );
}
