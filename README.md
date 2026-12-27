# JUET Connect

Unofficial, student-built mobile-first app for **Jaypee University of Engineering & Technology (JUET), Guna** — bringing clubs, wings, fests, standalone flagship events, notices, and registrations into one clean app.

## Highlights

- **20-body campus ecosystem** grouped under 5 umbrella bodies (`JUET Youth Club`, `CSI Student Branch`, `Tech Societies & Chapters`, `Departmental Forums`, `Innovation & Entrepreneurship`), each with independent per-wing coordinators and internal-only visibility rules.
- **Unique cinematic themes** per fest and event:
  - **D'Equinox 2027** — Grand Velvet Stage (expected ~Feb 26–28, 2027)
  - **Tachyon 2027** — Copper Blueprint Noir (expected ~Oct 29–31, 2027)
  - **Cine Sanskriti 2027 & 2026** — 35mm Bollywood Cinema Marquee (`JYC Media Wing`)
  - **D'Equinox 2026** — Marvel Edition comic-panel archive (`Feb 26–28, 2026`)
  - **Tachyon 2026** — Halloween Edition / Haunted Manor archive (`Oct 29–31, 2026`)
- **Wing activity & notice composers** with banner/photo uploads, sub-club tagging, custom registration questions, free/paid UPI + QR + UTR flows, and strict internal-only gating.
- **GSAP motion choreography** respecting `prefers-reduced-motion` + route-level code splitting.
- **Automated Android APK builds** via GitHub Actions + Capacitor, published directly to GitHub Releases.

## Local development

```bash
npm ci
npm run dev
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Supabase backend (Phase 2)

SQL migrations, RLS policies, RPCs, pgTAP tests, and seed data live under `supabase/`. See `SUPABASE_SETUP.md` for connecting a live project.
