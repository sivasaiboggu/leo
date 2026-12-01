# Leo redesign, wave 4

Plan: "The quiet desk lamp". Leo is a calm personal chat product, so the interface
should feel like a well-lit desk at home: warm white paper, soft charcoal ink, and
one lamplight amber accent used only for the send action and the active conversation.
One strong font does the work. Copy uses plain human words, with no technical or
AI content on user-facing screens. Motion is calm and real on every screen.

Base: `f61af26d`. Work done in `~/workspace/work/wave4/leo/`. No behaviour change
beyond the redesign.

## Palette

Light theme:

- paper `#FDFCF8`
- surface `#FFFEF9`
- raised `#F3EDE0`
- ink `#23211D`
- muted `#6F6A5E`
- faint `#756F61`
- accent (lamplight amber) `#A85B12`
- accent-strong `#8A4A0E`
- accent-soft: accent at 10 percent over surface
- on-accent `#FDFCF8`
- line `#E9E3D6`
- line-strong `#D8D0BC`
- error: ink

Dark theme (same warm ramp, no blue anywhere):

- paper `#211C16`
- surface `#2A231B`
- raised `#372E22`
- ink `#F2EBDF`
- muted `#B3A58F`
- faint `#9C8E74`
- accent `#E0A458`
- accent-strong `#E5B160`
- line `#3A3226`
- line-strong `#4A4030`
- on-accent `#211C16`

No purple-blue gradients, no violet or indigo, no AI-slop colors anywhere in the
product. All hex values live only in the token block of `src/app/globals.css`;
no component carries a literal color.

## Type

One family: Newsreader, weights 400, 500, 600, 700, normal and italic, loaded
with `next/font/google` as the `--font-newsreader` variable. Scale: display
`clamp(2.25rem, 5vw, 3.5rem)`, heading `1.5rem`, body `1rem`, detail `0.8125rem`.
Messages cap at 70 characters per line. Headings use balanced wrapping. Times
and counts use tabular numerals.

## Theme factory review

theme-factory was run against the pinned palette and font before finalising.
All 10 presets were reviewed. Golden Hour is closest in mood, but its mustard
`#F4A900` measures 1.94 to 1 on paper and fails AA, and its FreeSans pairing
has less character than Newsreader. Sunset Boulevard burnt orange `#e76f51`
is too loud for a calm desk. Tech Innovation is blue and excluded by the brief.
Midnight Galaxy is purple and excluded. No preset was applied as is. The final
palette was generated through the skill's own "Create your Own Theme" path, and
no hex value changed from the brief. The font pairing stays Newsreader alone.

## Animations

Timing palette from motion-design: quick 120ms for press feedback, standard
220ms for messages and view changes, slow 300ms for dialogs and drawers.
Exits run 200ms, shorter than enters. Easing: `--ease-out:
cubic-bezier(0.23, 1, 0.32, 1)` for entrances, `--ease-exit:
cubic-bezier(0.3, 0, 1, 1)` (MD3 Accelerate) for closing states only.
Personality: Corporate, calm. Only transform and opacity animate, so motion
stays on the GPU. `prefers-reduced-motion` is respected through
`MotionConfig reducedMotion="user"` plus a CSS block that removes motion while
keeping content visible. No decorative pulse anywhere.

What animates, per screen:

- Welcome: Framer Motion fade for the welcome view, 0.24s. The switch between
  welcome and transcript uses `AnimatePresence mode="wait"`, a short fade.
- Chat and transcript: the newest message fades in with CSS, 220ms ease-out.
  While Leo is thinking, three dots animate with Framer Motion variants,
  staggered 0.2s, opacity 0.25 to 1 over 1.2s, calm and slow, never a pulse.
  The dots always appear with the text "Thinking", so the state is never
  shown by a dot alone.
- Composer: the box lifts gently on focus through `:focus-within`, border
  turns amber with a soft shadow, 200ms. Send button press scales to 0.96.
- Sidebar and drawer: the sidebar slides, never jumps. On mobile the drawer
  slides in from the left with a dimmed backdrop that fades.
- Settings dialog: fades and scales in over 300ms, closes over 200ms.
- Memory panel: slides in from the right over 300ms, closes over 200ms.
- Route and view changes: short fades, 0.2s.

