# DESIGN.md — Leo (Wave 11)

Leo is a personal assistant that lives in the browser. It chats,
remembers what it is told, and looks things up on the web. This
world replaced the Wave 8 lamp world (warm paper, Newsreader, amber)
in Wave 11: the old look is the anti-reference, not the authority.

## World

A chalkboard on the wall of a quiet study. Leo writes back in
chalk, and what you teach it stays written on the board. Dark is the
board at night and the primary value; light is the same board in
daylight. Mode: Operate. The visitor asks, remembers, and finds a
chat; clarity and steady controls outrank display.

## Tokens

Dark board: paper `#1C2620`, surface `#222E26`, raised `#2C3A30`,
ink (chalk) `#F2EFE3`, muted `#B7C2AE`, faint `#8B9A86`, accent
(chalk ochre) `#D9A441`, accent-strong `#E8BC5E`, line `#36443A`,
line-strong `#4A5A4E`, on-accent `#1C2620`.
Light board: paper `#E9EDE2`, surface `#F2F4EB`, raised `#DFE5D3`,
ink `#1E2B22`, muted `#55624F`, faint `#5B6A54`, accent (deep ochre)
`#8A6210`, accent-strong `#6E4E0B`, line `#CFD6C2`, line-strong
`#B4BFA4`, on-accent `#F2F4EB`.
One font: Bricolage Grotesque 400/500/600/700, no italic, via
`next/font/google` (`--font-bricolage`). System mono for code only.
Radii: small 8px, control 12px, panel 16px, pill 999px for small
controls only. One easing curve: `cubic-bezier(0.22, 1, 0.36, 1)`.
One shadow: the soft panel shadow, overlays only.

## Components

- Sidebar (19rem): board tile with the name and "On this machine"
  under it, solid ochre New chat (12px), search (12px), history
  grouped by day with title and time on one line per row, footer rows
  with a count pill on Memory, plain "Chats stay on this machine".
- Transcript (46rem): user messages right aligned with a "You" label
  and time above the bubble (16px, one small corner); Leo replies
  with a solid ochre tile, name and time on one line, body at reply
  size; copy and memory chips are small pills.
- Composer: 16px panel, roomy text area, circle attach and mic
  tools, pill model picker, 12px send and stop. Focus answers with
  the ochre border only, no shadow lift.
- Welcome: headline "What is on your mind?", the chalk line under
  it, one line of plain words, a plain small line "Your chats stay
  on this machine.", three prompt rows (first wide, other two side
  by side), the board panel beside the words on wide screens.
- Board panel: seeded chalk field with Previous board, Next board,
  Surprise, Go to board, Drift speed, Lines, Color, Back to the
  usual board.
- Scroll story: "How Leo works", four steps, ochre orb morphing per
  step, chalk route drawing itself down the steps.
- Memory and settings: 16px dialogs, plain headings with no label
  above them, 12px buttons and options, saved facts numbered 01, 02.
- Header: an ochre dot before the chat title.
- About: "Leo is a quiet assistant." with "quiet" in ochre and
  semibold, the chalk line, a short board strip, three plain
  sections with no numbers, "Open Leo".

## Motion

One authored moment: the chalk line draws itself once on mount
(900ms, 350ms pause, one curve), then rests. Supporting moments:
the staged welcome entrance and the chalk route drawing itself down
the scroll story. Thinking dots only while Leo is genuinely
thinking. Reduced motion shows the finished line and one still
frame of the story.

## Never do

- Purple-blue gradients, violet or indigo anywhere, glows, glass.
- A centered-everything hero, or a row of three identical icon cards.
- A second font, a second accent, a second easing curve, italic type.
- A tracked small-caps label above a heading, or section numbers
  where the sequence carries no information.
- Looping motion except the thinking dots. Scroll fade-ins on every
  section. Parallax on text. Hover scale. Bouncy springs.
- A border plus a shadow on one element. Pills on large buttons.
- Text on the generative field that the field makes hard to read.
- Invented reviews, quotes, customers, or figures. A claim above the
  honest score. A fact Leo does not have on record.
- A spin on a calm section. Animation that keeps running off screen
  on a phone. Motion that ignores `prefers-reduced-motion`.
- A welcome that scrolls itself down on load: the transcript scrolls
  to the latest message only when a transcript is on screen.

## Provenance

No raster assets ship with this world: the board field is a seeded
canvas, the orb is Three.js, the chalk line is SVG. No photography
is used. The app icon is a board-green tile with a chalk L.
