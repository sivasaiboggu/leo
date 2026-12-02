# Wave 8 redesign, Leo (2 Dec 2026)

Method: the video method (`~/workspace/projects/design-skills-2026-11-29/video-method.md`),
six prompts in order, in Leo's own Next.js stack. Leo has no marketing
landing page, so the hero surface is the welcome view, the first screen
every visitor sees. App screens stay quiet.

## Wave 8 rework (2 Dec 2026, 17:05 redirect)

Siva: use only the four skills, change the UI completely, best and
perfect, commit naturally. Round 1 added to wave 7; this round
redesigns the whole UI, landing surfaces and app screens alike. Plan:
`docs/redesign/wave8/rework-plan.md`.

What changed:

- Shape language, everywhere: pill actions (999px) and 28px panels,
  per the Scrolltide house style. Display type grew to
  clamp(2.75rem, 6vw, 4.5rem) with one italic word in the headline.
  Welcome measure 56rem, transcript 46rem. Readouts: small caps
  labels with a lamp dot.
- Welcome hero, recomposed: two column grid on desktop, words left
  and the dusk window right; on phones the window sits between the
  subhead and the prompts. The prompts are no longer three identical
  rows: one wide pill row, then two side by side tiles.
- Dusk window: lamplight dust, seed 20261202 kept, now framed as the
  window at dusk with the light controls at its foot.
- Scroll story, Scrolltide treatment: the camera moves (new `camera`
  field on the lamp state: close on Ask, pulled back on Remember,
  closest on Look up, at rest on Yours), the scene parts (the dusk
  window clears through `--dusk-clear` as the story scrolls in),
  and a route draws itself (lamplight line down the steps with a dot
  per step, SVG dash offset by scroll progress).
- Sidebar: solid amber lamp tile, solid amber pill New chat, pill
  search, history grouped by day (Today, Yesterday, Earlier, pure
  helper in `src/lib/history-groups.ts`), title and time on one line,
  footer readout "Chats stay on this machine".
- Transcript: "You" label and time above the user bubble, solid amber
  lamp tile for Leo, reply body at 1.0625rem/1.7, pill copy and memory
  chips.
- Composer: 28px panel, pill send and stop, pill model picker, circle
  attach and mic tools, pill file chips.
- Memory and settings: 28px dialogs, readout eyebrows, pill buttons
  and options, saved facts numbered 01, 02.
- About page rebuilt with the updated brand skill: readout eyebrow,
  bigger display, short dusk window, numbered sections, pill action.
- Brand skill updated in place at `~/.agents/skills/leo-brand/SKILL.md`.
- Fixed along the way: the welcome view scrolled itself down on load
  on tablet and phone (the mount scroll-to-bottom effect fired while
  the story was still loading in, leaving the headline cut). The
  transcript now scrolls to the latest message only when a transcript
  is on screen.
- Fixed along the way: the drawn route rendered as dashes
  (`vector-effect="non-scaling-stroke"` on the path made the dash
  pattern render in screen pixels). The attribute is gone; the route
  draws as one continuous line.
- Fixed along the way: the story screenshot scroll ran before the
  dynamic story had loaded, so it clamped to the top. `shots.mjs`
  now waits for the story to grow before scrolling.

## Verification (rework)

- Tests: `npm test`, 76 pass, 0 fail (70 baseline plus 4 new for
  history grouping and 2 new for the camera dolly).
- Typecheck: `tsc --noEmit` passes. Lint: `eslint` passes.
- Build: `npm run build` passes, `/about` in the route list.
- Screenshots: `docs/redesign/wave8/shots.mjs`, 3 before (this
  checkout at the round 1 head) and 14 after, all with no horizontal
  overflow and no console or page errors in the final run. Checked at
  1440, 768 and 390, plus dark, reduced motion, scrolled story
  positions on desktop and phone, seed 7, and the transcript
  mid-send at 1440 and 390 (chat request held open, nothing saved).
- Secret scan over every changed and new file: 0 hits. The only
  matches are the word "token" in a CSS comment and the chat stream
  event type, and the literal `GROQ_API_KEY` name in the help text,
  none of them a value.

## Caveats (rework)

- Two screenshot runs died partway: once the browser closed mid-run
  and once the dev server stopped answering while the VM was loaded
  with other workers' builds. Both reruns completed all 14 shots
  cleanly; nothing about the app changed between the runs.
- The sidebar history groups could not be photographed with real
  chats: the local database holds no conversations, and none were
  seeded, so the grouped list is covered by unit tests, not by a
  screenshot.
- The checkout's `.scratch/` folder (probe scripts and server logs)
  was removed before committing; it never enters the commit.

## Round 1 (earlier the same day)

## What changed

- Welcome view: the hard fact line "Your chats stay on your machine."
  under the subhead, left aligned in the 44rem measure, hero alone on
  the first screen.