Framer Motion versus CSS, and why:

- Framer Motion drives the welcome and transcript view transitions
  (`AnimatePresence mode="wait"`, variants) and the thinking dots (variants
  with stagger). Leo animates with React, so the framer-motion skills apply
  directly.
- CSS keeps the newest-message enter (the rule applies only to the newest
  message, added by an effect), the dialogs (native `dialog` plus the
  `::backdrop` pseudo-element cannot be driven by Framer Motion; a timer
  mirrors AnimatePresence exit semantics), press feedback (CSS scale, the
  equivalent of whileTap), and the composer focus lift (`:focus-within`).

## New skills used per screen

From the 1 Dec open-source round (skills-rules.md section 17), applied to Leo:

- theme-factory: palette and font review on every screen, outcome above.
- motion-design: timing, easing and choreography on every screen, table above.
- framer-motion-core, framer-motion-variants, framer-motion-react: welcome
  and transcript transitions, thinking dots, on the welcome and chat screens.
- framer-motion-gestures: press feedback stays CSS, equivalent of whileTap,
  on buttons across all screens.
- tailwind-v4: CSS-first tokens with `@theme inline` and
  `@custom-variant dark`, no tailwind config file, all screens.
- animation-performance: GPU-only transform and opacity, all screens.
- accessible-animation: reduced-motion handling, all screens.
- micro-interaction: press scale and hover feedback, all screens.
- page-transition-animation: `AnimatePresence mode="wait"` for the chat
  switch, welcome and chat screens.
- wcag-audit-patterns: contrast verified numerically, all screens, ratios
  below.
- make-interfaces-feel-better: tabular numerals on times, 1.5px icon stroke,
  press scale, chat and welcome screens.
- mobile-native: 100dvh, safe-area inset in the composer dock, 16px inputs
  on mobile, 44px targets, the 390 screens.
- review-animations: self-review against its 10 standards, all screens.
- optimize-web-animations: CSS plus Framer Motion only, no loops except the
  thinking dots, all screens.
- choreograph: staggerChildren for the thinking dots, chat screen.
- find-animation-opportunities: reviewed, no further opportunities found.

Not used, with reasons:

- framer-motion-layout: no shared-element transitions exist in Leo.
- framer-motion-scroll: no scroll-linked animation; Taste forbids scroll
  fade-ins.
- animation-on-scroll: same reason, Taste rule.
- gsap-core, gsap-performance, gsap-react, gsap-scrolltrigger, gsap-timeline:
  Framer Motion was chosen per framer-motion-core for React; GSAP is for
  timelines, scroll and framework-agnostic work, which Leo does not need.
- cinematic-gsap-lenis-motion-system and lottie-animation: no cinematic
  scroll scenes and no Lottie assets in Leo.
- oklch-skill: the brief pins hex values.
- minimalist-ui and high-end-visual-design: the brief pins the direction;
  they were not applied as direction.
- bencium-innovative-ux-designer: the skill itself says it is not for
  routine UI fixes; the brief pins the direction.

