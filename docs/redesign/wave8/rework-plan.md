# Wave 8 rework plan, Leo (2 Dec 2026, 17:05 redirect)

Siva: use only the four skills, change the UI completely, best and
perfect, commit naturally. Round 1 added to wave 7; this round
redesigns the whole UI, landing surfaces and app screens alike.

## Kind (Taste Skill, step 1)

Leo is software: a personal AI assistant that runs on your own
machine. Page type `software`, site-kind `software`. The hero surface
is the welcome view. The world stays the look sheet's brief: a quiet
desk at dusk with one lamp on, warm paper, lamplight amber, Newsreader
only. The four skills decide the look from that brief.

## The deal (step 2)

Palette stays the look sheet's own: warm paper #FDFCF8, ink #23211D,
lamplight amber #A85B12. It fits the trade because the product is a
desk at dusk, and the page should feel like that desk, not a software
advert. What changes completely is the shape and composition:

- Shape: pill actions (999px) and 28px panels, per the Scrolltide
  house style. The old 20px panels and 12px buttons are gone.
- Type: display grows to clamp(2.75rem, 6vw, 4.5rem), section heads to
  clamp(2rem, 5vw, 3rem). One serif word in italic in the headline.
- Measures: welcome 56rem wide, transcript 46rem.
- One curve stays: cubic-bezier(0.22, 1, 0.36, 1).
- Readouts: small caps labels with a status dot, live and specific.

## Welcome hero (new composition)

Two column grid on desktop: words left, a framed dusk window right.
On phones the window sits between the subhead and the prompts. The
headline keeps its words, with "lamp" in italic. The lamplight rule
grows to 3rem. The hard fact becomes a readout line with a dot. The
three prompts are no longer three identical rows: the first is a wide
row, the other two sit side by side as tiles.

## Generative field (step 3)

Lamplight dust stays, seed 20261202 kept. It is the same evening,
now framed as the window at dusk instead of a full bleed backdrop.
Controls stay under the prompts, inside the window's foot.

## Scroll story (step 4, Scrolltide)

One scroll moment, three parts: the camera moves (orb pulls back on
Remember, pushes in on Look up, via a new `camera` field on the lamp
state), the scene parts (the dusk window clears as the story scrolls
in, through a `--dusk-clear` property), and a route draws itself (a
lamplight line down the steps, stroke drawn by scroll progress, with
a dot per step). Checked at scroll checkpoints on desktop and phone.

## App screens (complete change)

- Sidebar: solid amber lamp tile, solid amber pill New chat, pill
  search, history grouped by day (Today, Yesterday, Earlier), title
  and time on one line, footer as a quiet row with a status dot.
- Transcript: wider measure, bigger lamp tile, bigger reading text,
  user bubble with a "You" label and a directional corner.
- Composer: 28px panel, pill send and stop, pill model picker, pill
  file chips.
- Memory and settings: 28px dialogs, eyebrow readouts, pill buttons
  and options, numbered facts.
- Header: a lamp dot before the title.

## Stack fixes (step 5)

Fewer lines on phones, pause off screen, no spin on calm steps,
reduced motion respected: route fully drawn, window stays lit, one
still orb frame, all steps readable.

## Brand skill (step 6)

Update the existing leo-brand skill to the new complete design. Test
it by rebuilding the About page with it: eyebrow readout, bigger
display, framed dusk window, numbered sections, pill action.

## What stays untouched

Chat behaviour, memory, settings, tools, API routes, database. No new
network calls. No copy that invents numbers or claims.
