# Leo polish, wave 6

Plan: polish "The quiet desk lamp" from wave 5, using only the unslop
skill (Damir Sokolovsky, CC BY 4.0, https://github.com/heydamir/unslop).
No other design skill was used. Base: wave-5 remote head `1e588c2c`.
Work done in `~/workspace/work/wave6/leo/`. No behaviour change beyond
the polish. No pull request; this is a direct commit to main.

## Direction

- Product: Leo is a personal assistant that chats and remembers, for one
  person, on their own machine.
- Character: quiet, warm, unhurried.
- World: a lamp-lit desk at night, warm paper, charcoal ink, one
  lamplight amber.
- Moments: the welcome headline with its short amber rule, now with a
  slow warm light drifting along it once and settling; the composer, the
  one solid amber send action and the place that invites you in.
- Signature: the lamplight rule, a short amber rule that sits under the
  welcome headline and nowhere else, with its one-shot drift of warm
  light.

## Audit summary (unslop signs.md, wave-5 head)

Wave 5 had already cleaned the worst slop, so this was light slop and
the work is polish mode: keep the wave-5 character and palette, fix only
what the audit found. The full audit, one line per sign with where it
lives, is in the wave-6 brief
(`briefs-ui-wave6/leo.md` in the design-skills workspace). In short:

- No gradients, glows, blobs, neon borders, glass or emoji anywhere.
- History rows changed color only on hover, with no surface step.
- The welcome rule was a flat amber bar, a rule rather than lamplight.
- Chat header, reply name, Memory and Settings titles, and Settings
  labels sat at weight 600, above the unslop cap of 500 for anything
  but rare emphasis.
- Spacing breaks: reply gap 14px desktop and 10px mobile, sidebar
  footer gap and padding 10px, preference option side padding 14px,
  all off the 4px grid. The rule floated 20px from both the headline
  and the subhead instead of belonging to the headline.
- Motion: the thinking dots used a second easing curve, easeInOut,
  beside the one curve cubic-bezier(0.22, 1, 0.36, 1).
- Template check: the headline is still plain, but the rule, the lamp
  tile and the plain-word copy mark the screen as Leo's.

Kept deliberately: the "20b" model label in the composer (the picker
needs a model name and settings explains it); the thinking dots, which
loop only while Leo is genuinely thinking and are always paired with
"Thinking…" text (waived in wave 4, still valid).

## What changed, per pass

1. Spacing: reply gap from 14px to 12px desktop and 10px to 8px
   mobile; sidebar footer rows from gap 10px to 8px and padding 10px
   to 12px; preference option side padding from 14px to 12px; welcome
   rule and subhead from 20px to 16px above, so the rule sits with the
   headline it belongs to.
2. Color: history rows now lift onto the raised surface on hover
   instead of only changing text color, in the title list and in the
   message results. New token `--leo-color-lamplight`, a lighter amber
   (#E0A458 light, #E5B160 dark), used only for the drift highlight on
   the rule. It carries no text, so it is decorative only.
3. Icons: verified, no change. Every lucide icon is 16px with a 1.5
   stroke, confirmed by grep.
4. Copy: verified, no change. No hype words, no exclamation marks, no
   greeting headline, no trailing periods on labels. The bare "20b"
   model label stays, as in wave 5.
5. Type: chat header title, reply name, Memory title, Settings title,
   Settings labels and legends from weight 600 to 500. The 600 weight
   now belongs only to the rare emphases: the active history row, the
   checked preference option, markdown headings inside replies, and
   the "L" lamp tiles.
6. Layout: section order and proportions unchanged. The welcome
   grouping tightened in the spacing pass is the only layout touch.
7. Details: the mic button now carries `aria-pressed` while dictation
   is running, so its listening state is announced as well as shown.
   Nested radii verified and unchanged (composer 20px outer with 12px
   inner controls, dialog 20px with 12px inputs, user bubble 20px).
8. Visuals: the lamplight rule deepened with the shader idea, drawn in
   code. A 12px span of lighter amber drifts once along the 32px rule
   when the welcome screen mounts, then fades out and leaves the solid
   rule, so the lamp feels lit without any looping motion. No generated
   image: this is an app screen and its moment is the rule plus the
   composer. No image prompt was written and no empty slot was needed.
   The PinUI arch was judged not to fit: Leo has no light hero
   surface, the welcome screen is a quiet desk, not a landing hero,
   and an arch would add a second world. No footer treatment was
   applied either: there is no landing or footer surface, only the
   sidebar footer note, which stays quiet.
9. Motion: the thinking dots now use the one curve,
   cubic-bezier(0.22, 1, 0.36, 1), instead of easeInOut, so the whole
   product runs on exactly one easing curve. The lamplight drift runs
   once over 1200ms on that same curve and never repeats. Checked
   against the easing references: (0.22, 1, 0.36, 1) is easeOutQuint,
   the standard fast-start soft-landing ease-out, and no better curve
   showed up for this screen, so the curve is unchanged.

## Palette

Unchanged from wave 5, plus one decorative token. Light: paper
#FDFCF8, surface #FFFEF9, raised #F3EDE0, ink #23211D, muted #6F6A5E,
faint #756F61, accent lamplight amber #A85B12, accent-strong #8A4A0E,
line #E9E3D6, line-strong #D8D0BC, on-accent #FDFCF8, lamplight
#E0A458 (decorative only). Dark: paper #211C16, surface #2A231B,
raised #372E22, ink #F2EBDF, muted #B3A58F, faint #9C8E74, accent
#E0A458, accent-strong #E5B160, line #3A3226, line-strong #4A4030,
on-accent #211C16, lamplight #E5B160 (decorative only). No
purple-blue gradients, no violet or indigo.

## Type

One family: Newsreader, weights 400, 500, 600, normal and italic,
loaded with `next/font/google`. Scale: display clamp(2.25rem, 5vw,
3.5rem), heading 1.5rem, body 1rem, detail 0.8125rem. Messages cap at
70 characters per line. Times and counts use tabular numerals. Weight
600 is now reserved for the active history row, the checked preference
option, markdown headings inside replies, and the "L" lamp tiles.

## Contrast pairs (measured with a Node script, all 4.5 to 1 or better)

Wave-5 pairs still hold. Re-measured in this wave:

- ink on raised, light 13.78, dark 11.24 (history rows on hover)
- accent-strong on raised, light 5.87, dark 6.84 (plus icon on the
  quiet "New chat" button)
- muted on raised, light 4.62, dark 5.52 (disabled primary text on the
  raised surface)
- accent on paper, light 4.91; accent on surface, dark 7.10
- muted on paper, light 5.25; muted on surface, dark 6.42
- faint on paper, light 4.87; faint on surface, dark 4.82
- on-accent on accent, light 4.91, dark 7.74 (Send, Save fact, Save
  settings)
- accent-strong on accent-soft, light 5.95, dark 6.09 (active history
  row, "New chat" hover state)

The lamplight drift color carries no text and is decorative only, so
it has no contrast pair.

## Motion timings

One curve: cubic-bezier(0.22, 1, 0.36, 1). Press 120ms, scale 0.97.
Hover and color changes 140ms. Newest message fade 220ms. Welcome and
view entrances 300ms, exits 200ms. Dialogs and drawers 300ms in, 200ms
out. Lamplight drift 1200ms, once, on mount. Thinking dots stagger
0.2s over 1.2s, live only, now on the one curve. One entrance on load
(the welcome fade). No looping motion except the thinking dots, no
transition-all, no hover scale, no bouncy springs, never width, height,
top, left, margins or large blurs. `prefers-reduced-motion` respected
through MotionConfig and CSS, and it turns the lamplight drift off.

## Tests

Before (fresh clone at 1e588c2c, after a clean `npm ci`): 60 pass,
0 fail. Lint green, build green. Typecheck green after the build (the
generated LayoutProps type needs a build first, pre-existing quirk).

After: 60 pass, 0 fail. Typecheck green, lint green, build green. No
behaviour change beyond the polish.

## Screenshots

10 PNGs, local only under `docs/redesign/wave6/screenshots/`, never
pushed. Same seed data as wave 5 (2 conversations, 6 messages, 2
memories; seed script at `docs/redesign/wave6/seed.mjs`, shoot script
at `docs/redesign/wave6/shoot.mjs`). Production server on port 3101,
page title verified as "Leo, your personal assistant" before every
round.

- after welcome 1440, 390, 768
- after chat 1440, 390
- after memory chat 1440, settings 1440, memory panel 1440
- after drawer 390
- after chat dark 1440

Every shot measures `overflowX: false` at its width. Message bubbles
do not crowd the edge at 390. Every after shot was viewed, not only
checked for overflow.

## Unslop checklist

Direction written and followed. Spacing on the 4px scale (remaining
10px values are 2px nudges inside small controls, which the tokens
allow). Icons, labels and numbers each sit in one aligned column. One
tinted neutral ramp, three text roles, one accent with enough contrast.
No hue gradients, gradient text, glows, colored shadows or color
blobs. No emoji. One icon set at one size and stroke. Type chosen for
the character, weights 400 to 500 with 600 only for rare emphasis, no
uppercase tracked labels, no italic emphasis, no negative tracking on
small text. No exclamation marks, no trailing periods on short
strings, no greeting headline, no unverified claims. Numbers in one
format with tabular figures. Nested radii add up. Buttons share the
control radius. The welcome view has a real moment (the lamplight rule
with its one-shot drift) and the composer carries the single amber
action. No looping or bouncy motion, one easing curve, no animated
layout properties. Template check: the headline is still plain, but
the rule, its drift, the lamp tile and the plain-word copy mark the
screen as Leo's.

## Suggestions, not changes

A small coded desk lamp object for the welcome screen, drawn in SVG in
the same warm ramp, could replace the rule as the moment in a later
wave, but the rule with its drift already carries the character and
the screen stays quiet without it. The headline could also name the
desk more directly, but wave 4 chose "What's on your mind?" and this
wave kept it.

## What was not verified

- A live reply was never sent: screenshots use seeded conversations
  and no GROQ key is configured in this workdir, so the thinking dots
  and streaming states were verified in code only, not on screen.
- The rename flow, file attach, voice dictation and export were not
  exercised live; their code paths were re-read in this wave
  (rename PATCH in Sidebar.tsx, file reading in Composer.tsx, the
  SpeechRecognition start in Composer.tsx, the export link in
  page.tsx) and their styles changed only through the shared spacing,
  type and details passes.
- The Unslop detector CLI and the other wave-4 detectors were not
  rerun in this wave; only the unslop skill text was used, per the
  wave-6 brief.

## Files changed

- `src/app/globals.css`: lamplight token and one-shot drift keyframes,
  reply gap on the 4px grid, preference option padding on the grid.
- `src/app/page.tsx`: chat header title weight 500, lamplight rule
  with drift span, welcome rule and subhead spacing 16px.
- `src/components/Sidebar.tsx`: history hover as a surface step,
  footer rows on the 4px grid.
- `src/components/Composer.tsx`: mic button carries `aria-pressed`
  while dictating.
- `src/components/MessageItem.tsx`: reply name weight 500.
- `src/components/MemoryPanel.tsx`: title weight 500.
- `src/components/SettingsModal.tsx`: title, labels and legends
  weight 500.
- `src/lib/motion-variants.ts`: thinking dots on the one easing curve.
- `docs/redesign/wave6/README.md`: this record.
- `docs/redesign/wave6/seed.mjs`, `docs/redesign/wave6/shoot.mjs`:
  seed and screenshot scripts, copied from wave 5.
- `docs/redesign/wave6/screenshots/`: 10 PNGs, local only, not pushed.

Unslop credit: unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)),
CC BY 4.0, https://github.com/heydamir/unslop.
