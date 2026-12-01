# Leo, wave 3 redesign plan

Identity: a dusk desk. The room is warm and dim, the paper is warm grey, one amber lamp lights the work. Nothing else competes for attention.

## Palette

One warm grey family, one amber accent. No second hue anywhere. Error text stays ink, announced by `role="alert"`, so no red ramp is needed.

Light theme:

| Token | Value | Job |
|---|---|---|
| paper | #f6f2ea | Page and sidebar ground |
| surface | #fffdf8 | Composer, dialogs, panels |
| raised | #ece5d8 | User bubbles, hover ground, code blocks |
| ink | #2c2620 | Body text |
| muted | #6f6355 | Secondary text |
| faint | #6f6355 | Timestamps, captions (same as muted, never lighter) |
| line | ink 12% over surface | Hairlines |
| line-strong | ink 28% over surface | Input and button borders |
| accent | #9f4a06 | Links, active chat, icons that mean something |
| accent-strong | #7c3a05 | Filled primary buttons |
| accent-soft | accent 10% over surface | Chips, avatar tile, active row wash |
| on-accent | #fffdf8 | Text on filled buttons |

Dark theme (dusk, not a reversed light theme; vividness pulled down):

| Token | Value |
|---|---|
| paper | #211c16 |
| surface | #2a231b |
| raised | #372e22 |
| ink | #f2ebdf |
| muted | #b3a58f |
| accent | #e3a94f |
| on-accent | #211c16 |

Measured contrast (WCAG AA, 4.5:1 for text): ink on paper 13.38 light, 14.27 dark. Muted on paper 5.24 light, 7.00 dark. Accent on surface 5.98 light, 7.42 dark. Accent on accent-soft 5.16 light. On-accent on accent-strong 6.97 light, 8.09 dark. Every text pair passes with margin.

## Typeface

One family: Source Sans 3, a humanist sans, weights 400, 500, 600, 700, loaded with `next/font/google` and served locally. It replaces Sora (geometric, wave 2). Mono stays the system mono stack for code only. No second display face.

Type scale:

| Role | Size | Weight | Line height |
|---|---|---|---|
| Welcome headline | clamp(2.5rem, 5vw, 4.125rem) | 600 | 1.1, tracking -0.02em |
| Dialog title | 24px | 600 | 1.1 |
| Body and messages | 16px | 400 | 1.6 |
| Detail text | 13px | 400 | 1.5 |
| Captions and timestamps | 12px | 400 | 1.33, tabular numbers |
| Buttons and labels | 14px | 500 | 1.4 |

Headings use `text-wrap: balance`. Message text caps at 70ch. Numbers that change (timestamps, counts) use tabular figures.

## Layout language

A two column desk: a 288px chat list on the left, one reading column of at most 44rem in the middle. The sidebar is paper, the chat area is surface, separated by one hairline. Spacing runs on 4px steps with 8px inside a group and 16px or more between groups. Radii: 8px small controls, 12px controls and chips, 20px panels and the composer. One radius per nesting level, concentric (outer radius equals inner radius plus padding). Borders carry structure; shadows appear only under open dialogs. No cards inside cards, no glass, no gradients, no glow.

Breakpoints follow the content: the sidebar becomes a drawer under 1024px, the reading column narrows to full width minus 2rem under 640px, controls grow to 44px on coarse pointers. No horizontal scroll at 320px.

## Motion and animation

Motion answers a state change and nothing else. All of it uses transform and opacity only, `ease-out` cubic-bezier(0.23, 1, 0.32, 1), and every duration stays under 300ms except the drawer at 240ms. No staggered entrances, no scroll reveals, no decorative pulse, no shimmer.

