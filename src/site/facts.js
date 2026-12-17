// What the home page says. Plain data: the page renders it as HTML at build time, the scripts read it for their drawings.
// Source: src/content/about/*.md and each repo's docs/summary.md
export const EMAIL = 'garciaantoniojrb@gmail.com';
const gh = (r) => ['Code on GitHub', 'https://github.com/2nieGarcia/' + r];
export const SAY = {
  me: '3rd year Computer Science @ National University - Manila, graduating in 2028',
  ml: 'I like researching a problem until I understand it, then building something for it.',
  soft: 'I like making things anyone can use. Both of these came from something I wanted to fix.',
  ctf: 'Taking programs apart taught me a lot about writing them. I also like cybersecurity and looking for the weak spot.',
  games: 'Games were my childhood. They’re why I love computers and how I got into coding. I’m making my own now, coming soon.',
  end: 'Email me, or ask the chat if you just want a quick answer.',
  open: 'Open to machine learning and data engineering internships and jobs',
  chat: 'Hi! Ask me about my projects, skills or school. I only know what’s on this site and in my CV.',
};
export const BAIT = 'flag{nice_try}'; // the flag everybody can see. The real one is in src/flag.ts
export const TRIES = ['Are you open to work?', 'What have you built?', 'Have you led a team?'];
export const SOON = ['games']; // fields that only say "Coming soon". Take one out of this list and its projects are back
export const FIELDS = [
  ['ml', 'Machine learning'],
  ['soft', 'Software'],
  ['ctf', 'Capture the flag'],
  ['games', 'Games'],
];
// add a project by adding an entry here. shots: [file in public/media, what it shows]; a .mp4 needs a .webp of the same name as its first picture. 16:10
export const P = [
  {
    in: 'ml',
    id: 'ckd',
    shots: [
      ['ckd-1.webp', 'One patient, sent for a kidney test'],
      ['ckd-2.webp', 'A list of patients, with the ones to test first on top'],
    ],
    h: 'Beyond 99%',
    is: 'Kidney disease check',
    line: 'A kidney disease check that doesn’t need lab tests. I built it after finding out why so many models score 99%.',
    links: [['Try the app', 'https://intro-ml-final-k5xt73im3xwcggoc8x3mws.streamlit.app/'], gh('intro-ml-final')],
    more: [
      [
        'What I found',
        'Papers report 99% accuracy, but their data already holds the lab tests doctors use to diagnose the disease. Without those tests, accuracy fell to about 73%.',
      ],
      [
        'What I built',
        'A screening app for health workers with no lab nearby. It learned from 7,363 adults and flagged 86% of cases in patients it had never seen. It tells you who should get tested. It can’t diagnose anyone.',
      ],
      ['My part', 'All of it. Solo project, 2026. Python, scikit-learn, pandas, Streamlit.'],
    ],
  },
  {
    in: 'ml',
    id: 'nura',
    shots: [
      ['nura-1.webp', 'The clinic to go to, on a map'],
      ['nura-2.webp', 'Pick the benefits you already have'],
      ['nura-3.webp', 'An emergency skips the chat and offers 911'],
    ],
    h: 'Nura',
    is: 'Clinic finder',
    line: 'A chatbot that tells Filipinos which clinic to go to, which benefit to claim and what to bring.',
    links: [gh('Nura')],
    more: [
      [
        'What it does',
        'Describe the problem in any of five languages and pick your city. Nura gives you one clinic, a map, the papers to bring and what to say at the desk. 32 emergency phrases skip the AI and send you straight to 911.',
      ],
      [
        'My part',
        'I led a team of four in a 24-hour hackathon, InnOlympics 2026. I designed the system and wrote the part every message goes through.',
      ],
      ['Built with', 'FastAPI, React, Gemini, Supabase pgvector, Vertex AI.'],
    ],
  },
  {
    in: 'ml',
    id: 'jury',
    shots: [['jury.mp4', 'Reading a sample contract. Sped up']],
    h: 'JuryBee',
    is: 'Contract reader',
    line: 'Reads a contract and points out the risky clauses and the missing ones.',
    links: [gh('JuryBee')],
    more: [
      [
        'What it does',
        'Three agents pull the text from a PDF, go through the clauses and compare them with 510 other contracts. In the demo it noticed that a contract never said which law applies.',
      ],
      [
        'My part',
        'I led the team and wrote the agent code. It was my first hackathon and we reached the semi-finals. It only handles short contracts for now.',
      ],
      ['Built with', 'Google ADK, Gemini 2.0 Flash, Vertex AI RAG Engine, PyMuPDF. 2025.'],
    ],
  },
  {
    in: 'ml',
    id: 'leads',
    shots: [
      ['leads-1.webp', 'The part of the workflow that scores a business'],
      ['leads-2.webp', 'The part where a person adds or discards it'],
      ['leads-3.webp', 'The whole pipeline'],
    ],
    h: 'Lead Pipeline',
    is: 'Client finder',
    line: 'A Telegram bot that finds local businesses without a good website and scores them, so you know who to contact first.',
    links: [gh('AI-Powered-Lead-Generation')],
    more: [
      [
        'What it does',
        'It collects businesses from Google Maps, drops the chains, checks Facebook, Instagram and the website, then scores what is left. The good ones wait in Telegram with Add and Discard buttons.',
      ],
      [
        'My part',
        'AI and architecture lead in a team of two. I designed the scoring and the workflow. Charles Cabatian built the backend.',
      ],
      ['Built with', 'n8n, FastAPI, Playwright, Groq, Supabase pgvector. 2026.'],
    ],
  },
  {
    in: 'soft',
    id: 'narai',
    shots: [
      ['narai.mp4', 'The timer pauses when you get distracted'],
      ['narai-2.webp', 'The dashboard'],
      ['narai-3.webp', 'Tasks, sorted in buckets'],
    ],
    h: 'Narai',
    is: 'Habit and task app',
    line: 'A free app for habits, tasks and focus time. It works offline and saves everything as plain files on your computer.',
    links: [['Download', 'https://github.com/2nieGarcia/narai/releases/latest'], gh('narai')],
    more: [
      [
        'Why it exists',
        'The apps I tried put features behind a subscription and kept my data on their servers, so I made my own.',
      ],
      [
        'What it does',
        'Tracks habits, tasks and focus sessions, and pauses the timer when you drift to a distraction. Everything is saved as Markdown in a folder you pick.',
      ],
      ['Where it is', 'Open beta, version 0.6, for Windows and Linux. The core is Rust, and the Windows installer is about 4 MB.'],
    ],
  },
  {
    in: 'soft',
    id: 'bantay',
    shots: [
      ['bantay-1.webp', 'A warning on top. Sample data'],
      ['bantay-2.webp', 'Bills, read from a photo. Sample data'],
      ['bantay-3.webp', 'Every warning so far. Sample data'],
    ],
    h: 'Bantay-Dagitab',
    is: 'Power bill alarm',
    line: 'Warns a family when they’re using more power than expected, before the bill comes.',
    links: [gh('bantay-dagitab')],
    more: [
      [
        'What it does',
        'A clamp on the main wire sends a reading every 15 minutes. Three in a row above the forecast and the family gets a warning. It also reads paper bills and explains them in English or Filipino.',
      ],
      [
        'My part',
        'Project manager, architect and backend lead. I wrote most of the backend, the sensor firmware, the bill reader and the chatbot.',
      ],
      ['Built with', 'NodeMCU, Django, Next.js, PostgreSQL, Tesseract, LightGBM. 2026.'],
    ],
  },
  {
    in: 'ctf',
    id: 'rev',
    h: 'Reverse engineering',
    is: '24 writeups',
    line: '24 picoCTF challenges with a writeup for each, from password checkers to ARM assembly. Some I solved with hints, and those are marked.',
    links: [['Read the writeups', 'https://github.com/2nieGarcia/ctf-writeups/blob/main/INDEX.md']],
    more: [
      ['What is in it', 'Twelve easy and twelve medium challenges. Each writeup shows the challenge, the solve and the lessons.'],
      [
        'One of them',
        'Classic Crackme 0x100 scrambles a 50-letter password. Each letter’s shift depends only on its position, so I could solve it one letter at a time, with 26 tries each.',
      ],
      ['Tools', 'IDA, angr, GDB, Python.'],
    ],
  },
  {
    in: 'ctf',
    id: 'trend',
    h: 'Trend Micro CTF',
    is: '32nd of 200 teams',
    line: 'I played with team JOYBREAD for NU Manila. We finished 32nd out of 200.',
    links: [['Read the writeups', 'https://github.com/2nieGarcia/ctf-writeups']],
    more: [
      ['The event', 'Trend Micro University Capture the Flag.'],
      ['Also played', 'HACK4GOV.'],
    ],
  },
  {
    in: 'games',
    id: 'ghost',
    shots: [['ghost.mp4', 'The first turn, in the browser']],
    h: 'Ghost Payroll',
    is: 'Bluffing card game',
    line: 'A cyberpunk card game for 2 to 6 people on one device. Claim any card you like and hope nobody audits you.',
    links: [],
    more: [
      [
        'How it plays',
        'Five roles, three copies of each, two cards in your hand. You act by claiming a role, true or not. Lose an audit and you burn a card.',
      ],
      [
        'How it is built',
        'The rules know nothing about the screen, so tests can play whole games without one. The shared view never receives a hidden hand.',
      ],
      ['Where it is', 'Playable in a browser and on Windows. Not released yet. Godot and GDScript.'],
    ],
  },
].filter((p) => !SOON.includes(p.in));
export const of = (id) => P.map((p, n) => n).filter((n) => P[n].in === id); // the projects of a field
