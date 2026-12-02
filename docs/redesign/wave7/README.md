# Leo redesign, wave 7 (Signature Studio)

Plan: redesign Leo with Signature Studio (https://github.com/heydamir/unslop
is the cleanup skill only, used last; the design authority is Signature
Studio itself). The Look Sheet is `look-sheet.md` at the project root.
Base: local commit `4826a7b` (wave-6 work, tree-verified equal to remote
head `7acb4220`). Work done in `~/workspace/work/wave7/leo/`. No behaviour
change beyond the redesign. No pull request; this is a direct commit to
main.

## Direction

- Product: Leo is a personal assistant that chats and remembers, for one
  person, on their own machine.
- Character: quiet, warm, unhurried.
- World: a quiet desk at dusk with one lamp on, warm paper, charcoal ink,
  one lamplight amber.
- Moments: the welcome headline that names the lamp, with its short amber
  rule beneath it; the composer, the one solid amber send action and the
  place that invites you in.
- Signature: the lamplight rule, a short amber rule that sits under the
  welcome headline and nowhere else, with its one-shot drift of warm
  light. This project has no landing hero surface, so the moment lives
  on the welcome view.

## Audit summary (Signature Studio steps 1 to 4, wave-6 after shots + code)

Wave 6 had already built the look from the same Signature Idea, so this
wave is a redesign pass, not a rebuild: keep every feature, all content
and the section order, change only the feeling, the hero, the look, the
movement and the words.

- The welcome headline, "What's on your mind?", was plain but could
  belong to any chat product. The template check failed on the words
  alone: only the rule, the lamp tile and the plain-word copy marked
  the screen as Leo's.
- The welcome view arrived as one flat fade. Signature Studio wants the
  hero to arrive in a short staged entrance: headline, then support
  line, then the place that invites you in.
- The lamplight drift ran over 1200ms. The idea says "a single slow
  line of lamplight", and 1200ms reads as quick, not slow.
- Type: the sidebar assistant name sat at weight 600, above the cap of
  500 for anything but rare emphasis. The "L" lamp tiles keep 600, the
  active history row and the checked preference option keep 600, the
  name does not belong to that list.
- The motion-variants comment still said "Personality is Corporate,
  calm", a leftover that did not match the Look Sheet.
- Everything else held: no gradients, glows, blobs, neon borders, glass
  or emoji anywhere; one accent, one ramp, three text roles; all icons
  16px at 1.5 stroke; no hype words, no exclamation marks, no greeting
  headline; spacing on the 4px grid; one easing curve.
- Ledger check (Step 4): the leo row already exists with these anchors.
  It shares Newsreader headlines and Calm and precise movement with
  atlas-agent only, and stays distinct on accent (amber vs khaki),
  corners (8/12/20 vs 12/8) and hero (lamplight rule vs moonlit pond).
  No row was added and no anchor changed.

## What changed, per pass

1. Words: the welcome headline is now "The lamp is on. What is on your
   mind?" It names the desk and keeps the question. Nothing else in the
   copy changed: the subhead, the three prompts, the composer
   placeholder and the footer note were already plain.
2. Movement: the welcome view now arrives in a short staged entrance
   (headline, then rule, then subhead, then the three prompts one by
   one), all on the one curve. The lamplight drift runs over 2000ms
   after a 350ms pause, so it reads as one slow line. Note the drift
   is CSS on server-rendered markup, so it starts at first paint,
   roughly while the headline is fading in, rather than waiting for
   the staged entrance; the 350ms pause keeps it from starting the
   instant the rule appears. The curve is unchanged:
   cubic-bezier(0.22, 1, 0.36, 1).
3. Type: the sidebar assistant name goes from weight 600 to 500. The
   motion-variants comment now says "Calm and precise".
4. Nothing else changed. Palette, corners, spacing, layout, section
   order, features and all other copy are exactly as wave 6 shipped
   them. The PinUI arch was judged not to fit again: Leo has no light
   hero surface, the welcome screen is a quiet desk, not a landing
   hero, and an arch would add a second world. No footer treatment:
   there is no landing or footer surface, only the sidebar footer note,
   which stays quiet.

## Palette

