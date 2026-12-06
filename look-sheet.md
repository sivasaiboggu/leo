# Leo look sheet (Wave 11, chalkboard)

Signature Idea: This product feels like a chalkboard on the wall of a
quiet study, so everything looks and moves like board green, chalk
white, and one chalk ochre mark. Leo writes back in chalk, and what
you teach it stays written on the board.

## Color

One board, one chalk, one mark. Dark is the board at night, the world
as it is meant to be seen: board #1C2620, surface #222E26, raised
#2C3A30, chalk #F2EFE3, muted #B7C2AE, faint #8B9A86, chalk ochre
#D9A441, accent-strong #E8BC5E, line #36443A, line-strong #4A5A4E,
on-accent #1C2620. Light is the same board in daylight: pale sage
#E9EDE2, surface #F2F4EB, raised #DFE5D3, ink #1E2B22, muted
#55624F, faint #5B6A54, deep ochre #8A6210, accent-strong #6E4E0B,
line #CFD6C2, line-strong #B4BFA4, on-accent #F2F4EB. No
purple-blue gradients, no violet or indigo, no glows, no glass.
Secondary text is tinted from the board hue, never gray. Contrast:
chalk on board 13.5:1, muted on board 8.4:1, faint on board 5.2:1,
ochre on board 6.9:1; ink on sage 12.4:1, muted on sage 5.5:1,
faint on sage 4.9:1, deep ochre on sage 4.6:1.

## Type

One family: Bricolage Grotesque only, weights 400, 500, 600, 700,
no italic, loaded with next/font/google. Display clamp(2.75rem, 6vw,
4.5rem), heading 1.5rem, body 1rem, detail 0.8125rem. Weight 600 is
reserved for rare emphasis only: the active history row, the checked
preference option, markdown headings inside replies, table headers,
and the "L" board tiles. Everything else tops out at 500. Messages
cap at 70 characters per line. Times and counts use tabular numerals.
No italic anywhere: emphasis comes from weight or the ochre mark.

## Shape

Small 8px, control 12px, panel 16px. Pills (999px) only for small
controls: file chips, memory chips, the memory count, the model
picker. Nested radii add up: composer 16px outer with 12px inner
controls, dialog 16px with 12px inputs, user bubble 16px with one
small 8px corner at the edge it points to. One line style: hairline
borders. One shadow style: the soft panel shadow on overlays only.
Elevation is declared once, by border or by shadow, never both, so
the composer answers focus with the chalk border alone and no lift.
One icon set: lucide, 16px, 1.5 stroke. Texture: the board, used
everywhere and nowhere else.

## Space

Airy and slow. The welcome view is centred in a 56rem measure with
room around it. The chalk line sits 16px under the headline it
belongs to, and the subhead 16px under the line. Spacing sits on the
4px grid. No labels above headings: the heading carries its own
weight, and the one live fact on a screen is a plain small line of
text with a chalk dot, never a tracked small-caps label. No section
numbers anywhere; the scroll story keeps "Step 1 of 4" because the
sequence itself carries information.

## Movement personality

Calm and precise. Exactly one curve: cubic-bezier(0.22, 1, 0.36, 1).
Press 120ms, scale 0.97. Hover and color changes 140ms. Newest
message fade 220ms. Welcome and view entrances 300ms, exits 200ms.
Dialogs and drawers 300ms in, 200ms out. The welcome view arrives in
a short staged entrance: headline, then chalk line, then subhead,
then the three prompts one by one. Thinking dots stagger 0.2s over
1.2s and live only while Leo is genuinely thinking, always paired
with "Thinking…" text. No looping motion except the thinking dots, no
transition-all, no hover scale, no bouncy springs, never width,
height, top, left, margins or large blurs. prefers-reduced-motion
turns the chalk draw off and shows the finished line, and replaces
movement with gentle fades.

## The Signature Moment

The chalk line under the welcome headline: one slightly uneven
chalk stroke in ochre that draws itself once on mount, over 900ms
after a short 350ms pause, then rests. Its resting state is fully
drawn, so it is never half a line. This project has no landing hero
surface, so the moment lives on the welcome view. The staged
entrance is the one smaller supporting moment on that view. The
composer carries the single solid ochre action.

## The board panel

The generative chalk field lives in a board panel beside the welcome
words (below them on phones): thin chalk lines, seeded, in chalk
ochre, chalk white, or soft chalk, drifting a few pixels side to
side. The same seed always draws the same board. Controls under the
panel: previous board, next board, surprise, go to board number,
drift speed, line count, color, back to the usual board. The panel
clears as the scroll story comes in and returns when the reader
scrolls back up.

## The scroll story

Below the welcome prompts, "How Leo works" in four steps: Ask,
Remember, Look up, Yours. One ochre orb in a sticky frame changes
shape per step (round, flat disc that does not spin, faceted, still),
while a chalk route line draws itself down the steps with a dot at
each step. Inactive steps sit at reduced opacity. Reduced motion
shows one still frame with the route fully drawn.