Exclusions from the brief still stand: ThinkUI (needs Siva's account key),
Stitch MCP (not configured), scroll-world (needs Siva's say-so plus budget),
Uizze paid library (not bought). No output from any of them is claimed.

## Copy changes

Plain human words everywhere on screens. Technical and AI content removed:

- Suggestions: "Search the web for the latest AI news" became
  "Look up the latest news for me".
- Welcome subcopy: "Ask {name} a question" became
  "Write to {name}, look something up, or share a fact to remember."
- Composer placeholder: "Message {name}" became "Write to {name}".
- Sidebar footer: "Runs on Groq gpt-oss-20b, free tier. Your chats stay on
  this machine." became "Your chats stay on this machine."
- Memory panel subtitle: "Leo remembers what you tell it, and uses it when
  it helps answer."
- Busy error: "Groq is busy" became
  "Leo is busy right now. Wait a moment before sending another message."
- Key-missing banner link: "Get a Groq key" became "Get a key".
- API errors in `src/app/api/chat/route.ts`: 401 "The API key looks wrong or
  missing. Check GROQ_API_KEY and restart Leo.", 429 "Leo is busy right now.
  Wait a minute and try again.", generic "Leo could not finish that reply.
  Try sending your message again.", fallback "Leo could not be reached.
  Check the connection and send the message again.", missing key "Chat needs
  an API key. Add GROQ_API_KEY to your .env file and restart Leo. A free key
  takes a minute at console.groq.com." GROQ_API_KEY stays because it is
  genuinely needed to fix the problem.
- App metadata description no longer names the provider.

Kept deliberately, in settings only, where genuinely needed: model values
and labels "20b" and "120b" and the "free tier" descriptions, and the
GROQ_API_KEY references in the key-missing copy.

## Contrast ratios

All pairs pass WCAG AA at 4.5 to 1 or better, computed with a Node script:

- accent on paper 4.91, white on accent 4.91
- accent-strong on paper 6.67, white on accent-strong 6.67
- muted on paper 5.25, faint on paper 4.87, ink on paper 15.65
- accent-strong on accent-soft 5.95, muted on raised 4.62
- dark accent on dark surface 7.10, dark muted on dark surface 6.42,
  dark ink on dark surface 13.08
- dark accent-strong on dark soft 6.70, dark muted on dark raised 5.52

Contrast fix made after the first live scan: text on accent-soft surfaces
now uses accent-strong instead of accent (avatar letters, memory chips, the
active conversation, the listening mic state, the checked settings option),
and the search placeholder uses muted instead of faint on the raised
background. The live scan confirmed both fixes.

## Detector results

Uizze slop count, per screen (welcome, chat, memory chat, settings, memory
panel, mobile drawer, dark mode; counted from code and screenshots):

- distinct accent hues: 1 (amber, one ramp per theme)
- corner radii outside the scale: 0 (only 0.5, 0.75 and 1.25rem tokens,
  plus pill dots)
- emoji in nav, buttons or headings: 0
- gradients with no brand reason: 0
- different labels for the same action: 0
- glass effects: 0 (no backdrop blur)
- warm and cool greys together: 0 (one warm grey family)
- several accent colors: 0 (one locked accent)

Impeccable: code scan 0 findings, exit 0, 27 files. Live scan against the
running production server: 0 anti-patterns, 0 advisories (JSON `[]`). The
first live scan found 2 advisories (accent text on accent-soft 4.4 to 1,
search placeholder 4.3 to 1); both were fixed and the re-scan is clean.
Parsed-page rules (tiny-text, low-contrast) needed the running server, which
is why the code scan alone is an undercount. To run the live scan on this
machine, point IMPECCABLE_BROWSER at a wrapper that adds `--no-sandbox`
(the cached Chromium refuses to launch as root otherwise).

Unslop: `detect --list-rules` shows exactly 33 rules. Scan of `src/`: 1
finding in 27 files, minor, `status-dot` on the thinking dots
(`src/app/globals.css` line 387). WAIVED with reason: it is a real loading
state, always paired with the text "Thinking" or a tool status, and the
brief requires the three-dot thinking state. Unslop output was compared
against Impeccable before using both on the same screens; they agree, with
Unslop's one finding being the waived dot and Impeccable clean.

Hallmark: sloplint clean, 0 FAIL, 0 REFLEX, 0 WARN across 9 files. The
globals.css stamp comment, critique line and waivers are the first lines of
the file. The `:root.dark` block references only `var()` tokens, which is
what cleared the earlier literal-value flags.

Better-interface review, applied in order:

- Accessibility: 2px accent focus-visible outline on interactive elements,
  skip link first in tab order, aria-labels on icon buttons, native dialog
  with focus returning to the trigger, Escape closes, role status and alert
  on loading and error states, reduced-motion support, 40px desktop and 44px
  touch targets, all contrast pairs above 4.5 to 1. Rename and delete actions
  appear on hover and on focus-within, and are always visible on touch.
- Layout: one spacing scale, centered 70ch chat measure, fixed 18rem
  sidebar, no horizontal overflow at 1440, 768 or 390 (measured on every
  screenshot), message bubbles keep 1rem margins at 390.
- Writing: plain words throughout, errors say what happened and what to do
  next, one label per action.
- Typography: one family, four weights, four sizes, balanced headings,
  tabular numerals.
- Colors: one accent, one warm grey family, all pairs pass, dark theme
  uses the same warm ramp.
- UI: one button style, one radius scale, loading, empty, error and retry
  states all present, no dead buttons.

Unapplied better-interface rules, with reasons:

- better-layout "hint at hidden content" with a peek: not applied on the
  mobile drawer, because the header menu button is the established affordance
  for opening chats.
- better-ui "split and stagger enter animations": not applied to the message
  list; messages arrive one at a time and staggering would delay reading,
  so only the newest message animates.
- review-animations "gate hover behind hover:hover and pointer:fine": not
  applied, because hover styles are color-only and carry no motion.
- motion-design exit accelerate curve versus Emil "never ease-in": the MD3
  Accelerate curve `(0.3, 0, 1, 1)` is used for 200ms exits only. Emil's
  ban targets sluggish ease-in entrances; this is a deliberate, recorded
  exception.
- framer-motion-layout and framer-motion-scroll: not used, no shared
  elements and no scroll animation in Leo.

## Tests

Before (after repairing the clone's broken node_modules with a clean
`npm ci`; the shipped node_modules missed `next/server.js` and pdfjs-dist
metadata, and the first baseline run showed 2 failures): 60 pass, 0 fail.
Typecheck, lint and build green.

After: 60 pass, 0 fail. Typecheck, lint and build green. No behaviour
change beyond the redesign.

## Screenshots

18 PNGs, local only under `docs/redesign/wave4/screenshots/`, never pushed.
Before shots use the wave-3 build at the same seed data; after shots use the
redesigned build. Verified by viewing each frame, not only by the overflow
flags.

- before-welcome-1440, before-welcome-390, before-welcome-768
- before-chat-1440, before-chat-390
- before-memory-chat-1440, before-settings-1440, before-memory-panel-1440
- after-welcome-1440, after-welcome-390, after-welcome-768
- after-chat-1440, after-chat-390
- after-memory-chat-1440, after-settings-1440, after-memory-panel-1440
- after-drawer-390
- after-chat-dark-1440 (dark theme, extra check)

Every shot measures `overflowX: false` at its width. Message bubbles do not
crowd the edge at 390. The seed data is the same for both builds: two
conversations ("Weekend in Gooty", four messages including a markdown list
reply; "What do you remember about me?", two messages) and two memories
("I am from Gooty", "I study computer science at IIIT Kottayam").

Notes from the shoot, recorded honestly: the first after run photographed
another agent's ResumeFit server, because it occupied port 3000 and the Leo
server failed to bind; the after server moved to port 3001 and the title was
verified before every later run. The before worktree first used a symlinked
node_modules, which Turbopack refused; it now holds a real copy. Dev servers
kept dying mid-run, so the final shots were taken against production builds
(`next start`), which are stable. The Next dev indicator is dev tooling and
was hidden in shots with a style tag; production builds do not render it.
Halfway through, /tmp was wiped: the shot scripts, the Playwright install
and both seed databases were lost, and the app recreated an empty database
at the seed path, so one retake round photographed an empty state. The seed
script was rebuilt from the schema and the recorded seed content, both
databases regenerated (2 conversations, 6 messages, 2 memories each), and
the after suite re-shot and re-verified.

## Files changed

- `src/app/globals.css`: tokens, Newsreader scale, motion, Hallmark stamp.
- `src/app/layout.tsx`: Newsreader font, rewritten description.
- `src/app/page.tsx`: Framer Motion shell, AnimatePresence view switch,
  plain-word copy, key-missing check updated to the new error wording.
- `src/components/Composer.tsx`: placeholder, focus lift, listening state.
- `src/components/MessageItem.tsx`: thinking dots as Framer Motion,
  accent-strong text on soft surfaces.
- `src/components/Sidebar.tsx`: footer copy, accent-strong active state,
  muted search placeholder.
- `src/components/MemoryPanel.tsx`: plain-word subtitle.
- `src/components/Overlay.tsx`: close-slide with matching exit timing.
- `src/app/api/chat/route.ts`: plain-word error messages.
- `src/lib/motion-variants.ts`: new, shared Framer Motion variants and
  easing.
- `package.json`, `package-lock.json`: new dependency `framer-motion`
  14.14.0.
- `docs/redesign/wave4/README.md`: this record.
