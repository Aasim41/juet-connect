# PRD: JUET Connect (working name)

Product Requirements Document, v1.2 (locked before Phase 1). Companion files: `TRD.md` (how to build) and `AGENTS.md` (rules for the coding agent).

## 1. Summary
One place for JUET's college fests, events and clubs, available as a website and an Android app. It replaces scattered WhatsApp groups: students join clubs, register for events and get only the notifications that concern them. Built by one student, independently, on a zero budget, to be pitched to the college later.

## 2. Problem
- Club and fest information is spread over many WhatsApp groups and gets buried.
- Students miss deadlines and workshops.
- Coordinators have no clean member list or registration list.

## 3. Goals
1. A student finds any event and registers in under 1 minute.
2. A coordinator publishes an announcement in under 30 seconds (3 taps plus typing).
3. A first-time user understands every screen without help.
4. A new fest theme needs no code change and no app update.

Success measures (first semester, targets to revise after testing): 3+ active clubs, 200+ students signed up, 70% of those clubs' announcements posted in the app.

## 4. Users and roles
| Role | Who | Can do |
|---|---|---|
| Visitor | Not signed in | Browse clubs, fests, events, public posts |
| Student | Signed in | Everything above, plus join clubs, register, get notifications |
| Coordinator | Assigned per club | Manage that club: profile, members, posts, workshops, activities, registrations |
| Organiser | Assigned per fest edition | Manage that edition: theme, events, posts, registrations |
| Admin | App owner | Manage everything, assign coordinators and organisers, handle reports |

One person can hold several roles (a student who coordinates one club and joins two others).

## 5. Scope

### 5.1 Accounts
- A1. Sign in with Google. Admin setting can restrict sign-in to chosen email domains (off by default so outside-college fest guests can participate).
- A2. First login asks for name, enrolment number, branch, year and phone (phone optional). If signing in with `@juetguna.in`, pre-fill enrolment number from the email prefix (e.g. `251b715@juetguna.in` → `251B715`), editable and optional for non-JUET emails.
- A3. Edit profile; sign out.
- A4. Delete account from inside the app and from a public web page. Warn first if the user is a club's only coordinator or has upcoming paid registrations. Deleting an account deletes their profile, registrations and personal payment records completely. Exception: on a team-fee event where the leader already paid for teammates, preserve the team's payment status without the deleted leader's personal details so teammates do not lose their spots.
- A5. A visitor who taps Register or Join returns to that same page after sign-in and onboarding.
- A6. Email and password sign-in exists only for pre-created Play review accounts, which have no special rights. Nobody can sign up with email.

### 5.2 Clubs
- C1. Directory with logo, name, one-line description; search and category filter.
- C2. Club page tabs: About, Posts, Activities (workshops and activities), Members count.
- C3. Join instantly (open club) or request to join (approval club). Leave at any time.
- C4. Coordinator approves or rejects requests, removes members, adds co-coordinators (admin assigns the first).
- C5. Mute a club's notifications without leaving.

### 5.3 Fests and yearly editions
- F1. A fest (e.g. a cultural or tech fest) has one edition per year.
- F2. Each edition has its own theme: name, tagline, primary and accent colour, banner, logo.
- F3. Edition page shows theme, dates, venue, schedule, events and posts.
- F4. Past editions stay in an Archive, read-only.
- F5. States: draft (organisers only), published, archived.

### 5.4 Events, workshops and activities
- E1. Belongs to exactly one club or one fest edition.
- E2. Fields: title, type, description, poster, start and end, venue, registration window, seat limit, solo or team, team size, fee, up to 5 custom questions.
- E3. Members-only option for club events.
- E4. One-tap registration for solo events with no questions or fee.
- E5. Team events: one student creates a team and shares a join code; the team is complete at minimum size.
- E6. Cancel own registration before the window closes (paid and confirmed ones need the organiser).
- E7. "My registrations" list with status.
- E8. Managers see the list and export it as CSV.
- E9. Managers can cancel (with a reason) or reschedule an event; registrants are notified.
- E10. Capacity cannot go below current registrations. Fee and fee basis lock after the first registration; a UPI ID change asks for confirmation. Question IDs and types lock after the first registration.
- E11. Publishing an event offers "Also notify members".
- E12. Custom question types: text, single choice, checkbox; each can be required.
- E13. If a team leader leaves, the earliest member becomes leader. Teams below minimum size when registration closes are flagged to the organiser, who decides.

