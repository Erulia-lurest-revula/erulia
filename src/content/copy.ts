/**
 * All site copy, structured for future translation (da/de/sv/no may follow).
 * Product claims are sourced from the Revula and Lurest project files — see
 * ERULIA_BRIEF.md. Anything unverified carries a TODO.
 */

/**
 * Canonical destinations. Products aren't shipped yet — these resolve to
 * erulia.org/revula and erulia.org/lurest once the apps launch, and 404 until
 * then (an accepted trade-off). Relative paths keep the domain out of the code.
 * The on-page section anchors (#revula / #lurest) are separate from these.
 */
export const links = {
  revula: '/revula',
  lurest: '/lurest',
  contact: 'mailto:christian@erulia.org',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
};

export const nav = {
  brand: 'Erulia',
  links: [
    { label: 'Revula', href: '#revula' },
    { label: 'Lurest', href: '#lurest' },
    { label: 'How it works', href: '#how' },
    { label: 'Pricing', href: '#pricing' },
  ],
  cta: 'Try Revula',
};

export const hero = {
  eyebrow: 'The Erulia system · two apps, one shelf',
  // one italic accent word per headline, per the product convention
  headline: { pre: 'Everything you capture, ', accent: 'exam-ready', post: '.' },
  sub: 'Lurest catches your lectures, videos and PDFs. Revula turns them into one note per topic — and keeps it from fading before the exam.',
  ctaPrimary: 'Start free',
  ctaSecondary: 'Meet Lurest',
  // loss-aversion reassurance, verbatim from the Lurest trial timeline
  reassurance: 'Start free. Cancel anytime — you keep every source.',
  vignette: {
    sources: [
      { kind: 'L', label: 'Lecture — Entropy', anchor: '04:12' },
      { kind: 'Y', label: 'Video — Carnot cycle', anchor: '08:45' },
      { kind: 'P', label: 'Atkins, ch. 14', anchor: 'p. 198' },
    ],
    noteTitle: 'One note',
    noteMeta: 'Synthesized from 3 sources',
    readinessLabel: 'Readiness',
    readinessValue: 78,
  },
};

export const system = {
  eyebrow: 'One system',
  headline: 'Two apps that pass real work between them',
  steps: [
    {
      name: 'Lurest',
      role: 'captures',
      text: 'Every lecture, link and PDF becomes a clean, timestamped source.',
    },
    {
      name: 'Revula',
      role: 'synthesizes',
      text: 'Three or more sources fold into one grounded note per topic.',
    },
    {
      name: 'You',
      role: 'stay ready',
      text: 'Spaced practice keeps a readiness score alive until exam day.',
    },
  ],
};

export const roundTrip = {
  eyebrow: 'The round-trip · try it',
  headline: { pre: 'Notes that show their ', accent: 'receipts', post: '.' },
  sub: 'A Revula note cites the exact second of the lecture — or the exact page of the reading — it came from. Tap a citation and check for yourself.',
  proofLine: 'Every timestamp is real — nothing is made up.',
  hint: 'Tap a citation',
  citedMark: 'Cited in this note',
  tabs: { lecture: 'Lecture', pdf: 'PDF' },
  // canon sample data mirroring Lurest's showcase sources (s-entropy, s-atkins14)
  lecture: {
    sourceTitle: 'Lecture — Entropy & the Second Law',
    sourceMeta: 'Recorded · 48 min',
    note: [
      { text: 'Entropy measures the number of microstates available to a system — disorder is a consequence, not the definition ' },
      { cite: '04:12' },
      { text: '. For any spontaneous process the total entropy of the universe increases; the reverse would require work from outside ' },
      { cite: '22:40' },
      { text: '.' },
    ],
    segments: [
      { at: '03:58', text: 'So before we write any equations — entropy is a count. It counts arrangements.' },
      { at: '04:12', text: 'The number of microstates available to the system. Disorder is a consequence of that count, not the definition itself.', cited: true },
      { at: '05:03', text: 'Boltzmann put a tombstone-worthy equation on it: S equals k log W.' },
      { at: '22:40', text: 'Total entropy of the universe increases in any spontaneous process. To reverse it, you must pay in work from outside the system.', cited: true },
      { at: '23:15', text: 'That asymmetry is the arrow of time, and it is why your coffee never un-cools.' },
    ],
  },
  pdf: {
    sourceTitle: 'Atkins — Physical Chemistry, ch. 14',
    sourceMeta: 'PDF · 32 pages',
    note: [
      { text: 'The Carnot efficiency sets a hard ceiling no real engine can beat, fixed only by the two operating temperatures ' },
      { cite: 'p. 198' },
      { text: '. Real cycles fall short through irreversible steps — friction, finite-rate heat transfer ' },
      { cite: 'p. 206' },
      { text: '.' },
    ],
    segments: [
      { at: 'p. 197', text: 'Consider an engine operating between a hot reservoir at T_h and a cold sink at T_c.' },
      { at: 'p. 198', text: 'The Carnot efficiency, η = 1 − T_c/T_h, is the maximum possible efficiency and depends only on the two temperatures.', cited: true },
      { at: 'p. 199', text: 'No working substance, however exotic, changes this limit.' },
      { at: 'p. 206', text: 'Real cycles are irreversible: friction and finite-rate heat transfer dissipate work that an ideal cycle would recover.', cited: true },
      { at: 'p. 207', text: 'The lost work reappears as additional entropy generated in the surroundings.' },
    ],
  },
};