- Lamplight dust (`src/lib/dusk-field.ts`, `src/components/DuskField.tsx`):
  a seeded flow field of thin amber lines behind the welcome view,
  like dust drifting in lamplight. Chosen seed 20261202. Live controls
  under "Change the light": previous, next, surprise me, jump to a
  number, drift speed, line count, color. 130 lines on desktop, 48 on
  phones. Pauses off screen and when the tab is hidden. One still
  frame under reduced motion. `?dusk=<seed>` previews one evening.
- How Leo works (`src/components/LampStory.tsx`, `src/lib/lamp-morph.ts`):
  a scroll story below the prompts with one persistent Three.js lamp
  orb driven by GSAP ScrollTrigger. Four steps, one at a time: Ask
  (round lamp glow), Remember (flat quiet disc, no spin), Look up
  (faceted), Yours (still round glow). Text moves in step with the
  scroll. One live WebGL context, pixel ratio capped at 2 on desktop
  and 1.5 on phones, loop paused off screen. Reduced motion gets one
  still frame and all four steps fully readable. WebGL missing gets a
  plain amber disc and the words still carry the story.
- About page (`src/app/about/page.tsx`): short, built with the
  leo-brand skill, same evening behind its heading, linked from the
  welcome view.
- Brand skill: `~/.agents/skills/leo-brand/SKILL.md` (palette, fonts,
  spacing, buttons, motion rules, generative settings with the chosen
  seed, the 3D scroll section, never-do list).
- Fixed along the way: a pre-existing React hydration error on every
  load where a theme was stored. The sidebar theme label rendered
  "System theme" on the server and "Light theme" or "Dark theme" on
  the client. The button now carries `suppressHydrationWarning`, and
  the seed display in the light controls does the same for a stored
  seed. After the fix the final screenshot run had zero console or
  page errors across all 12 shots.

## Verification

- Tests: `npm test`, 70 pass, 0 fail (60 baseline plus 10 new: 5 for
  the generative field, 5 for the lamp morph).
- Typecheck: `tsc --noEmit` passes. Note: it failed at the base
  commit on `LayoutProps` in `layout.tsx` until the first successful
  build generated the route types; that error was pre-existing and
  needed no code change.
- Lint: `eslint` passes with no errors.
- Build: `npm run build` passes, `/about` in the route list.
- Screenshots: `docs/redesign/wave8/shots.mjs` (Playwright, local
  servers only). Before shots come from the wave 7 checkout, whose
  source is identical to the wave 8 base (verified by tree diff).
  After shots come from this checkout's production build. 3 before,
  12 after, all with no horizontal overflow and no console or page
  errors in the final run. Checked at 1440, 768 and 390, plus dark,
  reduced motion, scrolled story positions, and seed 7.

## Fixes found in the screenshots and fixed

- The faceted orb was a pile of spikes: displacement is now a smooth
  low frequency function of direction, amplitude cut in half, camera
  pulled back.
- Inactive chapter panels faded as a whole, so on phones the orb
  showed through the text: only the words fade now, the panel stays
  solid.
- The sticky orb painted over the chapter panels on phones: the
  chapters now sit above the orb layer.
- The "How Leo works" heading peeked into the first screen: the
  story now starts below the fold.

## Caveats

- The checkout's `node_modules` was rebuilt from scratch during this
  round: the tree left by the earlier interrupted install had two
  truncated native binaries (`skia.linux-x64-gnu.node` at 2.2 MB
  instead of 35.8 MB, and the SWC binary at 2.4 MB instead of
  100.9 MB), which crashed the PDF test and the build with a bus
  error. A clean `npm ci` fixed both. `node_modules` is not tracked
  by git, so nothing about this reaches the commit.
- A transient SQLite "database or disk is full" line appeared once
  during a test run while `/tmp` sat at 90 percent full from other
  workers' browser profiles. The suite passed on the rerun with no
  such line. Nothing was deleted from other workers' files.
- The seed 7 screenshot showed a single 404 for a resource in one
  run; it did not repeat in the final run and no page error came
  with it.

## Files

Changed: `package.json`, `package-lock.json` (three 0.187.0, gsap
3.15.1, @types/three, playwright-core 1.65.1 as a dev tool),
`src/app/page.tsx`, `src/app/globals.css`,
`src/components/Sidebar.tsx` (hydration fix only).
New: `src/lib/dusk-field.ts`, `src/lib/lamp-morph.ts`,
`src/components/DuskField.tsx`, `src/components/LampStory.tsx`,
`src/app/about/page.tsx`, `tests/dusk-field.test.ts`,
`tests/lamp-morph.test.ts`, `docs/redesign/wave8/` (plan, philosophy,
shots script, screenshots, this file).
Brand skill (outside the repo): `~/.agents/skills/leo-brand/SKILL.md`.
