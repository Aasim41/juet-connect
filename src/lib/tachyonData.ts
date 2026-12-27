export interface TachyonScheduleEvent {
  id: string;
  name: string;
  day: 'day1' | 'day2' | 'day3';
  dayLabel: string;
  date: string;
  time: string;
  venue: string;
  clubLabel: string;
  clubLogos: string[];
  facultyInCharge: string | null;
  description: string;
}

export interface TachyonSpeaker {
  id: string;
  name: string;
  roles: string[];
  image: string;
}

export const TACHYON_SPEAKERS: TachyonSpeaker[] = [
  {
    "id": "anand-prakash",
    "name": "Anand Prakash",
    "roles": [
      "CEO & Founder, Farm for Full Potential LLP",
      "Director, Gi4QC Forum",
      "President, IIT Roorkee AA"
    ],
    "image": "/speakers/anand-prakash.webp"
  },
  {
    "id": "akarsh-vyas",
    "name": "Akarsh Vyas",
    "roles": [
      "Instructor, Sheryians Coding School",
      "Content Creator"
    ],
    "image": "/speakers/akarsh-vyas.webp"
  },
  {
    "id": "jyoti-dubey",
    "name": "Jyoti Dubey",
    "roles": [
      "AI Native Engineer at Microsoft"
    ],
    "image": "/speakers/jyoti-dubey.webp"
  }
];

