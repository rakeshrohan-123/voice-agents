import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export const VerifyEmailPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const email = (location.state as { email?: string } | null)?.email || user?.email || 'your email address';

  return (
    <div>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-brand-600">
        <MailCheck className="h-5 w-5" />
      </span>
      <h1 className="mt-5 text-[26px] font-semibold tracking-tight text-ink-900">Verify your email</h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
        We've sent a verification link to <strong className="text-ink-800">{email}</strong>. Open the link to activate
        your workspace. You can continue exploring while you wait.
      </p>

      <div className="mt-6 space-y-2">
        <Button className="w-full" size="lg" onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}>
          Continue to workspace
        </Button>
        <Button
          variant="outline"
          className="w-full"
          size="lg"
          onClick={(e) => {
            const btn = e.currentTarget;
            btn.textContent = 'Verification email sent';
            setTimeout(() => {
              btn.textContent = 'Resend verification email';
            }, 2500);
          }}
        >
          Resend verification email
        </Button>
      </div>

      <p className="mt-6 text-[12px] leading-relaxed text-muted">
        Wrong address?{' '}
        <Link to="/signup" className="font-medium text-brand-600 hover:text-brand-700">
          Start over
        </Link>{' '}
        or contact <a href="mailto:support@vayuvoice.ai" className="text-brand-600 hover:text-brand-700">support@vayuvoice.ai</a>.
      </p>
    </div>
  );
};
