import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { Button, Card } from '../../components/ui/Primitives';
import { backendApi } from '../../lib/api';
import { suggestEnrolmentFromEmail } from '../../lib/enrolment';
import type { RequestedRole } from '../../lib/types';

const BRANCH_OPTIONS = ['CSE', 'IT', 'ECE', 'ME', 'CE', 'Chemical', 'Other'];

const ROLE_OPTIONS: Array<{ id: RequestedRole; label: string; desc: string }> = [
  { id: 'member', label: 'Member', desc: 'Join clubs & register for events' },
  { id: 'coordinator', label: 'Coordinator', desc: 'Manage a club or wing' },
  { id: 'organiser', label: 'Organiser', desc: 'Manage a fest edition' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/';
  const {
    currentUser,
    clubs,
    editions,
    memberships,
    signInWithEmail,
    updateProfile,
    joinClub,
    submitRoleRequest,
  } = useApp();

  const [step, setStep] = useState<'signin' | 'details' | 'clubs' | 'consent'>(
    currentUser && !currentUser.onboarded ? 'details' : 'signin',
  );
  const [emailInput, setEmailInput] = useState(currentUser?.email ?? '');
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [enrolmentNo, setEnrolmentNo] = useState(currentUser?.enrolmentNo ?? '');
  const [branch, setBranch] = useState(currentUser?.branch ?? 'CSE');
  const [year, setYear] = useState(currentUser?.year ?? 1);
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [selectedRole, setSelectedRole] = useState<RequestedRole>(
    currentUser?.requestedRole ?? 'member',
  );
  const [selectedClubIds, setSelectedClubIds] = useState<string[]>(() =>
    currentUser
      ? memberships.filter((m) => m.userId === currentUser.id).map((m) => m.clubId)
      : [],
  );
  const [selectedEditionIds, setSelectedEditionIds] = useState<string[]>([]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Redirect once onboarded (e.g. returning user after Google OAuth)
  useEffect(() => {
    if (currentUser?.onboarded) {
      navigate(nextPath.startsWith('/') ? nextPath : '/', { replace: true });
    }
  }, [currentUser?.onboarded, navigate, nextPath]);

  // Derive active step & effective field values without calling setState in an effect
  const effectiveStep = step === 'signin' && currentUser && !currentUser.onboarded ? 'details' : step;
  const effectiveEmail = emailInput || currentUser?.email || '';
  const effectiveFullName = fullName || currentUser?.fullName || '';
  const effectiveEnrolmentNo = enrolmentNo || currentUser?.enrolmentNo || '';
  const effectivePhone = phone || currentUser?.phone || '';

  const safeNext = nextPath.startsWith('/') ? nextPath : '/';
  const isJuetEmail = effectiveEmail.trim().toLowerCase().endsWith('@juetguna.in');

  const stepIndex =
    effectiveStep === 'signin' ? 1 : effectiveStep === 'details' ? 2 : effectiveStep === 'clubs' ? 3 : 4;

  const activeClubs = clubs.filter((c) => c.isActive);
  const groupedClubs = Array.from(new Set(activeClubs.map((c) => c.parentBody || 'Campus Clubs'))).map(
    (group) => ({
      group,
      items: activeClubs.filter((c) => (c.parentBody || 'Campus Clubs') === group),
    }),
  );
  const activeEditions = editions.filter((ed) => ed.status === 'published');

  const handleGoogleSignIn = () => {
    setError(null);
    setGoogleLoading(true);
    void backendApi
      .signInWithGoogle(`${window.location.origin}/onboarding?next=${encodeURIComponent(safeNext)}`)
      .then(({ error: authErr }) => {
        if (authErr) {
          setError(authErr.message);
          setGoogleLoading(false);
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Google sign-in unavailable.');
        setGoogleLoading(false);
      });
  };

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
    if (effectiveFullName.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (isJuetEmail && effectiveEnrolmentNo.trim().length < 5) {
      setError('Enter your JUET enrolment number.');
      return;
    }
    const cleanPhone = effectivePhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }
    setFullName(effectiveFullName.trim());
    setEnrolmentNo(effectiveEnrolmentNo.trim().toUpperCase());
    setPhone(cleanPhone);
    setStep('clubs');
  };

  const toggleClub = (clubId: string) => {
    setSelectedClubIds((prev) =>
      prev.includes(clubId) ? prev.filter((id) => id !== clubId) : [...prev, clubId],
    );
  };

  const toggleEdition = (editionId: string) => {
    setSelectedEditionIds((prev) =>
      prev.includes(editionId) ? prev.filter((id) => id !== editionId) : [...prev, editionId],
    );
  };

  const handleRoleStepNext = () => {
    setError(null);
    if (selectedRole === 'coordinator' && selectedClubIds.length === 0) {
      setError('Select the club or wing you coordinate.');
      return;
    }
    if (selectedRole === 'organiser' && selectedEditionIds.length === 0) {
      setError('Select the fest edition you organise.');
      return;
    }
    setStep('consent');
  };

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!acceptedTerms) {
      setError('Confirm the Privacy & Terms checkbox to continue.');
      return;
    }
    updateProfile({
      fullName: effectiveFullName.trim(),
      enrolmentNo: effectiveEnrolmentNo.trim().toUpperCase(),
      branch,
      year,
      phone: effectivePhone.replace(/\D/g, '').slice(0, 10),
      onboarded: true,
      requestedRole: selectedRole,
    });
    selectedClubIds.forEach((clubId) => {
      const already = currentUser
        ? memberships.some((m) => m.clubId === clubId && m.userId === currentUser.id)
        : false;
      if (!already) joinClub(clubId);
    });
    if (selectedRole === 'coordinator' && selectedClubIds.length > 0) {
      submitRoleRequest('coordinator', selectedClubIds);
    } else if (selectedRole === 'organiser' && selectedEditionIds.length > 0) {
      submitRoleRequest('organiser', selectedEditionIds);
    }
    navigate(safeNext, { replace: true });
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      {/* Cohesive collegiate welcome banner */}
      <div className="profile-hero-banner overflow-hidden rounded-2xl p-5 text-white shadow-md">
        <p className="type-overline text-[#f5d590]">Step {stepIndex} of 4</p>
        <h1 className="type-headline mt-1 text-white">
          {effectiveStep === 'signin'
            ? 'Welcome to JUET Connect'
            : effectiveStep === 'details'
              ? 'Your details'
              : effectiveStep === 'clubs'
                ? 'Role & clubs'
                : 'Confirm setup'}
        </h1>
        <p className="mt-1 text-xs text-stone-200">
          {effectiveStep === 'signin'
            ? 'Sign in with your email to get started.'
            : effectiveStep === 'details'
              ? 'Used for club membership and event coordination.'
              : effectiveStep === 'clubs'
                ? 'Pick your role and the groups you belong to.'
                : 'Review your profile and finish setup.'}
        </p>
      </div>

      {/* Step progress bar */}
      <div className="grid grid-cols-4 gap-2" aria-label={`Step ${stepIndex} of 4`}>
        {[1, 2, 3, 4].map((num) => (
          <div
            key={num}
            className={`h-1.5 rounded-full transition-colors ${
              num <= stepIndex ? 'bg-[#1b4d3e] dark:bg-[#52997c]' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#7a2238]/30 bg-[#f1dce2] px-3 py-2 text-xs font-semibold text-[#5e1528] dark:border-[#c9617a]/40 dark:bg-[#3b1923] dark:text-[#ebb2c0]"
        >
          {error}
        </div>
      ) : null}

      {effectiveStep === 'signin' ? (
        <Card className="space-y-4">
          {backendApi.isReady ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {googleLoading ? 'Opening Google sign-in...' : 'Continue with Google'}
              </Button>
              <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                or
                <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>
            </>
          ) : null}
          <form onSubmit={handleSignIn} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Email *</span>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@juetguna.in"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <Button type="submit" className="w-full">
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </Card>
      ) : effectiveStep === 'details' ? (
        <Card>
          <form onSubmit={handleDetailsNext} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-sm font-semibold">Full name *</span>
              <input
                type="text"
                required
                value={effectiveFullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-sm font-semibold">
                Enrolment number {isJuetEmail ? '*' : '(optional)'}
              </span>
              <input
                type="text"
                required={isJuetEmail}
                value={effectiveEnrolmentNo}
                onChange={(e) => setEnrolmentNo(e.target.value.toUpperCase())}
                placeholder="e.g. 251B715"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm uppercase dark:border-slate-700 dark:bg-slate-900"
              />
            </label>

            <div className="space-y-2">
              <span className="block text-sm font-semibold">Branch *</span>
              <div className="flex flex-wrap gap-1.5">
                {BRANCH_OPTIONS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBranch(b)}
                    className={`font-ui min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${
                      branch === b
                        ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold">Year *</span>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYear(y)}
                    className={`font-ui min-h-10 rounded-xl border text-xs font-semibold transition-colors ${
                      year === y
                        ? 'border-[#b84a27] bg-[#b84a27] text-white'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    Y{y}
                  </button>
                ))}
              </div>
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
                value={effectivePhone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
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
      ) : effectiveStep === 'clubs' ? (
        <Card className="space-y-4">
          {/* Role selector */}
          <div className="space-y-2">
            <p className="type-overline text-slate-600 dark:text-slate-300">Your role *</p>
            <div className="grid grid-cols-3 gap-2">
              {ROLE_OPTIONS.map((opt) => {
                const active = selectedRole === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedRole(opt.id)}
                    className={`rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#1b4d3e] bg-[#dfece5] text-[#143d30] dark:border-[#52997c] dark:bg-[#19332a] dark:text-[#b4decb]'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <p className="font-ui text-xs font-bold">{opt.label}</p>
                    <p className="mt-0.5 text-[10px] leading-tight opacity-80">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
            {selectedRole !== 'member' ? (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Coordinator and organiser access is verified by the admin before management tools unlock.
              </p>
            ) : null}
          </div>

          {selectedRole === 'organiser' ? (
            <div className="space-y-2">
              <p className="type-overline text-slate-600 dark:text-slate-300">
                Select fest edition(s) *
              </p>
              <div className="flex flex-wrap gap-2">
                {activeEditions.map((ed) => {
                  const selected = selectedEditionIds.includes(ed.id);
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => toggleEdition(ed.id)}
                      className={`font-ui min-h-10 rounded-full border px-4 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#b84a27] bg-[#b84a27] text-white'
                          : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {ed.festName} {ed.year}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="type-overline text-slate-600 dark:text-slate-300">
              {selectedRole === 'coordinator'
                ? 'Select club(s) / wing(s) you coordinate *'
                : 'Select clubs & wings you belong to'}
            </p>
            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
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
                              ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white'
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
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="secondary" onClick={() => setStep('details')} className="px-3">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button onClick={handleRoleStepNext} className="flex-1">
              {selectedRole === 'member' && selectedClubIds.length === 0 ? 'Skip for now' : 'Continue'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleFinish} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800/70">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1b4d3e] dark:text-[#78be9f]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold text-slate-900 dark:text-slate-100">{effectiveFullName}</p>
                <p className="text-slate-600 dark:text-slate-300">
                  {effectiveEnrolmentNo || 'Guest'} • {branch} • Year {year} • +91 {effectivePhone}
                </p>
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  Role:{' '}
                  {selectedRole === 'member'
                    ? 'Member'
                    : selectedRole === 'coordinator'
                      ? 'Coordinator (pending approval)'
                      : 'Organiser (pending approval)'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {selectedClubIds.length} clubs selected
                  {selectedRole === 'organiser' ? ` • ${selectedEditionIds.length} fest selected` : ''}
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
                I agree to the{' '}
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