export const revula = {
  id: 'revula',
  eyebrow: 'Revula · the study engine',
  // verbatim from the Revula onboarding value promise
  headline: { pre: 'Turn your lectures into one note that won’t ', accent: 'fade', post: '.' },
  sub: 'Record, drop in a video or PDF — Revula synthesizes it into one grounded note, then keeps it from slipping before your exam.',
  benefits: [
    {
      title: 'One note per topic',
      text: 'Three or more captured sources synthesize into a single grounded note — not another pile of files.',
    },
    {
      title: 'Readiness, kept alive',
      text: 'A readiness score per subject and topic shows what is slipping — and spaced practice stops the decay.',
    },
    {
      title: 'Practice that grades you',
      text: 'Recall cards, timed match, commit-first checks and teach-it-back — graded, not just flipped.',
    },
    {
      title: 'A tutor grounded in your sources',
      text: 'Answers cite your own lectures and readings inline — real anchors, never made up.',
    },
  ],
  vignette: {
    label: 'Readiness',
    subjects: [
      { name: 'Physics', code: 'PHYS 201', value: 84, tone: 'ok' as const },
      { name: 'Organic Chemistry', code: 'CHEM 233', value: 61, tone: 'warn' as const },
      { name: 'Macroeconomics', code: 'ECON 110', value: 47, tone: 'danger' as const },
    ],
    footnote: 'Physics midterm in 3 days · 13 reviews waiting',
  },
  cta: 'Try Revula',
  ctaNote: 'Desktop app · $12/mo or $99/yr',
};

export const lurest = {
  id: 'lurest',
  eyebrow: 'Lurest · the capture pipe',
  headline: { pre: 'Every timestamp is ', accent: 'real', post: '.' },
  sub: 'Record a lecture, drop a link or a PDF — Lurest turns each one into a clean, citeable source with true anchors. No fake progress bars; every step is a real job stage.',
  doors: [
    { kind: 'L', name: 'Record', text: 'Live mic or audio upload — timestamped to the second.' },
    { kind: 'Y', name: 'YouTube / URL', text: 'A video or web link, captured with its own clock.' },
    { kind: 'P', name: 'PDF', text: 'Readings anchored page by page.' },
    { kind: 'S', name: 'Slides', text: '.pptx or .key decks, slide by slide.' },
    { kind: 'A', name: 'Article', text: 'Web articles, section by section.' },
    { kind: 'N', name: 'Write a note', text: 'A block editor that records, transcribes and cites while you write.' },
  ],
  stepper: {
    label: 'Capturing — Transcribing',
    stages: ['Fetch audio', 'Transcribe', 'Segment', 'Captured'],
    activeIndex: 1,
    caption: 'No fake progress bar — each step is a real job stage.',
  },
  cta: 'Try Lurest',
  ctaNote: 'Free · your sources stay yours',
};

export const how = {
  id: 'how',
  eyebrow: 'How it works',
  headline: 'From lecture hall to exam day',
  // goal-gradient: step one is already true the moment they arrive
  progressLabel: 'Step 1 is already done',
  steps: [
    {
      k: '01',
      title: 'Capture — already underway',
      text: 'Your lectures, readings and videos already exist. Lurest just catches them as citeable sources.',
      done: true,
    },
    {
      k: '02',
      title: 'Synthesize',
      text: 'At three captured sources, a topic is ready — Revula folds them into one grounded note.',
      done: false,
    },
    {
      k: '03',
      title: 'Stay ready',
      text: 'Spaced practice keeps the note alive and your readiness score honest, right up to the exam.',
      done: false,
    },
  ],
};

