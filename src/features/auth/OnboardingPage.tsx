import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../app/store';
import { Button, Card, PageHeader } from '../../components/ui/Primitives';
import { suggestEnrolmentFromEmail } from '../../lib/enrolment';

export function OnboardingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/';
  const { currentUser, setRole, updateProfile } = useApp();

  const [emailInput, setEmailInput] = useState(currentUser?.email ?? '251b715@juetguna.in');
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [enrolmentNo, setEnrolmentNo] = useState(
    currentUser?.enrolmentNo ?? suggestEnrolmentFromEmail('251b715@juetguna.in'),
  );
  const [branch, setBranch] = useState(currentUser?.branch ?? 'CSE');
  const [year, setYear] = useState(currentUser?.year ?? 1);
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [step, setStep] = useState<'signin' | 'details'>(currentUser ? 'details' : 'signin');

  const safeNext = nextPath.startsWith('/') ? nextPath : '/';

  const handleGoogleSignIn = () => {
    const suggested = suggestEnrolmentFromEmail(emailInput);
    if (suggested) setEnrolmentNo(suggested);
    setRole('student');
    setStep('details');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName: fullName.trim() || 'Student',
      enrolmentNo,
      branch,
      year,
      phone,
      onboarded: true,
    });
    navigate(safeNext, { replace: true });
  };

  return (
    <div className="mx-auto max-w-md space-y-5">
      <PageHeader
        title={step === 'signin' ? 'Sign in' : 'Set up your profile'}
        subtitle={
          step === 'signin'
            ? 'Use Google to join clubs and register for events.'
            : 'Shown only to clubs and events you join or register for.'
        }
      />

      {step === 'signin' ? (
        <Card className="space-y-4">
          <label className="block space-y-1">
            <span className="text-base font-semibold">Demo email (to test @juetguna.in prefill)</span>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <Button onClick={handleGoogleSignIn} className="w-full">
            Continue with Google
          </Button>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Email/password sign-up is disabled. Outside-college guests can also sign in with Google unless an admin restricts domains.
          </p>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-base font-semibold">Full name *</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-base font-semibold">
                Enrolment number {emailInput.toLowerCase().endsWith('@juetguna.in') ? '(prefilled)' : '(optional for guests)'}
              </span>
              <input
                type="text"
                value={enrolmentNo}
                onChange={(e) => setEnrolmentNo(e.target.value.toUpperCase())}
                placeholder="e.g. 251B715"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base uppercase dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-base font-semibold">Branch</span>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                >
                  {['CSE', 'IT', 'ECE', 'ME', 'CE', 'Other'].map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-base font-semibold">Year</span>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                >
                  {[1, 2, 3, 4, 5].map((y) => (
                    <option key={y} value={y}>
                      Year {y}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-base font-semibold">Phone (optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <Button type="submit" className="w-full">
              Save and continue
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
