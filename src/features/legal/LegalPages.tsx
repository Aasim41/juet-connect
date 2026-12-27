import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/store';
import { Button, Card, PageHeader } from '../../components/ui/Primitives';

export function PrivacyPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Privacy policy" subtitle="Plain-language summary of how JUET Connect handles your data." />
      <Card className="space-y-3 text-base text-slate-700 dark:text-slate-300">
        <p>
          <strong>What we collect:</strong> name, email, enrolment number, branch, year and required phone number when you sign in.
        </p>
        <p>
          <strong>Who sees it:</strong> only coordinators of clubs you join and organisers of events you register for. Other students only see teammates’ name, branch and year on team events.
        </p>
        <p>
          <strong>Private post images:</strong> images uploaded to members-only posts are stored privately and served only to approved members via temporary links.
        </p>
        <p>
          <strong>Payments:</strong> JUET Connect never holds money. Paid event fees go directly to the organiser via UPI; we store only the UTR needed to verify your seat.
        </p>
        <p>
          <strong>Deletion:</strong> you can delete your account anytime from inside the app or the public Delete Account page.
        </p>
        <p>
          <strong>Status:</strong> unofficial, student-built app. Contact the student maintainer before any official campus rollout.
        </p>
      </Card>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Terms of use" subtitle="Simple ground rules for students and coordinators." />
      <Card className="space-y-3 text-base text-slate-700 dark:text-slate-300">
        <p>
          JUET Connect is an unofficial, student-built platform to make campus clubs, fests and events easier to follow.
        </p>
        <p>
          Refunds for paid events are handled directly by the event organiser outside the app. Do not enter fake or duplicate UTR references.
        </p>
        <p>
          Coordinators must post accurate event details and never share student contact details outside club/event coordination.
        </p>
        <p>Abusive posts, spam or impersonation can be reported and removed by an admin.</p>
      </Card>
    </div>
  );
}

export function DeleteAccountPage() {
  const navigate = useNavigate();
  const { currentUser, registrations, events, deleteAccount } = useApp();
  const [confirmText, setConfirmText] = useState('');

  const hasUpcomingPaid = currentUser
    ? registrations.some((r) => {
        if (r.userId !== currentUser.id) return false;
        if (r.status !== 'confirmed' && r.status !== 'under_review') return false;
        const event = events.find((e) => e.id === r.eventId);
        return Boolean(event && event.feePaise > 0);
      })
    : false;

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <PageHeader
        title="Delete account"
        subtitle="Permanently removes your profile, registrations and personal payment records."
      />

      {!currentUser ? (
        <Card className="space-y-3">
          <p className="text-base text-slate-700 dark:text-slate-300">
            Sign in first so we can verify it is your account and delete it immediately.
          </p>
          <Button onClick={() => navigate('/onboarding?next=/delete-account')}>Sign in to continue</Button>
        </Card>
      ) : (
        <Card className="space-y-4">
          {hasUpcomingPaid ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="text-sm">
                You have an upcoming paid registration. Deleting your account removes your personal registration and UTR record completely. On team-fee events, your team’s payment status stays intact so teammates keep their spots.
              </p>
            </div>
          ) : null}

          <p className="text-base text-slate-700 dark:text-slate-300">
            Signed in as <strong>{currentUser.email}</strong>. Type <strong>DELETE</strong> below to confirm.
          </p>

          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
          />

          <Button
            variant="danger"
            disabled={confirmText.trim().toUpperCase() !== 'DELETE'}
            className="w-full"
            onClick={() => {
              deleteAccount();
              navigate('/', { replace: true });
            }}
          >
            Permanently delete my account
          </Button>
        </Card>
      )}
    </div>
  );
}
