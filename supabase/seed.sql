-- JUET Connect — Seed Data: Real JUET Clubs, Fests & Editions

insert into clubs (slug, name, parent_body, sub_clubs, category, summary, about, join_policy) values
  ('csi-development', 'CSI Development', 'CSI Student Branch', '{}', 'Tech', 'Web/app dev, CSS Battles, hackathons and software builds.', 'CSI Development Club under CSI Student Branch (Branch Code 0072, est. 2006) drives full-stack engineering, CSS Battles and Tachyon coding tracks.', 'open'),
  ('bitwise', 'CSI Bitwise', 'CSI Student Branch', '{}', 'Tech', 'Competitive programming hub: Kodeathon, Codemania, Newbie Code and Blind Code.', 'JUET Guna''s competitive programming hub under CSI Student Branch (0072), running Kodeathon, online and CL-lab contests.', 'open'),
  ('botnet', 'CSI Botnet', 'CSI Student Branch', '{}', 'Tech', 'Cybersecurity, Murder Mystery, Cryptic War and LAN parties.', 'Cybersecurity club under CSI Student Branch (0072) focused on ethical hacking, CTF problem solving and defensive security awareness.', 'approval'),
  ('csi-multimedia', 'CSI Multimedia', 'CSI Student Branch', '{}', 'Media', 'UI/UX design, video editing, Typolympics and Creatathon.', 'Visual design, filmmaking and multimedia wing under CSI Student Branch (0072).', 'open'),
  ('iete-isf', 'IETE Students'' Forum', 'Tech Societies & Chapters', array['Technical','Techno-Creative','Editorial','Inventory'], 'Tech', 'Electronics, IoT, robotics, Laser Tag and hardware circuits (ECE dept).', 'Backed by the ECE Department and IETE, ISF operates Technical, Techno-Creative, Editorial and Inventory sub-clubs.', 'approval'),
  ('gfg-juet', 'GFG Student Chapter', 'Tech Societies & Chapters', '{}', 'Tech', 'DSA practice sets, coding contests and Tachyon events.', 'GeeksforGeeks student community at JUET Guna helping peers build strong DSA fundamentals.', 'open'),
  ('gdsc-juet', 'GDSC JUET', 'Tech Societies & Chapters', '{}', 'Tech', 'Google Developer Student Club — Android, Cloud, ML and open source.', 'Student-led developer community at JUET Guna (github.com/GDSCJUET) focusing on Google technologies, labs and hackathons.', 'open'),
  ('mozilla-phoenix', 'Mozilla Phoenix', 'Tech Societies & Chapters', '{}', 'Tech', 'Open-source tooling, Act and Decode, War for Trezor and web standards.', 'Dedicated to open-source culture, collaborative coding workshops and campus tech quizzes.', 'open'),
  ('vr-ar-mr', 'VR AR MR Club', 'Tech Societies & Chapters', '{}', 'Tech', 'AR Photo Booth, Dare Tiles, VR Haunted and spatial tech.', 'Explores virtual, augmented and mixed reality builds on campus.', 'open'),
  ('rospinot', 'RoSPiNoT', 'Tech Societies & Chapters', '{}', 'Tech', 'Robotics society: ROS workshops, Robo Soccer, Robo Race and exhibitions.', 'Specialized student robotics group focusing on Robot Operating System (ROS) frameworks and Tachyon arenas.', 'approval'),
  ('mes', 'MES (Mechanical)', 'Departmental Forums', '{}', 'Tech', 'Gearbox Assembling, Suspension RC Car and mechanical builds.', 'Mechanical Engineering Society hosting practical hardware challenges.', 'open'),
  ('ce', 'CEF (Civil Forum)', 'Departmental Forums', '{}', 'Tech', 'Clay modelling, Float the Ball and civil design challenges.', 'Civil Engineering Forum hosting structural modelling and exhibitions.', 'open'),
  ('chef-juet', 'CHEF (Chemical Forum)', 'Departmental Forums', '{}', 'Tech', 'Departmental forum for chemical engineering seminars, workshops and builds.', 'Chemical Engineering Forum (CHEF) at JUET Guna promotes technical excellence, industry seminars and workshops.', 'open'),
  ('edc-juet', 'EDC (Entrepreneurial Cell)', 'Innovation & Entrepreneurship', '{}', 'Entrepreneurship', 'Startup culture, awareness camps, pitch competitions and mentorship.', 'Entrepreneurial Development Cell bridges industry and academia through camps, business-plan contests and mentorship.', 'open'),
  ('iic-juet', 'Student Council – IIC', 'Innovation & Entrepreneurship', '{}', 'Entrepreneurship', 'Institution''s Innovation Council — prototyping, design thinking and IPR.', 'Aligned with MoE Innovation Cell norms to cultivate campus innovation, prototyping and IPR awareness.', 'approval'),
  ('jyc-cultural', 'JYC Cultural Wing', 'JUET Youth Club (JYC)', '{}', 'Cultural', 'Music, dance, dramatics, Freshers'' Welcome and D''Equinox nights.', 'Part of JUET Youth Club (est. 2004). Organizes cultural spectacles and D''Equinox.', 'approval'),
  ('jyc-literary', 'JYC Literary Wing', 'JUET Youth Club (JYC)', '{}', 'Literary', 'Debates, quizzes, Alfaaz, Writers Heart, Vartika magazine & Atisarga.', 'Part of JUET Youth Club (@literary_wing_juet). A club for literature & creativity — where minds meet and words matter. Publishes Vartika and Atisarga.', 'open'),
  ('jyc-media', 'JYC Media Wing', 'JUET Youth Club (JYC)', '{}', 'Media', 'Cine Sanskriti, event photography, aftermovies and campus press coverage.', 'Part of JUET Youth Club (@_media_wing_). Presents standalone annual event Cine Sanskriti at Nehru Plaza and documents campus events.', 'open'),
  ('jyc-arts-events', 'JYC Arts & Events Wing', 'JUET Youth Club (JYC)', '{}', 'Cultural', 'Stage design, fine arts, graffiti, décor and fest ground execution.', 'Drives stage setup, visual styling and ground execution for D''Equinox.', 'open'),
  ('jyc-sports', 'JYC Sports Wing', 'JUET Youth Club (JYC)', '{}', 'Sports', 'Indoor and outdoor intra- and inter-university sports tournaments.', 'Coordinates campus sports leagues across JUET Guna.', 'open')
