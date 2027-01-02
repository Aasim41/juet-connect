import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Calendar,
  CalendarPlus,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Lock,
  MapPin,
  QrCode,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { EventPosterIcon } from '../../components/EventPosterIcon';
import { Badge, Button, Card, StatusBadge } from '../../components/ui/Primitives';
import { downloadEventIcs } from '../../lib/calendar';
import { formatIstDateTime, formatPaise } from '../../lib/dates';
import { buildUpiUri } from '../../lib/enrolment';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    events,
    editions,
    currentUser,
    role,
    managedClubIds,
    memberships,
    registrations,
    teams,
    registerForEvent,
    cancelRegistration,
    submitUtr,
    submitReport,
    showToast,
    isBookmarked,
    toggleBookmark,
    eventFeedback,
    submitEventFeedback,
  } = useApp();

  const event = events.find((item) => item.id === id);
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [teamMode, setTeamMode] = useState<'create' | 'join'>('create');
  const [teamName, setTeamName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [utrInput, setUtrInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbComment, setFbComment] = useState<string>('');
  const [nowMs] = useState(() => Date.now());
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  if (!event) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Event not found</p>
        <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
          This event may have been removed.
        </p>
        <Link to="/events" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white">
          Back to events
        </Link>
      </Card>
    );
  }

  const edition = event.editionId ? editions.find((ed) => ed.id === event.editionId) : null;
  const isArchived = edition?.status === 'archived' || new Date(event.endsAt).getTime() < nowMs;
  const saved = isBookmarked('event', event.id);
  const myFeedback = currentUser
    ? eventFeedback.find((f) => f.eventId === event.id && f.userId === currentUser.id)
    : undefined;
  const seatsLeft = event.capacity === null ? null : Math.max(0, event.capacity - event.registeredCount);
  const isFull = seatsLeft === 0;
  const isTeam = event.teamMax > 1;
  const myReg = currentUser
    ? registrations.find(
        (r) => r.eventId === event.id && r.userId === currentUser.id && r.status !== 'cancelled',
      )
    : undefined;
  const myTeam = myReg?.teamId ? teams.find((t) => t.id === myReg.teamId) : undefined;
  const isClubMember = Boolean(
    !event.membersOnly ||
      role === 'admin' ||
      (event.clubId && managedClubIds.includes(event.clubId)) ||
      (currentUser &&
        event.clubId &&
        memberships.some(
          (m) => m.clubId === event.clubId && m.userId === currentUser.id && m.status === 'approved',
        )),
  );

  if (event.membersOnly && !isClubMember) {
    return (
      <div className="space-y-4">
        <Link
          to={event.hostSlug ? `/clubs/${event.hostSlug}` : '/clubs'}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {event.hostName}
        </Link>
        <Card className="space-y-3 py-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
          <h1 className="text-xl font-bold">Internal wing activity</h1>
          <p className="mx-auto max-w-sm text-sm text-slate-600 dark:text-slate-400">
            This activity is only visible to approved enrolled members of <strong>{event.hostName}</strong>.
          </p>
          {event.hostSlug ? (
            <Link
              to={`/clubs/${event.hostSlug}`}
              className="inline-flex min-h-10 items-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white"
            >
              Open {event.hostName}
            </Link>
          ) : null}
        </Card>
      </div>
    );
  }

  const upiUri =
    event.feePaise > 0 && event.upiId
      ? buildUpiUri({
          upiId: event.upiId,
          payeeName: event.upiPayeeName ?? event.hostName,
          amountPaise: event.feePaise,
          note: event.title,
        })
      : '';

  const handleRegister = () => {
    setFormError(null);
    if (!currentUser) {
      navigate(`/onboarding?next=${encodeURIComponent(`/events/${event.id}`)}`);
      return;
    }

    for (const q of event.questions) {
      const value = answers[q.id];
      if (q.required) {
        if (q.type === 'checkbox' && value !== true) {
          setFormError(`Please tick: ${q.label}`);
          return;
        }
        if (q.type !== 'checkbox' && (!value || String(value).trim() === '')) {
          setFormError(`Please answer: ${q.label}`);
          return;
        }
      }
    }

    const result = registerForEvent({
      eventId: event.id,
      answers,
      teamName: isTeam && teamMode === 'create' ? teamName : undefined,
      joinCode: isTeam && teamMode === 'join' ? joinCode : undefined,
    });
    if (!result.ok) {
      setFormError(result.error);
    }
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => showToast(`${label} copied.`));
    } else {
      showToast(text);
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${event.id}-upi-qr.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('QR saved.');
  };

  const handleSendUtr = () => {
    if (!myReg) return;
    setFormError(null);
    const result = submitUtr(myReg.id, utrInput);
    if (!result.ok) {
      setFormError(result.error ?? 'Could not submit UTR.');
    } else {
      setUtrInput('');
    }
  };

  const canPay =
    myReg &&
    (myReg.status === 'awaiting_payment' || myReg.status === 'rejected') &&
    event.feePaise > 0 &&
    (!isTeam || event.feeBasis === 'person' || myTeam?.leaderId === currentUser?.id);

  return (
    <div className="space-y-5">
      <Link
        to={isArchived ? '/archive' : '/events'}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {isArchived ? 'Back to archive' : 'Back to events'}
      </Link>

      {/* Poster header (35mm cinema artwork only on concluded Cine Sanskriti 2026; 2027 theme is TBD) */}
      {(() => {
        const isCinema = isArchived && event.title.toLowerCase().includes('cine sanskriti');
        return (
          <div
            className="relative flex min-h-40 flex-col justify-end overflow-hidden rounded-2xl border text-white shadow-sm"
            style={{
              backgroundColor: isCinema ? '#201105' : event.posterColor,
              borderColor: isCinema ? 'rgba(232, 189, 102, 0.55)' : 'transparent',
            }}
          >
            {isCinema ? <div className="world-cinema-strip" aria-hidden="true" /> : null}
            {event.bannerUrl || isCinema ? (
              <img
                src={event.bannerUrl || '/themes/cine-sanskriti-cinema.webp'}
                alt={`${event.title} artwork`}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            ) : null}
            <div
              className="relative p-4 sm:p-5"
              style={
                event.bannerUrl || isCinema
                  ? { backgroundColor: 'rgba(18, 10, 4, 0.76)' }
                  : undefined
              }
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={
                    isCinema
                      ? { backgroundColor: '#e8bd66', color: '#241608' }
                      : { backgroundColor: 'rgba(0,0,0,0.35)' }
                  }
                >
                  {event.hostName}
                </span>
                {event.subClub ? (
                  <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-semibold">
                    {event.subClub}
                  </span>
                ) : null}
                <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-semibold capitalize">
                  {isArchived ? 'Past event' : event.kind}
                </span>
                {event.membersOnly ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-semibold">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Enrolled members only
                  </span>
                ) : null}
              </div>
              <h1
                className={`mt-2.5 flex items-center gap-2.5 text-xl font-extrabold tracking-tight sm:text-2xl ${
                  isCinema ? 'font-cinema tracking-wide' : 'font-editorial'
                }`}
              >
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={
                    isCinema
                      ? { backgroundColor: 'rgba(232,189,102,0.2)', color: '#f3d48c' }
                      : { backgroundColor: 'rgba(0,0,0,0.3)' }
                  }
                >
                  <EventPosterIcon icon={event.posterIcon} className="h-5 w-5" />
                </span>
                <span>{event.title}</span>
              </h1>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleBookmark('event', event.id)}
                  aria-pressed={saved}
                  className="font-ui inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/40 px-3 text-xs font-semibold text-white hover:bg-black/55"
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    fill={saved ? '#f5d590' : 'none'}
                    color={saved ? '#f5d590' : 'currentColor'}
                    aria-hidden="true"
                  />
                  {saved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/events/${event.id}`;
                    if (navigator.share) {
                      void navigator.share({ title: event.title, text: `${event.title} — ${event.hostName}`, url }).catch(() => {});
                    } else {
                      handleCopy(url, 'Event link');
                    }
                  }}
                  className="font-ui inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/40 px-3 text-xs font-semibold text-white hover:bg-black/55"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(event.venue, 'Venue')}
                  className="font-ui inline-flex min-h-8 items-center gap-1.5 rounded-full bg-black/40 px-3 text-xs font-semibold text-white hover:bg-black/55"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy venue
                </button>
              </div>
            </div>
            {isCinema ? <div className="world-cinema-strip" aria-hidden="true" /> : null}
          </div>
        );
      })()}

      {/* Post-event feedback & rating (shown for ended events or checked-in attendees) */}
      {(isArchived || Boolean(myReg?.checkedInAt)) && currentUser ? (
        <Card className="space-y-3 border-[#c2841f]/35 bg-[#f5e8cc]/30 dark:border-[#e2b04b]/35 dark:bg-[#3b2c12]/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#6d4506] dark:text-[#f2cf84]">
              {myFeedback ? 'Your event feedback' : 'Rate this event'}
            </h2>
            {myFeedback ? (
              <Badge tone="ochre">{myFeedback.rating}/5 stars</Badge>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Event rating">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (fbRating || myFeedback?.rating || 5);
              return (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                  onClick={() => setFbRating(star)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300/70 bg-white/90 hover:bg-[#f5e8cc] dark:border-slate-700 dark:bg-slate-900"
                >
                  <Star
                    className="h-5 w-5"
                    fill={active ? '#c2841f' : 'none'}
                    color={active ? '#c2841f' : '#94a3b8'}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <textarea
            rows={2}
            maxLength={600}
            value={fbComment}
            onChange={(e) => setFbComment(e.target.value)}
            placeholder={myFeedback?.comment || 'Share what went well or what to improve…'}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <Button
            variant="secondary"
            onClick={() => {
              submitEventFeedback(event.id, fbRating, fbComment || myFeedback?.comment || '');
              setFbComment('');
            }}
            className="min-h-10 text-xs"
          >
            {myFeedback ? 'Update feedback' : 'Submit feedback'}
          </Button>
        </Card>
      ) : null}

      {/* Cancelled banner */}
      {event.status === 'cancelled' ? (
        <Card className="border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-rose-700 dark:text-rose-400" aria-hidden="true" />
            <div>
              <p className="text-base font-bold text-rose-900 dark:text-rose-200">This event was cancelled</p>
              <p className="mt-1 text-base text-rose-800 dark:text-rose-300">
                {event.cancelReason ?? 'Contact the organiser for details.'}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Key info grid */}
      <Card className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">When (IST)</p>
            <p className="text-base font-semibold">{formatIstDateTime(event.startsAt)}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Where</p>
            <p className="text-base font-semibold">{event.venue}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Users className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Seats</p>
            <p className="text-base font-semibold">
              {seatsLeft === null ? 'Open' : isFull ? 'Full' : `${seatsLeft} of ${event.capacity} left`}
            </p>
          </div>
        </div>
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Fee</p>
          <p className="text-base font-semibold">
            {formatPaise(event.feePaise)}
            {event.feePaise > 0 ? ` per ${event.feeBasis}` : ''}
          </p>
          {event.feePaise > 0 ? (
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Refunds are handled by the organiser outside the app.
            </p>
          ) : null}
        </div>
      </Card>

      {/* Description + Add to Calendar */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-lg font-bold">About this {event.kind}</h2>
          {!isArchived && event.status !== 'cancelled' ? (
            <Button
              variant="secondary"
              onClick={() => {
                downloadEventIcs(event);
                showToast('Calendar invite downloaded (.ics).');
              }}
              className="min-h-10 px-3 text-xs"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Add to calendar
            </Button>
          ) : null}
        </div>
        <p className="text-base text-slate-700 dark:text-slate-300">{event.description}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Registration closes: {formatIstDateTime(event.regClosesAt)}
        </p>
      </Card>

      {/* Existing registration card */}
      {myReg ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Your registration</h2>
            <div className="flex items-center gap-1.5">
              {myReg.checkedInAt ? <Badge tone="forest">Checked in</Badge> : null}
              <StatusBadge status={myReg.status} />
            </div>
          </div>

          {myReg.status === 'confirmed' ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#1b4d3e]/25 bg-[#dfece5]/40 p-4 text-center dark:border-[#52997c]/30 dark:bg-[#19332a]/40">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#143d30] dark:text-[#b4decb]">
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Event entry pass
              </div>
              <div className="rounded-xl bg-white p-2.5 shadow-sm">
                <QRCodeCanvas
                  value={JSON.stringify({
                    eventId: event.id,
                    registrationId: myReg.id,
                    enrolmentNo: myReg.enrolmentNo,
                    userName: myReg.userName,
                  })}
                  size={136}
                />
              </div>
              <p className="font-mono-tech text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {myReg.enrolmentNo ?? myReg.userName} • {myReg.id.slice(-8).toUpperCase()}
              </p>
              <span className="rounded-full bg-[#1b4d3e]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#143d30] dark:bg-[#52997c]/20 dark:text-[#b4decb]">
                Available offline
              </span>
            </div>
          ) : null}

          {myReg.rejectReason ? (
            <p className="rounded-xl bg-rose-50 p-3 text-base text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              Reason: {myReg.rejectReason}
            </p>
          ) : null}

          {myTeam ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Team</p>
                  <p className="text-base font-bold">{myTeam.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(myTeam.joinCode, 'Join code')}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Code: {myTeam.joinCode}
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Members ({myTeam.members.length}/{event.teamMax}):{' '}
                {myTeam.members.map((m) => `${m.fullName}${m.isLeader ? ' (Leader)' : ''}`).join(', ')}
              </p>
            </div>
          ) : null}

          {/* Manual UPI payment panel */}
          {canPay && event.upiId ? (
            <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
              <p className="text-base font-bold text-slate-900 dark:text-slate-50">
                Pay {formatPaise(event.feePaise)} via UPI
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Pay in your UPI app, then enter the transaction reference (UTR). Your seat stays held for 24 hours.
              </p>

              <div className="flex flex-col items-center gap-3 rounded-xl bg-white p-4 dark:bg-slate-900">
                <div ref={qrWrapperRef} className="rounded-xl bg-white p-2">
                  <QRCodeCanvas value={upiUri} size={172} />
                </div>
                <div className="flex w-full flex-wrap items-center justify-center gap-2">
                  <Button variant="secondary" onClick={() => handleCopy(event.upiId ?? '', 'UPI ID')}>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy {event.upiId}
                  </Button>
                  <Button variant="secondary" onClick={handleDownloadQr}>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download QR
                  </Button>
                </div>
                <a
                  href={upiUri}
                  className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
                >
                  Open UPI app (optional)
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>

              <div className="space-y-2">
                <label htmlFor="utr-input" className="block text-base font-semibold">
                  Transaction reference (UTR)
                </label>
                <input
                  id="utr-input"
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="Example: 436120987654"
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                />
                {formError ? <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{formError}</p> : null}
                <Button onClick={handleSendUtr} className="w-full">
                  Send UTR for review
                </Button>
              </div>
            </div>
          ) : null}

          {myReg.status === 'under_review' ? (
            <p className="text-base text-slate-600 dark:text-slate-300">
              UTR <span className="font-mono font-semibold">{myReg.utr}</span> is being checked by the organiser. Your seat will not expire while under review.
            </p>
          ) : null}

          {myReg.status === 'confirmed' && event.feePaise === 0 ? (
            <Button
              variant="secondary"
              onClick={() => {
                const res = cancelRegistration(myReg.id);
                if (!res.ok && res.error) showToast(res.error);
              }}
            >
              Cancel registration
            </Button>
          ) : null}
        </Card>
      ) : !isArchived && event.status === 'published' ? (
        /* Registration form */
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Register</h2>
            {isTeam ? <Badge tone="neutral">Team of {event.teamMin}–{event.teamMax}</Badge> : null}
          </div>

          {!isClubMember ? (
            <div className="space-y-3 rounded-xl bg-blue-50 p-4 dark:bg-blue-950/40">
              <p className="text-base text-blue-900 dark:text-blue-200">
                This event is for {event.hostName} members only.
              </p>
              <Link
                to={`/clubs/${event.hostSlug}`}
                className="inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white"
              >
                Go to {event.hostName}
              </Link>
            </div>
          ) : isFull ? (
            <p className="text-base font-medium text-rose-700 dark:text-rose-400">
              All seats are currently taken. Check back if someone cancels.
            </p>
          ) : (
            <>
              {isTeam ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTeamMode('create')}
                      className={`min-h-12 rounded-xl border px-3 text-base font-semibold ${
                        teamMode === 'create'
                          ? 'border-blue-700 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-200'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Create team
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeamMode('join')}
                      className={`min-h-12 rounded-xl border px-3 text-base font-semibold ${
                        teamMode === 'join'
                          ? 'border-blue-700 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-200'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Join with code
                    </button>
                  </div>
                  {teamMode === 'create' ? (
                    <input
                      type="text"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Team name"
                      className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                    />
                  ) : (
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      placeholder="Enter join code (e.g. 8f3a21c9)"
                      className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                    />
                  )}
                </div>
              ) : null}

              {event.questions.map((q) => (
                <div key={q.id} className="space-y-1.5">
                  {q.type === 'checkbox' ? (
                    <label className="flex min-h-12 items-start gap-3 text-base">
                      <input
                        type="checkbox"
                        checked={answers[q.id] === true}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.checked }))}
                        className="mt-1 h-5 w-5 rounded border-slate-300"
                      />
                      <span>
                        {q.label}
                        {q.required ? ' *' : ''}
                      </span>
                    </label>
                  ) : q.type === 'choice' ? (
                    <>
                      <label htmlFor={q.id} className="block text-base font-semibold">
                        {q.label}
                        {q.required ? ' *' : ''}
                      </label>
                      <select
                        id={q.id}
                        value={String(answers[q.id] ?? '')}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="">Choose one…</option>
                        {q.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <label htmlFor={q.id} className="block text-base font-semibold">
                        {q.label}
                        {q.required ? ' *' : ''}
                      </label>
                      <input
                        id={q.id}
                        type="text"
                        maxLength={q.maxLength}
                        value={String(answers[q.id] ?? '')}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                      />
                    </>
                  )}
                </div>
              ))}

              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your name, enrolment number, email and phone will be visible to the {event.hostName} organisers.
              </p>

              {/* Schedule clash warning */}
              {(() => {
                if (!currentUser) return null;
                const startMs = new Date(event.startsAt).getTime();
                const endMs = new Date(event.endsAt).getTime();
                const clashingEvent = registrations
                  .filter((r) => r.userId === currentUser.id && r.status !== 'cancelled' && r.eventId !== event.id)
                  .map((r) => events.find((e) => e.id === r.eventId))
                  .find((other) => {
                    if (!other) return false;
                    const oStart = new Date(other.startsAt).getTime();
                    const oEnd = new Date(other.endsAt).getTime();
                    return startMs < oEnd && endMs > oStart;
                  });
                if (!clashingEvent) return null;
                return (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#c2841f]/40 bg-[#f5e8cc] p-3 text-xs font-medium text-[#6d4506] dark:border-[#e2b04b]/40 dark:bg-[#3b2c12] dark:text-[#f2cf84]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Schedule overlap with <strong>{clashingEvent.title}</strong> ({formatIstDateTime(clashingEvent.startsAt)}). You can still register if you plan to split time.
                    </span>
                  </div>
                );
              })()}

              {formError ? (
                <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{formError}</p>
              ) : null}

              <Button onClick={handleRegister} className="w-full">
                {currentUser ? (event.feePaise > 0 ? 'Hold seat & pay' : 'Register') : 'Sign in to register'}
              </Button>
            </>
          )}
        </Card>
      ) : null}

      {/* Report */}
      {currentUser ? (
        <div className="flex justify-end pb-16">
          <button
            type="button"
            onClick={() => submitReport('event', event.id, event.title, 'Reported from event page')}
            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            Report event
          </button>
        </div>
      ) : null}

      {/* Sticky mobile registration bar */}
      {!myReg && !isArchived && event.status === 'published' && isClubMember && !isFull ? (
        <div className="safe-bottom fixed inset-x-0 bottom-16 z-20 px-4 pb-2 sm:bottom-20">
          <div className="glass-surface mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 shadow-lg">
            <div className="min-w-0">
              <p className="font-ui text-sm font-bold text-slate-900 dark:text-slate-50">
                {formatPaise(event.feePaise)}
                {event.feePaise > 0 ? ` / ${event.feeBasis}` : ''}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {seatsLeft === null ? 'Open seats' : `${seatsLeft} seats left`}
              </p>
            </div>
            <Button onClick={handleRegister} className="min-h-10 shrink-0 px-5 text-sm">
              {currentUser ? (event.feePaise > 0 ? 'Hold seat' : 'Register') : 'Sign in'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