Unchanged from wave 6. Light: paper #FDFCF8, surface #FFFEF9, raised
#F3EDE0, ink #23211D, muted #6F6A5E, faint #756F61, accent lamplight
amber #A85B12, accent-strong #8A4A0E, line #E9E3D6, line-strong
#D8D0BC, on-accent #FDFCF8, lamplight #E0A458 (decorative only). Dark:
paper #211C16, surface #2A231B, raised #372E22, ink #F2EBDF, muted
#B3A58F, faint #9C8E74, accent #E0A458, accent-strong #E5B160, line
#3A3226, line-strong #4A4030, on-accent #211C16, lamplight #E5B160
(decorative only). No purple-blue gradients, no violet or indigo.

## Type

One family: Newsreader, weights 400, 500, 600, normal and italic,
loaded with `next/font/google`. Scale: display clamp(2.25rem, 5vw,
3.5rem), heading 1.5rem, body 1rem, detail 0.8125rem. Messages cap at
70 characters per line. Times and counts use tabular numerals. Weight
600 is reserved for the active history row, the checked preference
option, markdown headings inside replies, table headers, and the "L"
lamp tiles.

## Contrast pairs (measured with contrast.mjs in this folder, all 4.5 to 1 or better)

- ink on paper, light 15.65, dark 14.27
- muted on paper, light 5.25; muted on surface, dark 6.42
- faint on paper, light 4.87; faint on surface, dark 4.82
- accent on paper, light 4.91; accent on surface, dark 7.10
- on-accent on accent, light 4.91, dark 7.74 (Send, Save fact, Save settings)
- ink on raised, light 13.78, dark 11.24 (history rows on hover)
- accent-strong on raised, light 5.87, dark 6.84 (plus icon on the quiet "New chat" button)
- muted on raised, light 4.62, dark 5.52 (disabled primary text on the raised surface)

The lamplight drift color carries no text and is decorative only, so
it has no contrast pair.

## Motion timings

One curve: cubic-bezier(0.22, 1, 0.36, 1). Press 120ms, scale 0.97.
Hover and color changes 140ms. Newest message fade 220ms. Welcome
and view entrances 300ms per step, exits 200ms. Dialogs and drawers
300ms in, 200ms out. The staged welcome entrance runs headline, rule,
subhead, then prompts at 0.08s and 0.07s staggers, settling in about
0.73s. Lamplight drift 2000ms after a 350ms pause, once, on mount.
Thinking dots stagger 0.2s over 1.2s, live only, on the one curve. One
entrance on load (the staged welcome). No looping motion except the
thinking dots, no transition-all, no hover scale, no bouncy springs,
never width, height, top, left, margins or large blurs.
`prefers-reduced-motion` respected through MotionConfig and CSS, and
it turns the lamplight drift off.

## Tests

Before (at 4826a7b, after a build): 60 pass, 0 fail. Lint green,
build green. Typecheck green after the build (the generated
LayoutProps type needs a build first, pre-existing quirk).

After: 60 pass, 0 fail. Typecheck green, lint green, build green. No
behaviour change beyond the redesign.

## Screenshots

10 PNGs, local only under `docs/redesign/wave7/screenshots/`, never
pushed. Same seed data as wave 5 and 6 (2 conversations, 6 messages, 2
memories; seed script at `docs/redesign/wave7/seed.mjs`, shoot script
at `docs/redesign/wave7/shoot.mjs`). Production server on port 3101,
page title verified as "Leo, your personal assistant" before every
round. The seed database lives at `~/workspace/work/wave7/leo-seed.db`,
outside the repo: `/tmp` is cleaned aggressively on this machine and
one shoot round caught an empty database after the seeded `/tmp` file
was wiped and recreated empty, so the round was re-seeded persistently
and re-shot.

- after welcome 1440, 390, 768
- after chat 1440, 390
- after memory chat 1440, settings 1440, memory panel 1440
- after drawer 390
- after chat dark 1440

Every shot measures `overflowX: false` at its width. Message bubbles
do not crowd the edge at 390. Every after shot was viewed, not only
checked for overflow. The shoot script now waits for the history to
load before shooting, so the first shot of a run is not caught on
"Loading chats…".

The drift itself was verified live with `drift-probe.mjs` in this
folder: it samples the drift span's transform and opacity, and showed
the span travelling from -14px to 34px with its opacity fading to 0
and settling there, over 2s after a 0.35s delay, with
prefers-reduced-motion off. A mid-flight still could not be caught
reliably on this machine: first paint lands at an unpredictable moment
and the span had already settled by the time a clip could be taken, so
the probe readings stand as the evidence instead.

## Step 9 self-tests (Signature Studio)