export const TACHYON_EVENTS: TachyonScheduleEvent[] = [
  {
    "id": "inauguration",
    "name": "Inauguration",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "4.30 PM - 6.00PM",
    "venue": "LT-5",
    "clubLabel": "ALL CLUBS",
    "clubLogos": [],
    "facultyInCharge": "ALL Club Faculty Incharge",
    "description": "Fest Inaugration + Guest Session-1 and 2"
  },
  {
    "id": "creatathon",
    "name": "Creatathon",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29 - Oct 31, 2026",
    "time": "ALL 3 DAY",
    "venue": "Online",
    "clubLabel": "CSI-MM",
    "clubLogos": [
      "/logos/multimedia.png"
    ],
    "facultyInCharge": "Dr. Amit Rathi",
    "description": "Students will make a 3 day montage video or a short film featuring the events they participated in the tech fest - Tachyon 26"
  },
  {
    "id": "laser-tag",
    "name": "Laser tag",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "6:00 PM - 9:00 PM",
    "venue": "ISF Room",
    "clubLabel": "ISF",
    "clubLogos": [
      "/logos/isf.png"
    ],
    "facultyInCharge": "Dr.Jitendra Raghuwanshi, Dr. Rajesh Vishwakarma, Mr. Hansmukh Kumhar",
    "description": "Event in dark here you have to find right path for your laser"
  },
  {
    "id": "css-battle",
    "name": "CSS Battle",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "7:00 PM - 8:00 PM",
    "venue": "LT-2",
    "clubLabel": "CSI-Development",
    "clubLogos": [
      "/logos/development.png"
    ],
    "facultyInCharge": "Dr. Vikram Singh Chauhan, Mr. Gugadass",
    "description": "Recreate given designs using CSS in a competitive coding challenge."
  },
  {
    "id": "dare-tiles",
    "name": "Dare Tiles",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "7:00 PM - 9:00 PM",
    "venue": "Nehru Plaza",
    "clubLabel": "VR AR MR",
    "clubLogos": [
      "/logos/arvrmr.png"
    ],
    "facultyInCharge": "Dr. Rohit Mishra, Mr. Shishir Thakur",
    "description": "Truth & Dare but the AR way!!!"
  },
  {
    "id": "float-the-ball",
    "name": "Float the ball",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "7:00 PM- 9:00 PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CE",
    "clubLogos": [
      "/logos/ce.png"
    ],
    "facultyInCharge": "Dr. V.S Babu, Dr. Abhishek Verma Mr Raghvendra Singh Chauhan",
    "description": "A ball-floating challenge using pipes and other materials."
  },
  {
    "id": "codemania",
    "name": "Codemania",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "6:00 PM - 10:00 PM",
    "venue": "Online",
    "clubLabel": "CSI-Bitwise",
    "clubLogos": [
      "/logos/bitwise.png"
    ],
    "facultyInCharge": "Dr. Amit Rathi, Mr. Gugadass",
    "description": "Online competitive programming contest"
  },
  {
    "id": "murder-mystery",
    "name": "Murder Mystery",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "7:00 PM - 8:00 PM",
    "venue": "LT-1",
    "clubLabel": "CSI-Botnet",
    "clubLogos": [
      "/logos/botnet.png"
    ],
    "facultyInCharge": "Dr. Prateek Pandey, Dr. Rahul Pachauri",
    "description": "Online event"
  },
  {
    "id": "gearbox-assembling",
    "name": "Gearbox Assembling",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "7:00 PM - 9:00 PM",
    "venue": "MES CLUB",
    "clubLabel": "MES",
    "clubLogos": [
      "/logos/mes.png"
    ],
    "facultyInCharge": "Dr. Pankaj Gupta, Dr. Manoj Dubey",
    "description": "Gearbox Assembling"
  },
  {
    "id": "act-and-decode",
    "name": "Act and Decode",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "8:00 PM - 9:00 PM",
    "venue": "Nehru Plaza",
    "clubLabel": "Mozilla",
    "clubLogos": [
      "/logos/mozilla.png"
    ],
    "facultyInCharge": "Dr. Shekhar Singh,Mr. Mohan Agrawal",
    "description": "One player Act out the character shown on their partner's forehead, while the identify and guess who it is."
  },
  {
    "id": "robo-soccer",
    "name": "Robo soccer",
    "day": "day1",
    "dayLabel": "Day 1 - Oct 29",
    "date": "Oct 29, 2026",
    "time": "8:00 PM - 9:00 PM",
    "venue": "AB corridor",
    "clubLabel": "Rospinot",
    "clubLogos": [
      "/logos/rospinot.png"
    ],
    "facultyInCharge": "Dr. Tamanna Agarwal, Mr. Sanjay Singh",
    "description": "Robo Soccer is a robotic football competition where autonomous robots compete to score goals using sensors, programming, and intelligent movement."
  },
  {
    "id": "clay-modelling",
    "name": "Clay modelling",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "11:00AM- 1:00 PM",
    "venue": "CE Department",
    "clubLabel": "CE",
    "clubLogos": [
      "/logos/ce.png"
    ],
    "facultyInCharge": "Dr. Nitin Samaiya, Mr Ravindra Goliya Mr. Sanjeev Kumar Mehar",
    "description": "Create models and shapes using clay."
  },
  {
    "id": "science-exhibition",
    "name": "Science Exhibition",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "1:00PM-3:00PM",
    "venue": "AB Corridor",
    "clubLabel": "MES,CE,CHE,ROSPINOT ,VR AR MR",
    "clubLogos": [
      "/logos/mes.png",
      "/logos/ce.png",
      "/logos/rospinot.png",
      "/logos/arvrmr.png"
    ],
    "facultyInCharge": "Respective Club Faculty Incharge, Dr. Kamini Bhasin, Dr. Pradeep Kumar",
    "description": "Official Tachyon 2026 event at JUET Guna."
  },
  {
    "id": "newbie-code",
    "name": "Newbie Code",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "11:00AM-1:00PM",
    "venue": "CL-3,4,5",
    "clubLabel": "CSI-Bitwise",
    "clubLogos": [
      "/logos/bitwise.png"
    ],
    "facultyInCharge": "Dr. Jitendra Parmar,MR. ARUN ARYA Respective CSE LAB STAFF",
    "description": "Offline Competitive Programming Contest"
  },
  {
    "id": "tdm",
    "name": "Tdm",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "1:00 PM - 3:00 PM",
    "venue": "Infront of ISF room",
    "clubLabel": "ISF",
    "clubLogos": [
      "/logos/isf.png"
    ],
    "facultyInCharge": "Dr. Ranu Gupta, Dr. Rishika Chauhan Mr. Santosh Khernar",
    "description": "A team deathmatch-style shooting game."
  },
  {
    "id": "typolympics",
    "name": "Typolympics",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "1:00PM-4:00PM",
    "venue": "CL-3",
    "clubLabel": "CSI-MM&UI/UX",
    "clubLogos": [
      "/logos/multimedia.png"
    ],
    "facultyInCharge": "Dr. P.S Banerjee, Mr. Ratnesh Tiwari",
    "description": "Participants will here try to just type in some sentences through the keyboard, but not only with their hands."
  },
  {
    "id": "oil-extraction",
    "name": "Oil Extraction",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "1:00PM-3:00PM",
    "venue": "T&P Cell Corridor",
    "clubLabel": "CHE",
    "clubLogos": [],
    "facultyInCharge": "Dr. K.N. Gupta. Mr. Arun Arya",
    "description": "Learn about extracting oil from oilseeds and other raw materials."
  },
  {
    "id": "auction-arena",
    "name": "Auction Arena",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "3:00 PM-5:00PM",
    "venue": "LT-4",
    "clubLabel": "EDC",
    "clubLogos": [],
    "facultyInCharge": "Dr. Prateek Pandey, Dr. Rahul Pachauri",
    "description": "An IPL-style auction where teams build their ideal team and compete based on their selections"
  },
  {
    "id": "fill-with-three",
    "name": "Fill with three",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "02:00PM-04:00PM",
    "venue": "AB Corridor",
    "clubLabel": "GFG",
    "clubLogos": [
      "/logos/gfg.png"
    ],
    "facultyInCharge": "Dr. Amiya K Sahoo, Mr. Shishir Thakur,",
    "description": "3 circles 3 player, and they will make 3 balls in there own circle by snatching from another player assigned circle"
  },
  {
    "id": "cryptic-war",
    "name": "Cryptic war",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "3:00 PM-5:00PM",
    "venue": "CL-4",
    "clubLabel": "CSI-Botnet",
    "clubLogos": [
      "/logos/botnet.png"
    ],
    "facultyInCharge": "Dr. K.B Meena Mr. Ratnesh Tiwari",
    "description": "An offline competitive event."
  },
  {
    "id": "bid-to-build",
    "name": "Bid to Build",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "3:00PM-5:00PM",
    "venue": "LT-2",
    "clubLabel": "ISD",
    "clubLogos": [],
    "facultyInCharge": "Dr. Sandeep Shrivastava, Dr. Sandeep Arya",
    "description": "Teams will have bid for founders and make a group of 4-5. Teams with highest total networth will win."
  },
  {
    "id": "rapid-fire",
    "name": "Rapid Fire",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "3:00PM-5:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CSI-Development",
    "clubLogos": [
      "/logos/development.png"
    ],
    "facultyInCharge": "Dr. Amit Rathi Mr. Gugadass",
    "description": "Rapid Fire is a fast-paced quiz event where participants compete to answer questions, with the first person to press the buzzer getting the chance to respond."
  },
  {
    "id": "arcade-box",
    "name": "Arcade Box",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "2:00PM-7:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CSI-MM&UI/UX",
    "clubLogos": [
      "/logos/multimedia.png"
    ],
    "facultyInCharge": "Dr. Gaurav Saxena, Mr. Suraj Prasad",
    "description": "A 1v1 gaming event featuring retro and competitive games."
  },
  {
    "id": "robo-puzzle",
    "name": "Robo puzzle",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "2:00PM-6:00PM",
    "venue": "Cafeteria",
    "clubLabel": "Rospinot",
    "clubLogos": [
      "/logos/rospinot.png"
    ],
    "facultyInCharge": "Dr. Dinesh Kumar Verma, Mr. Sanjay Singh",
    "description": "Solve challenge then robots are run on your command"
  },
  {
    "id": "road-rage",
    "name": "Road Rage",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "4:00PM-7:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "AI/ML",
    "clubLogos": [],
    "facultyInCharge": "Dr. Baliram Gupta, Dr. Vaibhav Bisht Mr. Shesh Pratap Singh",
    "description": "Control the car with the hand gesture and race with your reflex, and rule the track"
  },
  {
    "id": "stumble-guys",
    "name": "Stumble guys",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "4:00-6:00PM",
    "venue": "LT-3",
    "clubLabel": "GFG",
    "clubLogos": [
      "/logos/gfg.png"
    ],
    "facultyInCharge": "Dr. Santosh Bobade, Mr. Tarun Bharadwaj",
    "description": "Stumble guys phone game"
  },
  {
    "id": "loop-wire",
    "name": "Loop wire",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "4:00 PM -7:00PM",
    "venue": "Infront of Tuck-1",
    "clubLabel": "ISF",
    "clubLogos": [
      "/logos/isf.png"
    ],
    "facultyInCharge": "Dr. Mukesh Chandra, Mr.Ajay Dakhad",
    "description": "Test your precision by navigating a wire-based challenge."
  },
  {
    "id": "vr-haunted",
    "name": "VR Haunted",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "6:00 PM-7:00PM",
    "venue": "AB Corridor",
    "clubLabel": "VR AR MR",
    "clubLogos": [
      "/logos/arvrmr.png"
    ],
    "facultyInCharge": "Dr. Mukesh Chandra, Mr.Bhanu Pratap Arya",
    "description": "VR Haunted House Escape Room"
  },
  {
    "id": "nuclear-power-plant",
    "name": "Nuclear Power Plant",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "5:00PM-7:00PM",
    "venue": "T&P Cell Corridor",
    "clubLabel": "CHE",
    "clubLogos": [],
    "facultyInCharge": "Dr. Jitendra Kumar Sahu, Mr. Sanjeev Kumar Mehar Mr Raghvendra Singh Chauhan",
    "description": "Explore how controlled nuclear fission generates electricity."
  },
  {
    "id": "guest-session-3",
    "name": "Guest Session -3",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "7:00PM-8:00PM",
    "venue": "MPH",
    "clubLabel": "Tachyon Team",
    "clubLogos": [],
    "facultyInCharge": "Dr. Subas Chandra Dash, Dr. Rajneesh Atre , Mr. Gugadass",
    "description": "Official Tachyon 2026 event at JUET Guna."
  },
  {
    "id": "hacksprint",
    "name": "Hacksprint",
    "day": "day2",
    "dayLabel": "Day 2 - Oct 30",
    "date": "Oct 30, 2026",
    "time": "8:00PM-11:00PM",
    "venue": "MPH",
    "clubLabel": "CSI-Development",
    "clubLogos": [
      "/logos/development.png"
    ],
    "facultyInCharge": "Dr, Shefali Gupta, Mr. Navaljeet Singh, MR. ARUN ARYA, Ms. Sarita Sahni,l, Mr. Manoj Tiwari",
    "description": "A 12-hour hackathon where participants collaborate to develop innovative solutions through coding, creativity, and problem-solving."
  },
  {
    "id": "ar-photo-booth",
    "name": "Ar Photo Booth",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "10:00AM-3:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "VR AR MR",
    "clubLogos": [
      "/logos/arvrmr.png"
    ],
    "facultyInCharge": "Dr. Manish Vishwakarma, Mr. Santosh Khernar",
    "description": "Take photos using an augmented reality haunted-themed photo booth."
  },
  {
    "id": "hidden-horizon",
    "name": "Hidden horizon",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "10:00 AM-1:00 PM",
    "venue": "LT-2",
    "clubLabel": "AI/ML",
    "clubLogos": [],
    "facultyInCharge": "Dr. Amiya K Sahoo, Mr.Dharmendra sharma",
    "description": "Follow clues and uncover hidden treasure."
  },
  {
    "id": "blind-code",
    "name": "Blind Code",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "11:00 AM-01:00 PM",
    "venue": "CL-3,4,5",
    "clubLabel": "CSI-Bitwise",
    "clubLogos": [
      "/logos/bitwise.png"
    ],
    "facultyInCharge": "Dr. Animesh Dubey, Respective CSE LAB STAFF",
    "description": "One participant views the screen while another types the code without seeing it."
  },
  {
    "id": "blind-fold-tic-tac-toe",
    "name": "Blind fold tic tac toe",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "11:00PM-01:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CE",
    "clubLogos": [
      "/logos/ce.png"
    ],
    "facultyInCharge": "Dr. S.N. Yadav, Mr. Gugadass",
    "description": "Play tic-tac-toe while blindfolded."
  },
  {
    "id": "suspension-rc-car",
    "name": "Suspension RC Car",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "11:00AM- 1:00 PM",
    "venue": "ME Club",
    "clubLabel": "MES",
    "clubLogos": [
      "/logos/mes.png"
    ],
    "facultyInCharge": "Mr. Abhishek Singh, Mr Ajay Dakhad",
    "description": "Demonstrate RC cars on a track."
  },
  {
    "id": "cup-and-ball",
    "name": "Cup and Ball",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "11:00PM-1:00PM",
    "venue": "AB corridor",
    "clubLabel": "ISD",
    "clubLogos": [],
    "facultyInCharge": "Dr. Jitendra Kumar Sahu, Dr. Vaibhav Bisht",
    "description": "Score points by throwing balls into cups; the highest scorer wins."
  },
  {
    "id": "lan-party-mine-rush",
    "name": "Lan party(mine rush)",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "2:00 PM - 4:00PM",
    "venue": "AB corridor",
    "clubLabel": "CSI-Botnet",
    "clubLogos": [
      "/logos/botnet.png"
    ],
    "facultyInCharge": "Dr. Malti Nagle",
    "description": "A LAN-based Minecraft parkour challenge."
  },
  {
    "id": "war-for-trezor",
    "name": "War for trezor",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "11:00 AM- 1:00 PM",
    "venue": "LT-1",
    "clubLabel": "Mozilla",
    "clubLogos": [
      "/logos/mozilla.png"
    ],
    "facultyInCharge": "Dr. Pankaj Dumka, Dr. Deepak Kumar Rai",
    "description": "Decode clues and solve quizzes to uncover hidden treasure"
  },
  {
    "id": "carbon-purification",
    "name": "Carbon Purification",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "11:00 AM- 1:00 PM",
    "venue": "T&P Cell Corridor",
    "clubLabel": "CHE",
    "clubLogos": [],
    "facultyInCharge": "Dr. K.N. Gupta. Mr. Arun Arya",
    "description": "Learn about processes used to remove impurities from carbon."
  },
  {
    "id": "standards-writing",
    "name": "Standards Writing",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "2:00PM-3:00PM",
    "venue": "LT-3",
    "clubLabel": "IEEE",
    "clubLogos": [],
    "facultyInCharge": "Dr. Subodh Singhal, Mr. Suraj Bajolia",
    "description": "A technical writing session focused on IEEE standards."
  },
  {
    "id": "the-final-protocol",
    "name": "The Final Protocol",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "2:00PM-4:00PM",
    "venue": "LT-2",
    "clubLabel": "GFG",
    "clubLogos": [
      "/logos/gfg.png"
    ],
    "facultyInCharge": "Dr. Divya Jain, Mr. Shesh Pratap Singh",
    "description": "Solve individual codes and combine them to crack a final team challenge."
  },
  {
    "id": "predict-output-game",
    "name": "Predict output Game",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "3:00AM-6:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CSI-Bitwise",
    "clubLogos": [
      "/logos/bitwise.png"
    ],
    "facultyInCharge": "Dr Mahakant Sharma,Mr. Tarun Bharadwaj",
    "description": "Predict the correct output of given programming questions."
  },
  {
    "id": "robo-race",
    "name": "Robo race",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "04:00PM-07:00PM",
    "venue": "Tuck Shop",
    "clubLabel": "Rospinot",
    "clubLogos": [
      "/logos/rospinot.png"
    ],
    "facultyInCharge": "Dr. Deepak Sharma, MR. ARUN ARYA",
    "description": "Race robots along a track, testing speed and precision."
  },
  {
    "id": "ctrl-z",
    "name": "CTRL + Z",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "4:00 PM - 6:00 PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CSI-Development",
    "clubLogos": [
      "/logos/development.png"
    ],
    "facultyInCharge": "Dr. Prateek Pandey, K.B. Meena",
    "description": "Gaming event CTRL + Z is a fun, command-based game where participants use cards and cups to build and modify stacks by following instructions and performing actions"
  },
  {
    "id": "plasma-gun",
    "name": "Plasma Gun",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "4:00PM- 6:00PM",
    "venue": "T&P Cell Corridor",
    "clubLabel": "CHE",
    "clubLogos": [],
    "facultyInCharge": "Dr. Rahul Shrivastava Mr. Manoj Tiwari",
    "description": "Explore plasma generation and its potential industrial applications."
  },
  {
    "id": "codm-clash",
    "name": "CODM Clash",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "5:00 PM-7:00 PM",
    "venue": "LT-4",
    "clubLabel": "VR AR MR",
    "clubLogos": [
      "/logos/arvrmr.png"
    ],
    "facultyInCharge": "Dr. Santosh Bobade, Mr. Prakash Saini",
    "description": "A competitive Call of Duty gaming event."
  },
  {
    "id": "logo-puzzle",
    "name": "Logo puzzle",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "5:00PM - 7:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "CSI-Development",
    "clubLogos": [
      "/logos/development.png"
    ],
    "facultyInCharge": "Dr. Subas Chandra Dash, Mr Raghvendra Singh Chauhan",
    "description": "Identify and assemble incomplete or jumbled logos."
  },
  {
    "id": "spin-the-chaos",
    "name": "Spin the Chaos",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "5:00PM-7:00PM",
    "venue": "Nehru Plaza",
    "clubLabel": "EDC",
    "clubLogos": [],
    "facultyInCharge": "Dr. Amit Sharma, Mr. Bhanu Pratap Arya",
    "description": "Spin a wheel and complete the challenge assigned to you."
  },
  {
    "id": "find-the-circuit",
    "name": "Find the circuit",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "6:00 PM - 9:00 PM",
    "venue": "Infront of tuck 1",
    "clubLabel": "ISF",
    "clubLogos": [
      "/logos/isf.png"
    ],
    "facultyInCharge": "Dr. Jitendra Kanungo, Mr. Suraj Bajolia",
    "description": "Find a hidden box and assemble a circuit within a time limit."
  },
  {
    "id": "sucked-up",
    "name": "Sucked Up",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "6:00 PM - 9:00 PM",
    "venue": "Near LT-02",
    "clubLabel": "CHE",
    "clubLogos": [],
    "facultyInCharge": "Dr. K.N. Gupta. Mr. Arun Arya",
    "description": "An event listed under this name; further description needs confirmation."
  },
  {
    "id": "water-jet",
    "name": "Water Jet",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "6:00 PM- 8:00 PM",
    "venue": "Nehru Plaza",
    "clubLabel": "MES",
    "clubLogos": [
      "/logos/mes.png"
    ],
    "facultyInCharge": "Dr. Kedari Lal Dhaker, Mr. Raju Arya",
    "description": "Launch water-filled bottles using a pump-powered mechanism."
  },
  {
    "id": "glitch-bgmi-tournament-as-collaborator",
    "name": "Glitch BGMI Tournament (as collaborator)",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "6:00 PM- 9:00 PM",
    "venue": "LT-1 & LT-2",
    "clubLabel": "Mozilla & CSI-MM&UI/UX",
    "clubLogos": [
      "/logos/mozilla.png",
      "/logos/multimedia.png"
    ],
    "facultyInCharge": "Ms. Reenu Rajpoot, Mr. Sourabh Bhaskar Mr. Navneet Ram",
    "description": "Students participating in gaming tournament"
  },
  {
    "id": "egyptian-pyramid",
    "name": "Egyptian pyramid",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "7:00 PM- 9:00 PM",
    "venue": "Nehru Plaza",
    "clubLabel": "GFG",
    "clubLogos": [
      "/logos/gfg.png"
    ],
    "facultyInCharge": "Dr. Neha Sharma, Dr. Dilip Sharma",
    "description": "Team of 4 with strings they will pick cup where 4 strings will tied up with rubber band and will make pyramid"
  },
  {
    "id": "clash-royale",
    "name": "Clash Royale",
    "day": "day3",
    "dayLabel": "Day 3 - Oct 31",
    "date": "Oct 31, 2026",
    "time": "7:00 PM- 9:00 PM",
    "venue": "LT-3",
    "clubLabel": "EDC",
    "clubLogos": [],
    "facultyInCharge": "Dr. Rajesh Kumar Vishwakarma, Mr. Hanshmukh Kumar",
    "description": "Teams compete against each other in Clash Royale."
  }
];
