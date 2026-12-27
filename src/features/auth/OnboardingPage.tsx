import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../app/store';
import { Button, Card, PageHeader } from '../../components/ui/Primitives';
import { suggestEnrolmentFromEmail } from '../../lib/enrolment';

const BRANCH_OPTIONS = ['CSE', 'IT', 'ECE', 'ME', 'CE', 'Chemical', 'Other'];

export function OnboardingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/';
  const { currentUser, clubs, memberships, signInWithEmail, updateProfile, joinClub } = useApp();

  const [step, setStep] = useState<'signin' | 'details' | 'clubs' | 'consent'>(
    currentUser && !currentUser.onboarded ? 'details' : 'signin',
  );
  const [emailInput, setEmailInput] = useState(currentUser?.email ?? '');
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [enrolmentNo, setEnrolmentNo] = useState(currentUser?.enrolmentNo ?? '');
  const [branch, setBranch] = useState(currentUser?.branch ?? 'CSE');
  const [year, setYear] = useState(currentUser?.year ?? 1);
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [selectedClubIds, setSelectedClubIds] = useState<string[]>(() =>
    currentUser
      ? memberships.filter((m) => m.userId === currentUser.id).map((m) => m.clubId)
      : [],
  );
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext = nextPath.startsWith('/') ? nextPath : '/';
  const isJuetEmail = emailInput.trim().toLowerCase().endsWith('@juetguna.in');

  const stepIndex = step === 'signin' ? 1 : step === 'details' ? 2 : step === 'clubs' ? 3 : 4;

  const activeClubs = clubs.filter((c) => c.isActive);
  const groupedClubs = Array.from(new Set(activeClubs.map((c) => c.parentBody || 'Campus Clubs'))).map(
    (group) => ({
      group,
      items: activeClubs.filter((c) => (c.parentBody || 'Campus Clubs') === group),
    }),
  );

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
      setError('Enter a valid email address.');
      return;
    }
    const profile = signInWithEmail(trimmed);
    const suggested = suggestEnrolmentFromEmail(trimmed);
    if (profile.fullName && !fullName) setFullName(profile.fullName);
    if (suggested) setEnrolmentNo(suggested);
    else if (profile.enrolmentNo) setEnrolmentNo(profile.enrolmentNo);
    if (profile.branch) setBranch(profile.branch);
    if (profile.year) setYear(profile.year);
    if (profile.phone) setPhone(profile.phone);
    setStep('details');
  };

  const handleDetailsNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (isJuetEmail && enrolmentNo.trim().length < 5) {
      setError('Please enter your JUET enrolment number (e.g. 251B715).');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Enter a valid 10-digit mobile number — phone number is required.');
      return;
    }
    setPhone(cleanPhone);
    setStep('clubs');
  };

  const toggleClub = (clubId: string) => {
    setSelectedClubIds((prev) =>
      prev.includes(clubId) ? prev.filter((id) => id !== clubId) : [...prev, clubId],
    );
  };

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!acceptedTerms) {
      setError('Please confirm the Privacy & Terms checkbox to finish setup.');
      return;
    }
    updateProfile({
      fullName: fullName.trim(),
      enrolmentNo: enrolmentNo.trim().toUpperCase(),
      branch,
      year,
      phone: phone.replace(/\D/g, '').slice(0, 10),
      onboarded: true,
    });
    selectedClubIds.forEach((clubId) => {
      const already = currentUser
        ? memberships.some((m) => m.clubId === clubId && m.userId === currentUser.id)
        : false;
      if (!already) joinClub(clubId);
    });
    navigate(safeNext, { replace: true });
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageHeader
        title={
          step === 'signin'
            ? 'Welcome to JUET Connect'
            : step === 'details'
              ? 'Your student details'
              : step === 'clubs'
                ? 'Select clubs & wings'
                : 'Almost done'
        }
        subtitle={`Step ${stepIndex} of 4 — set up your campus profile once.`}
      />

      {/* Step progress bar */}
      <div className="grid grid-cols-4 gap-1.5" aria-label={`Step ${stepIndex} of 4`}>
        {[1, 2, 3, 4].map((num) => (
          <div
            key={num}
            className={`h-1.5 rounded-full transition-colors ${
              num <= stepIndex ? 'bg-blue-700 dark:bg-blue-400' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {error}
        </div>
      ) : null}

      {step === 'signin' ? (
        <Card>
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <label className="block space-y-1">
              <span className="text-sm font-semibold">College or guest email *</span>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="251b715@juetguna.in"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Using <span className="font-mono">@juetguna.in</span> automatically prefills your enrolment number.
              </span>
            </label>
            <Button type="submit" className="w-full">
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Outside guests can also sign in with their email address.
            </p>
          </form>
        </Card>
      ) : step === 'details' ? (
        <Card>
          <form onSubmit={handleDetailsNext} className="space-y-3.5">
            <label className="block space-y-1">
              <span className="text-sm font-semibold">Full name *</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-sm font-semibold">
                Enrolment number {isJuetEmail ? '*' : '(optional for guests)'}
              </span>
              <input
                type="text"
                required={isJuetEmail}
                value={enrolmentNo}
                onChange={(e) => setEnrolmentNo(e.target.value.toUpperCase())}
                placeholder="e.g. 251B715"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm uppercase dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-sm font-semibold">Branch *</span>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  {BRANCH_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">Year *</span>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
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
              <span className="text-sm font-semibold">Phone number *</span>
              <input
                type="tel"
                inputMode="numeric"
                required
                minLength={10}
                maxLength={10}
                pattern="\d{10}"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Required permanent contact number for event & club coordination.
              </span>
            </label>

            <div className="flex gap-2 pt-1">
              <Button variant="secondary" onClick={() => setStep('signin')} className="px-3">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button type="submit" className="flex-1">
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        </Card>
      ) : step === 'clubs' ? (
        <Card className="space-y-3.5">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Select the clubs and wings you are part of so you receive their notices and members-only updates.
          </p>
          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {groupedClubs.map(({ group, items }) => (
              <div key={group} className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {group}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((club) => {
                    const selected = selectedClubIds.includes(club.id);
                    return (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => toggleClub(club.id)}
                        className={`font-ui min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {club.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" onClick={() => setStep('details')} className="px-3">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button onClick={() => setStep('consent')} className="flex-1">
              Continue ({selectedClubIds.length} selected)
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleFinish} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800/70">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold text-slate-900 dark:text-slate-100">Ready for {fullName || 'Student'}</p>
                <p className="text-slate-600 dark:text-slate-300">
                  {enrolmentNo || 'Guest'} • {branch} • Year {year} • +91 {phone}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {selectedClubIds.length} clubs & wings selected
                </p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>
                I understand JUET Connect is unofficial and student-built, and I agree to the{' '}
                <Link to="/privacy" className="font-semibold text-blue-700 underline dark:text-blue-400">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/terms" className="font-semibold text-blue-700 underline dark:text-blue-400">
                  Terms
                </Link>
                .
              </span>
            </label>

            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep('clubs')} className="px-3">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button type="submit" className="flex-1">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Finish setup
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
