# ERULIA — Marketing Site Brief

Extracted from the Revula and Lurest project files on 2026-07-05. Every product claim
below is sourced from those files; anything unverifiable is marked `TODO:`.

Sources read:
- `Revula/revula/project/` — `CLAUDE.md`, `HANDOFF.md`, `Revula Handoff Package/SPEC.md`,
  `Revula Handoff Package/onboarding.jsx`, `Revula Dashboard.html` (design tokens),
  `screenshots/` (~230 real product screenshots)
- `Lurest/` — `SPEC.md`, `JOURNAL.md`, `prototype/Lurest.html` (design tokens),
  `prototype/onboarding.jsx` (pricing, cross-sell copy)

---

## 1. The ecosystem in one line

**Erulia** is the parent org / commerce brand. **Lurest** is the front of the study
funnel (capture); **Revula** is the study engine (synthesis + readiness). Erulia owns
pay, download, account, and the cross-product "family" entitlement.

The flow (this IS the marketing story — it's in both specs):

```
Lurest (capture)  ──source objects──▶  Revula (synthesize + keep ready)  ──commerce──▶  Erulia
```

The technical asset that makes the pair special — the **citation round-trip**: Lurest
emits timestamped, citeable source objects; a Revula note can cite *"lecture at 04:12"*
and that anchor is REAL — click it, jump to that second of the recording. Both specs
call this "the asset."

---

## 2. Revula — the study-readiness app

**One paragraph (from SPEC.md §1):** Revula turns a student's captured course material
(lecture recordings, YouTube videos, PDFs) into a single synthesized note per topic,
then keeps that knowledge from decaying with spaced practice. It tracks a **readiness**
score per subject and per topic, surfaces what is slipping before each exam, and offers
lightweight practice (recall cards, match, an AI tutor grounded in the student's own
sources). A study-group layer lets a cohort pool sources and see a shared comprehension map.

**Who it's for:** university students studying for exams (canonical persona: Mia,
`mia@uni.edu`, days before her Physics midterm).