on conflict (slug) do nothing;

insert into fests (slug, name, about) values
  ('tachyon', 'Tachyon', 'JUET Guna''s flagship annual technical festival spanning coding, robotics, eSports, AR/VR and workshops.'),
  ('dequinox', 'D''Equinox', 'JUET Guna''s flagship annual cultural festival featuring music nights, drama, dance, fashion and literary events.')
on conflict (slug) do nothing;

insert into fest_editions (fest_id, year, theme_name, tagline, theme, venue, starts_on, ends_on, status)
select id, 2027, 'Upcoming Edition', 'Expected ~Oct 29–31, 2027 (based on 2026: Oct 29–31) — coding, robotics, eSports, AR/VR & workshops.',
  '{"primary":"#2d2318","accent":"#d99338"}'::jsonb,
  'JUET Campus, A.B. Road, Raghogarh, Guna (M.P.)', '2027-10-29', '2027-10-31', 'published'
from fests where slug = 'tachyon'
on conflict (fest_id, year) do nothing;

insert into fest_editions (fest_id, year, theme_name, tagline, theme, venue, starts_on, ends_on, status)
select id, 2026, 'Halloween Edition', 'Past edition (Oct 29–31, 2026) — 55 events, 11 societies, 3 speakers, 1,500+ engineers.',
  '{"primary":"#231917","accent":"#d97724"}'::jsonb,
  'JUET Campus, A.B. Road, Raghogarh, Guna (M.P.)', '2026-10-29', '2026-10-31', 'archived'
from fests where slug = 'tachyon'
on conflict (fest_id, year) do nothing;

insert into fest_editions (fest_id, year, theme_name, tagline, theme, venue, starts_on, ends_on, status)
select id, 2027, 'Upcoming Edition', 'JUET Guna''s 3-day cultural fest — dates TBD (typically late Feb / early Mar).',
  '{"primary":"#6e1f2e","accent":"#d4a234"}'::jsonb,
  'Main Auditorium & OAT, JUET Guna', '2027-02-26', '2027-02-28', 'published'
from fests where slug = 'dequinox'
on conflict (fest_id, year) do nothing;

insert into fest_editions (fest_id, year, theme_name, tagline, theme, venue, starts_on, ends_on, status)
select id, 2026, 'Marvel Edition', 'Past edition (Feb 26–28, 2026) — Marvel comic-panel theme, music, drama, dance & star nights.',
  '{"primary":"#8e161d","accent":"#f4c41c"}'::jsonb,
  'Main Auditorium & OAT, JUET Guna', '2026-02-26', '2026-02-28', 'archived'
from fests where slug = 'dequinox'
on conflict (fest_id, year) do nothing;
