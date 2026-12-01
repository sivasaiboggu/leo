# Leo redesign, wave 5

Plan: deepen "The quiet desk lamp" from wave 4, using only the unslop
skill (Damir Sokolovsky, CC BY 4.0, https://github.com/heydamir/unslop).
No other design skill was used. Base: wave-4 remote head `d919aa05`.
Work done in `~/workspace/work/wave5/leo/`. No behaviour change beyond
the redesign. No pull request; this is a direct commit to main.

## Direction

- Product: Leo is a personal assistant that chats and remembers, for one
  person, on their own machine.
- Character: quiet, warm, unhurried.
- World: a lamp-lit desk at night, warm paper, charcoal ink, one
  lamplight amber.
- Moments: the welcome headline with a short amber rule beneath it, like
  lamplight on paper; the composer, the one solid amber send action and
  the place that invites you in.
- Signature: the lamplight rule, a short amber rule that sits under the
  welcome headline and nowhere else.

## Audit summary (unslop signs.md, wave-4 head)

Wave 4 had already cleaned the worst slop, so this was light slop and
the work is polish mode: keep the wave-4 character and palette, fix only
what the audit found. The full audit, one line per sign with where it
lives, is in the wave-5 brief
(`briefs-ui-wave5/leo.md` in the design-skills workspace). In short:

- No gradients, glows, blobs, neon borders, glass or emoji anywhere.
- Accent overused: solid amber full-width "New chat" plus solid amber
  Send plus the amber-soft active row, two solid amber actions competing.
- Disabled primary actions faded the amber with opacity (Send 40 percent,
  Save fact 40 percent, Save settings 50 percent), leaving a pale tan.
- Display headline at weight 600, above the unslop cap of 500; Newsreader
  700 loaded but never used.
- Icons mixed at 13 to 19px with strokes 1.5, 2 and 2.5; welcome prompt
  arrows colored accent instead of the text role color.
- Spacing breaks: sidebar header px-5 against px-4 elsewhere, sidebar
  288px wide against the 240 to 280 token range, chat header 68px against
  56 to 64, py-2.5 (10px) repeated in rows and inputs, uneven memory
  panel grouping, 36px search-to-list gap.
- Copy: ellipses in the "Search chats…" and "Write to Leo…" placeholders.
- Motion: two easing curves (ease-out plus an ease-in exit), press scale
  0.96, welcome and view entrances at 200 to 240ms.
- Template check: "What's on your mind?" is plain but could belong to any
  chat product; the lamplight rule and the quieted chrome push the
  direction harder instead of rewriting the headline.

Kept deliberately: the "20b" model label in the composer (the picker
needs a model name and settings explains it); the thinking dots, which
loop only while Leo is genuinely thinking and are always paired with
"Thinking…" text (waived in wave 4, still valid).

## What changed, per pass

1. Spacing: sidebar header px-5 to px-4 so the column shares one edge;
   chat header 68px to 64px; history rows, rename input, composer
   textarea and buttons, and settings name input from py-2.5 (10px) to
   py-3 (12px); memory panel header pb-2 to pb-4 and form py-5 to py-4 so
   title-to-form and form-to-list gaps match at 32px; sidebar nav mt-5 to
   mt-4 so the search-to-list gap is 32px.
2. Color: "New chat" is now a quiet raised button with ink text and an
   accent-strong plus icon, so Send is the one solid amber action per
   screen. Disabled primary actions no longer fade the amber: they use a
   raised surface with muted text. Welcome prompt arrows now inherit the
   text role color instead of accent.
3. Icons: every lucide icon is now 16px with a 1.5 stroke. Removed the
   strokeWidth 2.5 overrides on the plus icons and the stroke-width 2
   rule for action-primary icons in globals.css.
4. Copy: placeholders lose their ellipses, "Search chats" and
   "Write to Leo". No other copy changed.
5. Type: welcome headline from weight 600 to 500. Newsreader 700 dropped
   from the loaded weights (unused). One family, weights 400 to 600.
6. Layout: sidebar from w-72 (288px) to w-70 (280px), the top of the
   token range. Section order and proportions otherwise unchanged.
7. Details: nested radii verified and unchanged (composer 20px outer with
   12px inner controls, dialog 20px with 12px inputs, user bubble 20px).
   The thinking dots stay pill circles because they are dots. No new
   decoration added.
8. Visuals: the lamplight rule, a 2px high, 32px wide amber rule under
   the welcome headline, built in code. No generated image: this is an
   app screen and its moment is the rule plus the composer. No image
   prompt was written and no empty slot was needed.
9. Motion: one easing curve everywhere, cubic-bezier(0.22, 1, 0.36, 1),
   the unslop token. The ease-in exit curve is gone; exits use the same
   curve at 200ms. Welcome and view entrances run 300ms (were 240ms and
   200ms). Press scale 0.96 to 0.97. Newest-message fade stays 220ms so
   reading is never delayed. Thinking dots unchanged: the one live
   element, small, muted, paired with text.

## Palette

Unchanged from wave 4. Light: paper #FDFCF8, surface #FFFEF9, raised
#F3EDE0, ink #23211D, muted #6F6A5E, faint #756F61, accent lamplight
amber #A85B12, accent-strong #8A4A0E, line #E9E3D6, line-strong #D8D0BC,
on-accent #FDFCF8. Dark: paper #211C16, surface #2A231B, raised #372E22,
ink #F2EBDF, muted #B3A58F, faint #9C8E74, accent #E0A458,
accent-strong #E5B160, line #3A3226, line-strong #4A4030,
on-accent #211C16. No purple-blue gradients, no violet or indigo.

## Type

One family: Newsreader, weights 400, 500, 600, normal and italic, loaded
with `next/font/google`. Scale: display clamp(2.25rem, 5vw, 3.5rem),
heading 1.5rem, body 1rem, detail 0.8125rem. Messages cap at 70
characters per line. Times and counts use tabular numerals.

## Contrast pairs (measured with a Node script, all 4.5 to 1 or better)

Wave-4 pairs still hold (accent on paper 4.91, accent-strong on paper
6.67, muted on paper 5.25, faint on paper 4.87, ink on paper 15.65,
dark accent on dark surface 7.10, dark muted on dark surface 6.42, dark
ink on dark surface 13.08). New pairs from this wave:

- accent-strong on raised, light 5.87, dark 6.84 (the plus icon on the
  quiet "New chat" button)
- muted on raised, light 4.62, dark 5.52 (disabled primary text on the
  raised surface)
- ink on raised, light 13.78, dark 11.24
- accent-strong on accent-soft, light 5.73 ("New chat" hover state)

Note: the first disabled-state draft used faint text on raised, which
measured 4.28 light and 4.15 dark. It was changed to muted text before
the final screenshots, and the pairs above are the shipped ones.

## Motion timings

One curve: cubic-bezier(0.22, 1, 0.36, 1). Press 120ms, scale 0.97.
Hover and color changes 140ms. Newest message fade 220ms. Welcome and
view entrances 300ms, exits 200ms. Dialogs and drawers 300ms in, 200ms
out. Thinking dots stagger 0.2s over 1.2s, live only. One entrance on
load (the welcome fade). No looping motion except the thinking dots, no
transition-all, no hover scale, no bouncy springs, never width, height,
top, left, margins or large blurs. `prefers-reduced-motion` respected
through MotionConfig and CSS.

## Tests

Before (fresh clone at d919aa05, after a clean `npm ci`): 60 pass,
0 fail. Lint green, build green. Typecheck fails on a fresh clone before
any build because Next generates the `LayoutProps` type during build;
after `next build` (or `next typegen`) it passes. That is a pre-existing
ordering quirk at the wave-4 head, not a code defect, and no code was
changed for it.

After: 60 pass, 0 fail. Typecheck green, lint green, build green. No
behaviour change beyond the redesign.

## Screenshots

20 PNGs, local only under `docs/redesign/wave5/screenshots/`, never
pushed. Before shots use the wave-4 build, after shots use the redesigned
build, same seed data (2 conversations, 6 messages, 2 memories; seed
script at `docs/redesign/wave5/seed.mjs`, shoot script at
`docs/redesign/wave5/shoot.mjs`). Production server on port 3101, page
title verified as "Leo, your personal assistant" before every round.

- before/after welcome 1440, 390, 768
- before/after chat 1440, 390
- before/after memory chat 1440, settings 1440, memory panel 1440
- before/after drawer 390
- before/after chat dark 1440

Every shot measures `overflowX: false` at its width. Message bubbles do
not crowd the edge at 390. Every after shot was viewed, not only checked
for overflow.

## Unslop checklist

Direction written and followed. Spacing on the 4px scale (remaining 6px
and 10px values are 2px nudges inside small controls, which the tokens
allow). Icons, labels and numbers each sit in one aligned column. One
tinted neutral ramp, three text roles, one accent with enough contrast.
No hue gradients, gradient text, glows, colored shadows or color blobs.
No emoji. One icon set at one size and stroke. Type chosen for the
character, weights 400 to 600, no uppercase tracked labels, no italic
emphasis, no negative tracking on small text. No exclamation marks, no
trailing periods on short strings, no greeting headline, no unverified
claims. Numbers in one format with tabular figures. Nested radii add up.
Buttons share the control radius. The welcome view has a real moment
(the lamplight rule) and the composer carries the single amber action.
No looping or bouncy motion, one easing curve, no animated layout
properties. Template check: the headline is still plain, but the rule,
the lamp tile and the plain-word copy now mark the screen as Leo's.

## Suggestions, not changes

A small coded desk lamp object for the welcome screen, drawn in SVG in
the same warm ramp, could replace the rule as the moment in a later
wave, but the rule already carries the character and the screen stays
quiet without it. The headline could also name the desk more directly,
but wave 4 chose "What's on your mind?" and this wave kept it.

## What was not verified

- A live reply was never sent: screenshots use seeded conversations and
  no GROQ key is configured in this workdir, so the thinking dots and
  streaming states were verified in code only, not on screen.
- The rename flow, file attach, voice dictation and export were not
  exercised live; their styles changed only through the shared icon,
  spacing and disabled-state passes.
- The Unslop detector CLI and the other wave-4 detectors were not rerun
  in this wave; only the unslop skill text was used, per the wave-5
  brief. The wave-4 detector results (Unslop 1 minor status-dot finding
  waived, Impeccable clean, Hallmark clean) are recorded in
  `docs/redesign/wave4/README.md`.

## Files changed

- `src/app/globals.css`: one easing curve, press scale 0.97, chat
  header 64px, welcome prompt arrows inherit text color, action-primary
  stroke rule removed.
- `src/app/layout.tsx`: Newsreader 700 dropped.
- `src/app/page.tsx`: sidebar 280px, all header icons 16px, welcome
  headline weight 500, lamplight rule under the headline.
- `src/components/Sidebar.tsx`: quiet "New chat", sidebar padding
  aligned, history rows on the 4px grid, search placeholder without
  ellipsis, all icons 16px.
- `src/components/Composer.tsx`: placeholder without ellipsis, textarea
  and buttons on the 4px grid, disabled Send as raised surface with
  muted text, all icons 16px.
- `src/components/MessageItem.tsx`: copy icons 16px.
- `src/components/MemoryPanel.tsx`: header and form spacing balanced,
  disabled Save fact as raised surface with muted text, all icons 16px.
- `src/components/SettingsModal.tsx`: name input on the 4px grid,
  disabled Save settings as raised surface with muted text, close icon
  16px.
- `src/lib/motion-variants.ts`: one easing curve, entrances 300ms,
  exits 200ms on the same curve.
- `docs/redesign/wave5/README.md`: this record.
- `docs/redesign/wave5/seed.mjs`, `docs/redesign/wave5/shoot.mjs`:
  seed and screenshot scripts.
- `docs/redesign/wave5/screenshots/`: 20 PNGs, local only, not pushed.

Unslop credit: unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)),
CC BY 4.0, https://github.com/heydamir/unslop.
