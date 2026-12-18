import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, Mail, Phone, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Checkbox, Field, Input, PasswordInput } from '../components/ui/Form';
import { Progress } from '../components/ui/Progress';

interface FormState {
  name: string;
  email: string;
  company: string;
  phone: string;
  password: string;
  confirm: string;
}

type Errors = Partial<Record<keyof FormState | 'terms', string>>;

const initial: FormState = { name: '', email: '', company: '', phone: '', password: '', confirm: '' };

function passwordScore(pw: string): number {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(initial);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const score = useMemo(() => passwordScore(form.password), [form.password]);

  const validate = (): boolean => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid work email.';
    if (!form.company.trim()) next.company = 'Enter your company name.';
    if (form.phone && !/^[+\d][\d\s-]{7,15}$/.test(form.phone)) next.phone = 'Enter a valid phone number.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    else if (!/[0-9]/.test(form.password)) next.password = 'Include at least one number.';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.';
    if (!terms) next.terms = 'Accept the terms to continue.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;
    setSubmitting(true);
    const result = await signup({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      company: form.company.trim(),
      phone: form.phone.trim(),
      password: form.password,
    });
    setSubmitting(false);
    if (result.ok) {
      navigate('/verify-email', { state: { email: form.email.trim().toLowerCase() } });
    } else {
      setSubmitError(result.error || 'Unable to create your account.');
    }
  };

  return (
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight text-ink-900">Create your account</h1>
      <p className="mt-1.5 text-[13.5px] text-muted">
        Start building voice agents. Free trial minutes are included.
      </p>

      {submitError && (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-[12.5px] text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name} required>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Rohan Sharma"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            leadingIcon={<User className="h-4 w-4" />}
            invalid={!!errors.name}
          />
        </Field>

        <Field label="Work email" htmlFor="email" error={errors.email} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            leadingIcon={<Mail className="h-4 w-4" />}
            invalid={!!errors.email}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name" htmlFor="company" error={errors.company} required>
            <Input
              id="company"
              autoComplete="organization"
              placeholder="Meridian Finserv"
              value={form.company}
              onChange={(e) => set('company', e.target.value)}
              leadingIcon={<Building2 className="h-4 w-4" />}
              invalid={!!errors.company}
            />
          </Field>
          <Field label="Phone number" htmlFor="phone" error={errors.phone} hint="Optional">
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              leadingIcon={<Phone className="h-4 w-4" />}
              invalid={!!errors.phone}
            />
          </Field>
        </div>

        <Field label="Password" htmlFor="password" error={errors.password} required>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            invalid={!!errors.password}
          />
        </Field>

        {form.password && (
          <div className="-mt-1">
            <Progress value={score} max={4} size="sm" tone={score <= 1 ? 'danger' : score === 2 ? 'warning' : 'success'} />
            <p className="mt-1 text-[11px] text-muted">
              {score <= 1 ? 'Weak password – add length, a number and a symbol.' : score === 2 ? 'Fair – add a capital letter or symbol.' : score === 3 ? 'Good password.' : 'Strong password.'}
            </p>
          </div>
        )}

        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm} required>
          <PasswordInput
            id="confirm"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={form.confirm}
            onChange={(e) => set('confirm', e.target.value)}
            invalid={!!errors.confirm}
          />
        </Field>

        <div>
          <Checkbox
            checked={terms}
            onChange={(e) => {
              setTerms(e.target.checked);
              setErrors((er) => ({ ...er, terms: undefined }));
            }}
            label={
              <span className="text-[12.5px] text-ink-600">
                I agree to the{' '}
                <Link to="/legal/terms" className="font-medium text-brand-600 hover:text-brand-700">Terms of service</Link>{' '}
                and{' '}
                <Link to="/legal/privacy" className="font-medium text-brand-600 hover:text-brand-700">Privacy policy</Link>.
              </span>
            }
          />
          {errors.terms && <p className="mt-1 text-xs text-danger">{errors.terms}</p>}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
};