Cover 9, Swap 9, Squint 9, Five-second 9, Memory 9, Neighbor 8,
Honesty 10. Scores out of 10 for Idea 9, Hero 9, Look 9, Movement 9,
Words 9, Ease of use 9, Phone feel 9. Nothing below 8. The Neighbor
test scores 8 because atlas-agent shares the Newsreader headlines and
the Calm and precise movement; the ledger records that the two stay
distinct on accent, corners and hero, and the headline naming the lamp
widens that gap.

Floor checklist: text readable everywhere (contrast pairs above);
every button and link reachable by keyboard with a visible 2px accent
focus mark; tap targets 44px on coarse pointers; no pictures, so no
missing descriptions, and the rule is aria-hidden; no sideways scroll
in any shot; reduced-motion fallback exists; one font family, no
images, fast first screen; every color and font comes from the Look
Sheet.

## Unslop checklist (final cleanup pass, after Step 9)

Direction written and followed. Spacing on the 4px scale. Icons,
labels and numbers each sit in one aligned column. One tinted neutral
ramp, three text roles, one accent with enough contrast. No hue
gradients, gradient text, glows, colored shadows or color blobs. No
emoji. One icon set at one size and stroke. Type chosen for the
character, weights 400 to 500 with 600 only for rare emphasis, no
uppercase tracked labels, no italic emphasis, no negative tracking on
small text. No exclamation marks, no trailing periods on short
strings, no greeting headline, no unverified claims. The headline's
internal period separates its two sentences; it ends with a question
mark, not a period. Numbers in one format with tabular figures.
Nested radii add up. Buttons share the control radius. The welcome
view has a real moment (the lamplight rule with its one-shot drift)
and the composer carries the single amber action. No looping or bouncy
motion, one easing curve, no animated layout properties. Template
check: the headline names the lamp, so the screen could not belong to
another product by changing the words. No changes came out of the
unslop pass: the audit found nothing left to fix.

Kept deliberately: the "20b" model label in the composer (the picker
needs a model name and settings explains it); the thinking dots, which
loop only while Leo is genuinely thinking and are always paired with
"Thinking…" text (waived in wave 4, still valid); the GROQ_API_KEY
name in the missing-key error, which is the fact needed to fix it.

## What was not verified

- A live reply was never sent: screenshots use seeded conversations
  and no GROQ key is configured in this workdir, so the thinking dots
  and streaming states were verified in code only, not on screen.
- The rename flow, file attach, voice dictation and export were not
  exercised live; their code paths were re-read in wave 6 (rename
  PATCH in Sidebar.tsx, file reading in Composer.tsx, the
  SpeechRecognition start in Composer.tsx, the export link in
  page.tsx) and this wave changed none of them.
- A mid-flight still of the lamplight drift could not be caught on
  this machine (see Screenshots); the probe readings verify the drift
  instead.

## Files changed

- `look-sheet.md`: the Look Sheet, new in this wave, ships with the push.
- `src/app/page.tsx`: welcome headline, staged welcome entrance with
  the new motion variants.
- `src/lib/motion-variants.ts`: welcome entrance as a stagger
  container, item and prompt variants, personality comment corrected.
- `src/app/globals.css`: lamplight drift 1200ms to 2000ms with a 350ms
  pause and fill both.
- `src/components/Sidebar.tsx`: assistant name weight 600 to 500.
- `docs/redesign/wave7/README.md`: this record.
- `docs/redesign/wave7/seed.mjs`, `docs/redesign/wave7/shoot.mjs`,
  `docs/redesign/wave7/contrast.mjs`, `docs/redesign/wave7/drift-probe.mjs`:
  seed, screenshot, contrast and drift-verification scripts, copied
  from wave 6 where they existed.
- `docs/redesign/wave7/screenshots/`: 10 PNGs plus `after-report.json`,
  local only, not pushed.

## Handover

Leo feels like a quiet desk at dusk with one lamp on, so everything
looks and moves like warm paper and a single slow line of lamplight.
It differs from his other projects by being the only one whose whole
character is one lamp line: Newsreader throughout, small 8/12/20px
corners, and no scene, just the rule. The memorable moment is the
lamplight rule under the welcome headline: a lighter span of amber
drifts along it once when the welcome screen opens and settles into
stillness. One thing to check: the headline now says "The lamp is on.
What is on your mind?" If that wording feels too direct, the old line
is one edit away.

Unslop credit: unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)),
CC BY 4.0, https://github.com/heydamir/unslop.