**Top benefits (product's own language):**
1. **One note per topic** — ≥3 sources synthesize into a single grounded note
   ("Turn your lectures into one note that won't *fade*.")
2. **Readiness, kept alive** — a per-subject/per-topic readiness score; spaced practice
   stops knowledge decaying before the exam ("Study-readiness, kept alive")
3. **Grounded, citeable answers** — the tutor and notes cite the student's own sources
   inline (`{c, at}` anchors — real timestamps/pages, never made up)
4. **Practice that grades you** — recall cards, match, commit-first Check, Teach-it-back
5. **Study groups** — pool sources with a cohort, see a shared comprehension map

**Existing copy to reuse (verbatim from onboarding.jsx):**
- H1: "Turn your lectures into one note that won't **fade**."
- Eyebrow: "Study-readiness, kept alive"
- Sub: "Record, drop in a video or PDF — Revula synthesizes it into one grounded note,
  then keeps it from slipping before your exam."
- From Lurest's Revula peek: "Your notes, in *one place* — ready to use." /
  "One home · Neatly sorted · Exam-ready"

**Product truth notes:** working hi-fi prototype (desktop-first, React). Real client-side
scoring model; AI tutor is the production target. Don't claim shipping mobile apps.

---

## 3. Lurest — the capture pipe

**One paragraph (from SPEC.md):** Lurest is the front of the study funnel. It captures
course material and turns each input into a clean, timestamped, **citeable source
object**. Five capture doors: **Record** (live mic / audio), **YouTube/URL**, **PDF**,
**Slides** (.pptx/.key), **Article** — plus a manual **"Write a note"** block editor with
capture-while-you-write (inline recorder, transcript with per-line Cite actions).

**Who it's for:** the same students, at the moment of intake — in the lecture, with the
reading, watching the video.

**Top benefits (product's own language):**
1. **Five doors, one shelf** — record, link, drop; everything lands as a clean source
2. **Real timestamps, citeable forever** — every segment carries a true anchor
   ("Every timestamp is real — nothing is made up.")
3. **Honest processing** — a real stage stepper, "no fake progress bar"
4. **Capture while you write** — notes with inline recordings, transcripts, cite chips
5. **Feeds Revula** — at ≥3 captured sources a topic becomes synthesis-ready
   ("Your captures, synced to Revula")

**Existing copy to reuse (verbatim):**
- H1 (ask step): "Start free. **Capture everything**."
- Proof step: "That's a real source — Revula can **cite it back**." / "Your source is
  **citeable** now."
- Loss-aversion line (trial timeline): "Cancel anytime — **you keep every source**."
- Cross-sell: "Better together — your captures, synced to Revula"

---

## 4. Pricing (authored in the Lurest prototype — illustrative)

From `prototype/onboarding.jsx` (labeled a wireframe lever, so mark as TODO on site):

| Plan | Single product | Family (Lurest + Revula via Erulia) |
|---|---|---|
| Annual | $59/yr (≈$4.92/mo) | **$95/yr (≈$7.92/mo) — "Best value"** |
| Monthly | $8.99/mo | $14/mo |

- Free trial (length was a tweak, default ~7 days) — "Start free trial" / "Claim 50% off"
- The **family pack** (Revula + Lurest bundled through Erulia, one cross-product
  entitlement) is a decision of record in Revula's HANDOFF.md.
- `TODO: confirm final pricing before launch — these are prototype values.`

---

## 5. Brand tokens found (both prototypes share a system)

**Type (shared, identical in both):**
- Serif display: **Newsreader** (italic serif for emphasis words)
- Sans UI/body: **Geist**
- Mono captions/labels: **Geist Mono** (uppercase, letter-spaced eyebrows)
- Headline treatment: font-weight 400 serif, letter-spacing −1.5% to −2%,
  line-height 1.1–1.18, `text-wrap: balance`, one italic accent word per headline.

**Color (oklch everywhere, tinted neutrals, no pure white/black):**

| Token | Revula (warm editorial) | Lurest (natural minimal sibling) |
|---|---|---|
| Accent | Gold, hue 80 — `oklch(0.78 0.135 80)` | Sage/spring "signal", hue 158 — `oklch(0.80 0.09 158)` |
| Dark bg | `oklch(0.16 0.008 50)` warm charcoal | `oklch(0.175 0.006 80)` warm stone |
| Light bg | — (dark only) | `oklch(0.976 0.004 92)` warm paper |
| Fg | `oklch(0.94 0.012 80)` | `oklch(0.95 0.006 86)` / light: `oklch(0.27 0.010 72)` |
| Semantic | strong=green, decay=amber, weak=red | captured=green, processing=amber, failed=red |

**Shared aesthetic rules (from Lurest SPEC §9 + JOURNAL):**
- No emoji, no hand-drawn illustration. Mono-caption placeholders only.
- Motion minimal, transform-based (never opacity-strand content), quick spring easings
  like `cubic-bezier(.2,.8,.2,1)`.
- Colors carry meaning, never decoration.
- Radii observed: ~11–17px cards, 999 pills, 12px buttons.
- Soft shadows: large blur, low opacity, brand-tinted (e.g. `0 10px 28px -16px var(--gold)`).

**Logo assets:** none found as files. Wordmarks are typeset (serif). Lurest mark =
waveform icon on signal gradient; Revula mark = sparkles icon on gold gradient (used in
Lurest's "better together" chip). `TODO: real Erulia logo/wordmark asset.`

**Screenshots:** ~230 real PNGs in `Revula/revula/project/screenshots/` (dashboard hero,
synthesis stage, groups, teach-back…). Usable for product visuals.
`TODO: pick + crop final marketing shots; no Lurest screenshots exist — capture some.`

---

## 6. Erulia site tokens (derived — extends, doesn't override)

Erulia = the parent, so it takes **Revula's warm editorial palette as dominant** (Erulia
and Revula share the warm/gold mood; the Revula peek styles "warm" AS the parent-brand
surface) and uses **Lurest's signal green as the second product voice**. Light "warm
paper" theme as the default page (marketing = editorial print feel), warm charcoal dark
sections for contrast moments.

- **60%** warm paper/bone neutrals (`oklch(0.976 0.004 92)` family)
- **30%** warm charcoal sections + stone text (`oklch(0.16–0.27 … 50–80)`)
- **10%** gold accent (CTAs, hue 80); sage signal (hue 158) reserved for Lurest contexts
- Type: Newsreader (display) / Geist (UI) / Geist Mono (eyebrows) — 6 sizes total
- Spacing: 4/8 scale; 32px between blocks; radius 10–12px small components, 16px cards
- Shadows: brand-tinted, large blur, low opacity only

---

## 7. Conversion architecture (mapped to found truth)

1. Hero — the ecosystem promise (capture → one note → exam-ready), gold CTA to Revula
2. The round-trip demo — **the** differentiator; an interactive citation chip moment
   (reciprocity: give the "aha" free, on the page)
3. Revula section (warm/gold rhythm) — one note per topic, readiness, practice
4. Lurest section (stone/signal rhythm) — five doors, real timestamps, honest stages
5. How it works — Lurest → Revula → exam day (3 steps, goal-gradient: step 1 counted done)
6. Family pack pricing — anchored (monthly first as reference, annual family featured),
   loss-aversion ("you keep every source")
7. Final CTA + footer (Erulia as org; "more products coming")

**TODO list (site-blocking honesty):**
- `TODO:` final pricing confirmation (prototype values used)
- `TODO:` real download/App links (products are prototypes — CTAs point to waitlist/try)
- `TODO:` testimonials/social proof — none exist; section stubbed or omitted
- `TODO:` Erulia logo asset; Lurest marketing screenshots
