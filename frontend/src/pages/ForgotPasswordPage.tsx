import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Form';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    // Backend reset endpoint will be wired in the integration phase.
    setTimeout(() => {
      setSubmitting(false);
      setSent(true);
    }, 500);
  };

  return (
    <div>
      <Link to="/login" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-500 hover:text-ink-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
      </Link>
      <h1 className="mt-5 text-[26px] font-semibold tracking-tight text-ink-900">Reset your password</h1>
      <p className="mt-1.5 text-[13.5px] text-muted">
        Enter the email on your account and we'll send a reset link.
      </p>

      {sent ? (
        <div className="mt-6 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <MailCheck className="h-4 w-4" />
            <p className="text-[13px] font-medium">Check your inbox</p>
          </div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-emerald-800/80">
            If an account exists for <strong>{email}</strong>, a password reset link will arrive shortly. The link
            expires in 30 minutes.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => setSent(false)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Field label="Work email" htmlFor="reset-email">
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leadingIcon={<Mail className="h-4 w-4" />}
              required
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            Send reset link
          </Button>
        </form>
      )}
    </div>
  );
};
