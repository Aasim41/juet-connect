import { TACHYON_EVENTS, TACHYON_SPEAKERS } from './tachyonData';
import type { TachyonScheduleEvent, TachyonSpeaker } from './tachyonData';
import { TACHYON_TEAM_MEMBERS } from './tachyonTeam';
import type { FestTeamMember } from './tachyonTeam';

export interface FestMerchItem {
  title: string;
  priceInr: number;
  note: string;
  frontImage?: string | null;
  backImage?: string | null;
  sizes: Array<{ size: string; chestIn: number; lengthIn: number; shoulderIn: number }>;
}

export interface FestSocialLink {
  label: string;
  url: string;
}

/**
 * Maps fest schedule event IDs to live /events/:id registration records.
 * Any schedule item listed here displays a "Register" button directly on the
 * fest schedule and on its hosting club's Activities tab.
 */
export const SCHEDULE_REGISTRATION_MAP: Record<
  string,
  { eventId: string; label: string; badge: string }
> = {
  'css-battle': { eventId: 'evt-css-battle', label: 'Register', badge: 'Solo • Free' },
  codemania: { eventId: 'evt-codemania', label: 'Register', badge: 'Solo • Free' },
  'laser-tag': { eventId: 'evt-laser-tag', label: 'Register', badge: 'Paid • UPI' },
  'robo-soccer': { eventId: 'evt-robo-soccer', label: 'Register', badge: 'Team • Paid' },
  'murder-mystery': { eventId: 'evt-murder-mystery', label: 'Register', badge: 'Team • Free' },
  hacksprint: { eventId: 'evt-hackathon', label: 'Register', badge: 'Team • Rs. 400' },
  'deq-bands': { eventId: 'evt-battle-bands', label: 'Register', badge: 'Band • Free' },
  'deq-starnight': { eventId: 'evt-alumni-talk', label: 'Register', badge: 'Open • Free' },
};

export interface FestDetailConfig {
  editionId: string;
  stats: Array<{ value: string; label: string }>;
  guestsLabel: string;
  guests: TachyonSpeaker[];
  schedule: TachyonScheduleEvent[];
  days: Array<{ id: 'day1' | 'day2' | 'day3'; label: string }>;
  merch: FestMerchItem | null;
  teamMembers: FestTeamMember[];
  teamWings: string[];
  gallery: string[];
  showcasePhotos: string[];
  aboutText: string;
  organisedBy: string;
  venueAddress: string;
  socials: FestSocialLink[];
}