export const pricing = {
  id: 'pricing',
  eyebrow: 'Pricing',
  headline: { pre: 'Start free. ', accent: 'Capture everything', post: '.' },
  sub: 'One account through Erulia. Capture free in Lurest — upgrade to Revula when you want the full engine.',
  // pricing confirmed 2026-07-05: Lurest free (AI-capped) is the front door;
  // Revula carries the paid tiers. Founding member is waitlist-only.
  plans: [
    {
      name: 'Lurest',
      price: 'Free',
      per: '',
      note: 'Frictionless capture with capped AI scoring. The front door — free for as long as you like.',
      featured: false,
    },
    {
      name: 'Revula · Monthly',
      price: '$12',
      per: '/mo',
      note: 'Full readiness score, verification and group study.',
      featured: false,
    },
    {
      name: 'Revula · Annual',
      price: '$99',
      per: '/yr',
      note: '≈$8.25/mo — everything in Monthly, about 31% off.',
      badge: 'Best value',
      featured: true,
    },
    {
      name: 'Semester pass',
      price: '$32',
      per: '/4 mo',
      note: 'Full Revula for one academic term.',
      featured: false,
    },
  ],
  founding: {
    badge: 'Waitlist only',
    name: 'Founding member',
    price: '$69',
    per: '/yr · locked for life',
    note: 'Join the waitlist and keep founding pricing for as long as you stay subscribed.',
    form: {
      placeholder: 'you@university.edu',
      submit: 'Join waitlist',
      submitting: 'Joining…',
      success: 'You’re on the list — we’ll email you when founding spots open.',
      duplicate: 'You’re already on the list — we’ll be in touch.',
      invalid: 'Enter a valid email address.',
      error: 'Something went wrong. Please try again.',
      consent: 'We’ll only email you about Erulia — no spam, unsubscribe anytime.',
    },
  },
  timeline: [
    { label: 'Today', text: 'Capture everything free in Lurest — every lecture, link and PDF.' },
    { label: 'When ready', text: 'Upgrade to Revula for the full readiness score, verification and group study.' },
    { label: 'If you leave', text: 'Cancel anytime — you keep every source.' },
  ],
  cta: 'Start free with Lurest',
  finePrint: 'Prices in USD.',
};

export const finalCta = {
  headline: { pre: 'Your exam is coming. Your notes can be ', accent: 'ready', post: '.' },
  sub: 'Pick your door: capture free with Lurest, or start from the note side with Revula.',
  ctaPrimary: 'Try Revula',
  ctaSecondary: 'Try Lurest free',
  tease: 'Erulia is growing — more study tools are on the way.',
};

export const footer = {
  brand: 'Erulia',
  tagline: 'The parent of Revula and Lurest.',
  columns: [
    {
      title: 'Products',
      links: [
        // '/#…' so these resolve from the legal pages too, not just the landing page
        { label: 'Revula', href: '/#revula' },
        { label: 'Lurest', href: '/#lurest' },
        { label: 'Pricing', href: '/#pricing' },
      ],
    },
    {
      title: 'Company',
      links: [
        // /about lands once the page ships; Contact is a live mailto today.
        { label: 'About', href: links.about },
        { label: 'Contact', href: links.contact },
      ],
    },
    {
      title: 'Legal',
      links: [
        // /privacy and /terms resolve at launch; 404 until then (accepted).
        { label: 'Privacy', href: links.privacy },
        { label: 'Terms', href: links.terms },
      ],
    },
  ],
  copyright: '© 2026 Erulia. All rights reserved.',
};

/* ─── Legal pages (/privacy · /terms) ────────────────────────────────────
   Operator details confirmed 2026-07-06. The privacy text must stay true to
   what the site actually does: one email field (waitlist → Supabase), no
   cookies, no analytics, Google-hosted fonts. Update it if that changes. */

export const legal = {
  operator: 'Christian Ellebæk Bjørstrup',
  jurisdiction: 'Denmark',
  contactEmail: 'christian@erulia.org',
  updated: 'Last updated 6 July 2026',
  backToSite: 'Back to Erulia',
};