### 5.5 Paid events (manual UPI)
- M1. Manager sets fee and UPI ID.
- M2. Student sees amount, UPI ID with a Copy button and a QR with a Download button (an "Open UPI app" button is optional and may fail), pays, then enters the UTR.
- M2a. Fee is per person or per team, set per event. For a team fee the leader pays once and one approval confirms the whole team.
- M2b. While a payment is under review only the organiser can cancel it.
- M3. Status: awaiting payment, under review, confirmed, rejected (with reason).
- M4. The app never holds money and never marks a payment confirmed on its own.
- M5. Seats awaiting payment expire after 24 hours. Seats under review never expire automatically.
- M6. Refunds are handled by the organiser outside the app; the event page says so.

### 5.6 Posts and notifications
- P1. Coordinators and organisers post: title, message, optional image, audience (everyone, or members or registrants only). Images on members-only posts are stored privately.
- P2. Push notifications for: new post in a joined club, post in a fest you registered in, registration or payment status change, membership decision, event changed or cancelled, reminder 1 day before an event.
- P3. In-app notification inbox (works even if push is off).
- P4. Ask for notification permission after the first join or registration, with a reason, not on first launch.
- P5. Managers can edit or delete their posts. Edits show "edited" and send no new push. Deleted posts are hidden (soft deleted), visible to admin only.
- P6. Managers get pushes for join requests and payment reviews only (batched), not for every registration.

### 5.7 Admin panel (web, responsive)
- Create and edit clubs, fests, editions; assign roles; edit themes with a live preview; review reports; remove content; suspend users; see basic counts; view an audit log of admin actions.

### 5.8 Safety and privacy
- Report any post or event (once per user per item); hide posts from a club you have left or muted.
- Privacy policy, terms and contact page.
- The registration form says who will see the student's name, email and phone.
- Collect only the fields in A2. Contact details are visible only to managers of things you joined or registered for.

## 6. Not in this release
Chat or comments, in-app payment gateway, QR attendance, certificates, iOS store app (iPhone users use the website and can add it to the home screen), Hindi interface.

## 7. Screens
Bottom tabs on mobile: **Home, Events, Clubs, Me**, plus a **5th tab "Manage"** shown only to coordinators, organisers and admins. Desktop web shows the same tabs in a top bar. Fests and Archive open from the top of the Events tab.

| Screen | Main content | Primary button |
|---|---|---|
| Home | Current fest banner, your upcoming events, latest posts | none |
| Events | Upcoming list, filters: All, Fests, Workshops; Fests & Archive links | none |
| Event detail | Poster, when, where, seats, fee, description | Register |
| Fest edition | Themed banner, schedule, events | See events |
| Clubs | Search and cards | none |
| Club detail | About, posts, activities, members count | Join |
| Me | Profile, my clubs, registrations, notifications, settings | none |
| Manage | Only for managers: New post, New event, Members, Registrations | New post |

## 8. UX rules
- Simple words: "Join", "Register", "Send". No jargon.
- One primary button per screen.
- Body text 16px or larger, touch targets 48px or larger, AA contrast (themes are checked for it).
- Every list has loading, empty and error states with a next step.
- Light and dark mode.
- Fest colours apply to that edition's pages only, as fills (banners, badges, buttons), never as body text or link colour.

## 9. Non-functional requirements
- Usable on a low-end Android phone on slow mobile data: first screen under 3 s on 4G.
- Offline: previously viewed public pages open read-only, with an "offline" note.
- Designed for about 3,000 users and bursts of 300 people registering at once; seat limits never oversold.

## 10. Acceptance criteria (release gate)
1. Visitor browses without signing in; actions prompt sign-in.
2. Student joins an open club and receives that club's next post as a push and in the inbox.
3. A non-member cannot read a members-only post, even through the API.
4. A student cannot make themselves coordinator, organiser or admin.
5. Two people taking the last seat: exactly one succeeds.
6. Paid registration stays unconfirmed until a manager approves it.
7. Changing an edition's theme updates web and app without a new build.
8. Account deletion removes personal data.
9. All screens pass on a 360px-wide phone and on desktop.
10. Closed test run with real students and all critical bugs fixed.

## 11. Risks
| Risk | Response |
|---|---|
| Coordinators stay on WhatsApp | 30-second posting; share button that sends a post link to WhatsApp; onboard 2 to 3 clubs early |
| Independent app looks official | Say "unofficial, student-built" until approved; no college logo without permission |
| Fake coordinators | Only admin assigns the first coordinator |
| Payment fraud | Manual check against the organiser's bank statement; unique UTR |
| Free-tier limits | Image compression, usage checks, weekly backups |
| One developer | Staged build, automated tests on permissions and registration |

## 12. Assumptions confirmed
- Name "JUET Connect" is a placeholder.
- Paid events exist and support both per-person and per-team fees.
- Outside-college guests can register when domain restriction is off.
- Developer account is Google Play (plan for 12 testers × 14 continuous days).