export const FEST_DETAILS: Record<string, FestDetailConfig> = {
  'ed-tachyon-2027': {
    editionId: 'ed-tachyon-2027',
    stats: [
      { value: '55+', label: 'Ref Events' },
      { value: '11', label: 'Societies' },
      { value: '3', label: 'Days' },
      { value: '~Oct 29', label: 'Expected' },
    ],
    guestsLabel: 'Speakers',
    guests: [],
    schedule: [],
    days: [
      { id: 'day1', label: 'Day 1 · ~Oct 29' },
      { id: 'day2', label: 'Day 2 · ~Oct 30' },
      { id: 'day3', label: 'Day 3 · ~Oct 31' },
    ],
    merch: null,
    teamMembers: [],
    teamWings: ['Organizers', 'Designing', 'Operation & Management', 'Sponsorship', 'Marketing', 'Hospitality', 'Curation', 'Development'],
    gallery: [],
    showcasePhotos: ['/tachyon/about-1.jpeg', '/tachyon/about-2.jpeg', '/tachyon/about-3.jpeg'],
    aboutText:
      'Upcoming 2027 edition of Tachyon — JUET Guna’s flagship annual technical festival. Exact dates, theme and lineup are TBD. Expected around October 29–31, 2027 using Tachyon 2026 (Halloween Edition, Oct 29–31, 2026) in the Archive as last year’s reference.',
    organisedBy: 'Student Technical Council & Faculty Steering Board',
    venueAddress: 'JUET Campus, A.B. Road, Raghogarh, Guna (M.P.)',
    socials: [
      { label: 'Instagram (@tachyon_juet)', url: 'https://www.instagram.com/tachyon_juet/' },
      { label: 'LinkedIn (tachyon-juet)', url: 'https://www.linkedin.com/company/tachyon-juet/' },
    ],
  },
  'ed-tachyon-2026': {
    editionId: 'ed-tachyon-2026',
    stats: [
      { value: String(TACHYON_EVENTS.length), label: 'Events' },
      { value: '11', label: 'Societies' },
      { value: String(TACHYON_SPEAKERS.length), label: 'Speakers' },
      { value: String(TACHYON_TEAM_MEMBERS.length), label: 'Crew' },
    ],
    guestsLabel: 'Speakers',
    guests: TACHYON_SPEAKERS,
    schedule: TACHYON_EVENTS,
    days: [
      { id: 'day1', label: 'Day 1 · Oct 29' },
      { id: 'day2', label: 'Day 2 · Oct 30' },
      { id: 'day3', label: 'Day 3 · Oct 31' },
    ],
    merch: {
      title: "Official Tachyon'26 Tee",
      priceInr: 375,
      note: 'Limited Halloween Edition campus drop — pick up from the fest desk.',
      frontImage: '/tachyon/merch-front.webp',
      backImage: '/tachyon/merch-back.webp',
      sizes: [
        { size: 'S', chestIn: 38, lengthIn: 27, shoulderIn: 18.5 },
        { size: 'M', chestIn: 40, lengthIn: 28, shoulderIn: 19.5 },
        { size: 'L', chestIn: 42, lengthIn: 29, shoulderIn: 20.5 },
        { size: 'XL', chestIn: 44, lengthIn: 30, shoulderIn: 21.5 },
        { size: '2XL', chestIn: 46, lengthIn: 31, shoulderIn: 22.5 },
      ],
    },
    teamMembers: TACHYON_TEAM_MEMBERS,
    teamWings: [
      'Organizers',
      'Designing',
      'Operation & Management',
      'Sponsorship',
      'Marketing',
      'Hospitality',
      'Curation',
      'Development',
    ],
    gallery: [
      '/tachyon/gallery/DSC02512.JPG',
      '/tachyon/gallery/DSC02667.JPG',
      '/tachyon/gallery/DSC03391.JPG',
      '/tachyon/gallery/DSC03991.JPG',
    ],
    showcasePhotos: ['/tachyon/about-1.jpeg', '/tachyon/about-2.jpeg', '/tachyon/about-3.jpeg'],
    aboutText:
      'Tachyon is the flagship annual technical festival of Jaypee University of Engineering & Technology (JUET), Guna, M.P. — bringing together 1,500+ students across coding, robotics, electronics, cybersecurity, AR/VR and workshops.',
    organisedBy: 'Student Technical Council & Faculty Steering Board',
    venueAddress: 'JUET Campus, A.B. Road, Raghogarh, Guna (M.P.)',
    socials: [
      { label: 'Instagram (@tachyon_juet)', url: 'https://www.instagram.com/tachyon_juet/' },
      { label: 'LinkedIn (tachyon-juet)', url: 'https://www.linkedin.com/company/tachyon-juet/' },
    ],
  },
  'ed-dequinox-2027': {
    editionId: 'ed-dequinox-2027',
    stats: [
      { value: '7', label: 'Categories' },
      { value: '5', label: 'JYC Wings' },
      { value: '3', label: 'Days' },
      { value: 'TBD', label: 'Dates' },
    ],
    guestsLabel: 'Lineup',
    guests: [],
    schedule: [
      {
        id: 'deq-dance',
        name: 'Solo & Group Dance Battles',
        day: 'day1',
        dayLabel: 'Performing Arts',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'Open Air Theatre (OAT)',
        clubLabel: 'JYC Cultural Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'High-energy solo, duet and crew dance battles across classical, street and fusion styles.',
      },
      {
        id: 'deq-bands',
        name: 'Battle of the Bands & Singing',
        day: 'day1',
        dayLabel: 'Performing Arts',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'Open Air Theatre (OAT)',
        clubLabel: 'JYC Cultural Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Live band showdown plus western and classical solo/group singing competitions.',
      },
      {
        id: 'deq-nukkad',
        name: 'Nukkad Natak & Stage Drama',
        day: 'day2',
        dayLabel: 'Performing Arts',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'Nehru Plaza & Main Auditorium',
        clubLabel: 'JYC Cultural Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Street plays and stage dramatics focusing on storytelling, energy and ensemble craft.',
      },
      {
        id: 'deq-debate',
        name: 'Debate, Quiz & Slam Poetry',
        day: 'day2',
        dayLabel: 'Literary & Arts',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'LT-5, Academic Block',
        clubLabel: 'JYC Literary Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Parliamentary debate, general quiz and slam poetry sessions by the JYC Literary Wing.',
      },
      {
        id: 'deq-fine-arts',
        name: 'Sketching, Face Painting & Graffiti',
        day: 'day2',
        dayLabel: 'Literary & Arts',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'AB Corridor & Lawn',
        clubLabel: 'JYC Arts & Events Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Live sketching, face painting and campus graffiti installations across the fest grounds.',
      },
      {
        id: 'deq-fashion',
        name: 'Fashion Show (Ramp Walk)',
        day: 'day2',
        dayLabel: 'Fashion',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'Open Air Theatre (OAT)',
        clubLabel: 'JYC Arts & Events Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Choreographed theme-based fashion showcase and runway walk on the main stage.',
      },
      {
        id: 'deq-starnight',
        name: 'Open Mic, Star Night & DJ Finale',
        day: 'day3',
        dayLabel: 'Pro-Nights',
        date: 'TBD (Late Feb 2027)',
        time: 'Schedule TBD',
        venue: 'Main Auditorium & OAT',
        clubLabel: 'JYC Cultural & Media Wings',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Poetry, stand-up, celebrity headliner concert and closing DJ night.',
      },
    ],
    days: [
      { id: 'day1', label: 'Performing Arts' },
      { id: 'day2', label: 'Literary & Fine Arts' },
      { id: 'day3', label: 'Pro-Nights' },
    ],
    merch: null,
    teamMembers: [],
    teamWings: ['Cultural Wing', 'Literary Wing', 'Sports Wing', 'Arts & Events Management Wing', 'Media Wing'],
    gallery: [],
    showcasePhotos: [],
    aboutText:
      'D’Equinox is JUET Guna’s annual 3-day open cultural festival organised by the JUET Youth Club (JYC, est. 2004). Exact 2027 dates and lineup are TBD — D’Equinox 2026 (Feb 26–28, 2026) is archived under Past Editions.',
    organisedBy: 'JUET Youth Club (JYC)',
    venueAddress: 'Main Auditorium & OAT, JUET Guna (M.P.)',
    socials: [
      { label: 'Instagram (@juet.dequinox)', url: 'https://www.instagram.com/juet.dequinox/' },
      { label: 'Instagram (@juetyouthclub)', url: 'https://www.instagram.com/juetyouthclub/' },
    ],
  },
  'ed-dequinox-2026': {
    editionId: 'ed-dequinox-2026',
    stats: [
      { value: '7', label: 'Categories' },
      { value: '5', label: 'JYC Wings' },
      { value: '3', label: 'Days' },
      { value: 'Feb 26', label: '2026' },
    ],
    guestsLabel: 'Lineup',
    guests: [],
    schedule: [
      {
        id: 'deq26-dance',
        name: 'Solo & Group Dance Battles',
        day: 'day1',
        dayLabel: 'Day 1 · Feb 26',
        date: 'Feb 26, 2026',
        time: 'Completed',
        venue: 'Open Air Theatre (OAT)',
        clubLabel: 'JYC Cultural Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Solo, duet and group dance competitions held during D’Equinox 2026.',
      },
      {
        id: 'deq26-bands',
        name: 'Battle of the Bands & Singing',
        day: 'day1',
        dayLabel: 'Day 1 · Feb 26',
        date: 'Feb 26, 2026',
        time: 'Completed',
        venue: 'Open Air Theatre (OAT)',
        clubLabel: 'JYC Cultural Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Live bands plus western and classical singing competitions.',
      },
      {
        id: 'deq26-nukkad',
        name: 'Nukkad Natak & Stage Drama',
        day: 'day2',
        dayLabel: 'Day 2 · Feb 27',
        date: 'Feb 27, 2026',
        time: 'Completed',
        venue: 'Nehru Plaza & Main Auditorium',
        clubLabel: 'JYC Cultural Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Street plays and stage dramatics showcase.',
      },
      {
        id: 'deq26-lit',
        name: 'Debate, Quiz & Slam Poetry',
        day: 'day2',
        dayLabel: 'Day 2 · Feb 27',
        date: 'Feb 27, 2026',
        time: 'Completed',
        venue: 'LT-5, Academic Block',
        clubLabel: 'JYC Literary Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Literary competitions organised by the JYC Literary Wing.',
      },
      {
        id: 'deq26-arts',
        name: 'Sketching, Face Painting & Graffiti',
        day: 'day2',
        dayLabel: 'Day 2 · Feb 27',
        date: 'Feb 27, 2026',
        time: 'Completed',
        venue: 'AB Corridor & Lawn',
        clubLabel: 'JYC Arts & Events Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Fine arts and visual styling events across campus.',
      },
      {
        id: 'deq26-fashion',
        name: 'Fashion Show (Ramp Walk)',
        day: 'day2',
        dayLabel: 'Day 2 · Feb 27',
        date: 'Feb 27, 2026',
        time: 'Completed',
        venue: 'Open Air Theatre (OAT)',
        clubLabel: 'JYC Arts & Events Wing',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Choreographed fashion show on the main stage.',
      },
      {
        id: 'deq26-starnight',
        name: 'Star Night & DJ Finale',
        day: 'day3',
        dayLabel: 'Day 3 · Feb 28',
        date: 'Feb 28, 2026',
        time: 'Completed',
        venue: 'Main Auditorium & OAT',
        clubLabel: 'JYC Cultural & Media Wings',
        clubLogos: [],
        facultyInCharge: null,
        description: 'Closing celebrity pro-night and DJ evening of D’Equinox 2026 (aftermovie released late March 2026).',
      },
    ],
    days: [
      { id: 'day1', label: 'Day 1 · Feb 26' },
      { id: 'day2', label: 'Day 2 · Feb 27' },
      { id: 'day3', label: 'Day 3 · Feb 28' },
    ],
    merch: null,
    teamMembers: [],
    teamWings: ['Cultural Wing', 'Literary Wing', 'Sports Wing', 'Arts & Events Management Wing', 'Media Wing'],
    gallery: [],
    showcasePhotos: [],
    aboutText:
      'Past edition archive of D’Equinox 2026 (Marvel Edition — held February 26–28, 2026), organised by JUET Youth Club (JYC). Official @juet.dequinox poster featured a bold crimson-and-yellow Marvel comic-card theme across 3 days of performances.',
    organisedBy: 'JUET Youth Club (JYC)',
    venueAddress: 'Main Auditorium & OAT, JUET Guna (M.P.)',
    socials: [
      { label: 'Instagram (@juet.dequinox)', url: 'https://www.instagram.com/juet.dequinox/' },
      { label: 'Instagram (@juetyouthclub)', url: 'https://www.instagram.com/juetyouthclub/' },
    ],
  },
};