| Moment | Motion |
|---|---|
| A new message lands | The newest message fades in and slides 6px up over 220ms. Older messages never re-animate. |
| Welcome screen | One calm fade in on load, 240ms. It runs once. |
| Dialog opens (settings, memory) | Fades in and scales from 0.98 over 200ms, from its own centre, via `@starting-style`. |
| Sidebar drawer opens on mobile | Slides in from the leading edge over 240ms. |
| Button press | Scales to 0.96 while held, 100 to 160ms. |
| Hover | Background color crossfades over 140ms. Icon buttons swap color with the background. |
| Streaming reply | The status line ("Thinking…", "Searching the web…") is plain text with `role="status"`. No spinner, no dots. |
| Loading chats or facts | Plain status text in place, same layout as the loaded list, so nothing jumps. |
| Focus | A 2px solid amber ring with 2px offset, appearing instantly on `:focus-visible`. Mouse clicks do not show it. |

`prefers-reduced-motion: reduce` turns every transition and animation off and leaves all content visible. Content is visible with scripting off.

## Detail states

- Empty chat: the welcome headline, one plain sentence, three suggestion prompts that send on tap. The sidebar says "Your chats will appear here."
- Empty memory: "No saved facts yet. Add something you would like Leo to remember." plus the form above it.
- Empty search: "No chats match that search."
- Loading: "Loading chats…", "Loading chat…", "Loading facts…", "Searching messages…", "Saving model…", "Saving…" on the button that is working. The submit button keeps its label while busy.
- Error: plain words next to where it broke, with a retry that names the action. "Could not load this chat." with Retry. "Could not rename the chat." with Retry and Cancel. "Could not save that fact. Try again." The missing key banner tells the reader to add `GROQ_API_KEY` to `.env` and restart, with a link to get a key. Rate limits say to wait a moment and offer to retry the exact message.
- Forms: every input has a visible label. The memory form labels "Fact to remember" with the example placeholder "I like hiking". Settings labels "Assistant name" and validates inline, focusing the first bad field. Placeholders show examples, never act as labels.
- Tables (Markdown replies): one hairline border, raised header row, 12px cell padding, horizontal scroll inside the table wrapper only.
- Buttons: one primary style (filled amber, white text, 12px radius, semibold label starting with a verb). One quiet style (transparent, ink text, hover raised). One icon style (40px square, muted icon, hover raised). Destructive actions ask first with `window.confirm` and name the chat or fact. Disabled buttons sit at 40 to 50 percent opacity and keep their label.
- Copy: plain human words, sentence case, active voice, second person. No buzzwords, no emoji, no sparkle. One label per action everywhere: "New chat", "Send message", "Save fact", "Save settings", "Copy reply", "Retry".

## Slop counts (target, per screen)

Distinct accent hues: 1. Corner radii outside the scale: 0. Emoji in navigation, buttons, headings: 0. Gradients with no brand reason: 0. Different labels for the same action: 0. Glass effects: 0. Warm and cool greys mixed: 0 (warm only). Purple-blue anything: 0.

## Rules not applied, with reasons

- Scroll-world: paid backends, needs Siva's say-so and budget. Not run.
- ThinkUI: needs Siva's account key. Not connected.
- Stitch MCP: not configured. Not used.
- Uizze paid reference library: not bought. The free anti-ui-slop skill rules are applied instead.
- Taste Skill shader and WebGL moments: this is a chat app, not a tech landing page, and the skill reserves shaders for tech pages. No WebGL here.
- Hallmark hero rules (seven word headline, hero visible at 1280x800): this is an app, not a landing page. The welcome screen follows the same spirit in one screen: headline, one sentence, three actions.

## Actuals

Built 1 Dec 2026 from base 755c9b5. The plan above held with two measured corrections to the contrast table: accent on accent-soft measures 4.98 in light (the draft said 5.16), and on-accent on accent-strong measures 8.38 in light with the literal #7c3a05 and 8.68 in dark with #e5b160 (the draft said 6.97 and 8.09). Every text pair still passes WCAG AA at 4.5:1 with margin. Full measured pairs: light ink on paper 13.38, muted on paper 5.24, accent on surface 5.98, accent on raised 4.85, muted on raised 4.67, ink on raised 11.93; dark ink on paper 14.27, muted on paper 7.00, accent on surface 7.42, accent on accent-soft 6.12, muted on raised 5.52, ink on raised 11.24.