export type LegalPageCopy = {
  path: string;
  docTitle: string;
  eyebrow: string;
  headline: { pre: string; accent: string; post: string };
  intro: string;
  sections: { title: string; body: string[] }[];
};

export const privacyPage: LegalPageCopy = {
  path: '/privacy',
  docTitle: 'Privacy — Erulia',
  eyebrow: 'Erulia · Privacy',
  headline: { pre: 'Only what we ', accent: 'need', post: '.' },
  intro:
    'Erulia collects as little as possible: one email address, and only if you choose to give it. This page explains exactly what happens to it.',
  sections: [
    {
      title: 'Who is responsible',
      body: [
        'This site is operated by Christian Ellebæk Bjørstrup in Denmark, who is the data controller for any personal data it handles. For questions or requests, write to christian@erulia.org.',
      ],
    },
    {
      title: 'What we collect',
      body: [
        'One thing: your email address — and only if you choose to join the founding-member waitlist. The site sets no cookies and runs no analytics or advertising trackers.',
        'Like any website, the infrastructure that serves these pages processes standard technical data (such as your IP address and browser type) in server logs in order to deliver the site securely.',
      ],
    },
    {
      title: 'Why we collect it',
      body: [
        'Your email is used for one purpose: to contact you about Erulia — when founding spots open and when the apps launch. The legal basis is your consent (GDPR art. 6(1)(a)), given when you submit the form, and you can withdraw it at any time.',
        'We never sell your address or share it for anyone else’s marketing.',
      ],
    },
    {
      title: 'Where it is stored',
      body: [
        'Waitlist emails are stored in a database operated by Supabase, which acts as our data processor. Access is limited to the operator.',
      ],
    },
    {
      title: 'Fonts',
      body: [
        'The site’s typefaces are delivered by Google Fonts. When a page loads, your browser fetches the font files from Google’s servers, which necessarily see your IP address as part of that request. No other information is shared with Google by this site.',
      ],
    },
    {
      title: 'How long we keep it',
      body: [
        'Until Erulia launches and the founding offer concludes, or until you ask to be removed — whichever comes first. Deletion requests are honored within 30 days, and every email we send includes a way to unsubscribe.',
      ],
    },
    {
      title: 'Your rights',
      body: [
        'Under the GDPR you can request access to, correction of, or deletion of your data, withdraw your consent at any time, and receive a copy of the data you gave us. Write to christian@erulia.org.',
        'You may also lodge a complaint with the Danish Data Protection Agency (Datatilsynet).',
      ],
    },
    {
      title: 'Changes',
      body: [
        'If this policy changes, the new version will appear on this page with an updated date at the top.',
      ],
    },
  ],
};

export const termsPage: LegalPageCopy = {
  path: '/terms',
  docTitle: 'Terms — Erulia',
  eyebrow: 'Erulia · Terms',
  headline: { pre: 'Short terms for a ', accent: 'pre-launch', post: ' site.' },
  intro:
    'Erulia is pre-launch. These terms cover what the site offers today: information about the products we are building, and a waitlist.',
  sections: [
    {
      title: 'What Erulia is today',
      body: [
        'Erulia and its apps, Revula and Lurest, are in development and not yet available for purchase or download. Everything on this site describes products being built; nothing on it is a finished service.',
      ],
    },
    {
      title: 'The waitlist',
      body: [
        'Joining the founding-member waitlist is free and creates no subscription, purchase, or payment obligation. It is only your consent to be emailed about Erulia, as described in the privacy policy, and you can leave the list at any time.',
      ],
    },
    {
      title: 'Pricing shown',
      body: [
        'Prices on this site reflect our launch intent, including the founding-member rate reserved for waitlist members. No contract is formed and nothing is charged until you actually purchase at launch; until then, offers may be adjusted or withdrawn.',
      ],
    },
    {
      title: 'No warranties',
      body: [
        'The site and all pre-launch material are provided “as is”, without warranties of any kind, to the extent permitted by law.',
      ],
    },
    {
      title: 'Liability',
      body: [
        'To the extent permitted by Danish law, the operator is not liable for damages arising from the use of this informational site. Nothing in these terms limits consumer rights that applicable law grants you and that cannot be waived by agreement.',
      ],
    },
    {
      title: 'Governing law',
      body: ['These terms are governed by the laws of Denmark.'],
    },
    {
      title: 'Contact',
      body: ['Christian Ellebæk Bjørstrup · christian@erulia.org.'],
    },
  ],
};