What changed in the build:

- Palette swapped from cool grey and green to the warm grey and amber tokens above, light and dark, in `src/app/globals.css`.
- Typeface swapped from Sora to Source Sans 3 via `next/font/google`, weights 400, 500, 600, 700, in `src/app/layout.tsx`. The build fetched it fine.
- Motion added per the plan: newest message fades in and slides 6px up over 220ms (wired in `src/app/page.tsx` so a reply that finishes streaming never re-animates), welcome screen fades in once over 240ms, settings dialog fades in from scale 0.98 over 200ms via `@starting-style`, side panels slide in from their own edge over 240ms, buttons press to 0.96 over 120ms and hover crossfades over 140ms.
- New chat in the sidebar is now the one filled primary button, amber with white text, matching Send and Save settings.
- Table cells in markdown replies use 12px padding all round.
- `.interface-design/system.md` updated to the wave 3 tokens, typeface and motion.

Three things the pass caught and fixed beyond the plan: the welcome headline tracked at -0.055em, past the Hallmark floor of -0.04em and past the plan's -0.02em, now -0.02em; buttons carried both the global 2px focus outline and a Tailwind ring, which stacked into a 4px ring, so the ring utilities were removed and the single global outline is now the only focus treatment (verified live: computed outline 2px solid #9f4a06, 2px offset, box-shadow none); and the chat route had a fallback error that said "Something went wrong while talking to Groq", now "Leo could not reach Groq. Check the connection and send the message again."

Checks, all green: tests 60 passing, 0 failing; typecheck exit 0; lint exit 0; production build green. Note the base typecheck failed on a fresh checkout only because `.next/types` had never been generated; running the build once generated it and the same command then passed, so no code fix was needed there.

Detectors: Impeccable detect on `src/` returned 0 findings. Unslop detector on `src/` (33 rules, web platform, 26 files scanned) returned 0 findings. Its first run flagged 3 items, all fixed: the error copy above, and two `outline-none` inputs whose focus ring lives in the global stylesheet. The global rule stays the replacement; the inputs no longer claim to remove their outline.

Slop counts, measured on the after screenshots and the source: distinct accent hues 1; corner radii outside the scale 0; emoji in navigation, buttons and headings 0; gradients with no brand reason 0; different labels for the same action 0; glass effects 0; warm and cool greys mixed 0; purple-blue anything 0.

One deliberate tension to record: the Anthropic skill lists warm cream with a warm accent as a saturated default. The brief pins this direction (dusk desk, warm grey, amber), and the brief wins, so the build keeps it and differentiates with a humanist sans instead of a serif display face and a deep amber #9f4a06 instead of terracotta.

Screenshots, all under `docs/redesign/wave3/screenshots/` (local only, never pushed): before and after at 1440 and 390 for start, chat, settings, memory, dark chat, dark start, plus 390 sidebar and an extra after focus shot. Before: `before-1440-start.png`, `before-1440-chat.png`, `before-1440-settings.png`, `before-1440-memory.png`, `before-1440-dark-chat.png`, `before-1440-dark-start.png`, `before-390-start.png`, `before-390-chat.png`, `before-390-sidebar.png`, `before-390-settings.png`, `before-390-memory.png`, `before-390-dark-start.png`. After: the same twelve names with `after-` in place of `before-`, plus `after-1440-focus.png` showing the single amber focus ring on the New chat button. The 390 chat shot shows the table fitting the narrow column with cells wrapping and no page level horizontal overflow.

Process notes: a daemon restart midway wiped /tmp, so the seed and screenshot scripts now live at `~/workspace/work/wave3/leo-shoot/` (seed.mjs, shoot.mjs, focus-check.mjs) with the seed database beside them, outside the repo. Headless Chrome here refuses localhost through the egress proxy, so the screenshot scripts route through a local SOCKS5 relay to 127.0.0.1:3000, the same method as the earlier preview scripts.
