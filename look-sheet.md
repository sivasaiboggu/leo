# Leo look sheet (Signature Studio, wave 7)

Signature Idea: This product feels like a quiet desk at dusk with one
lamp on, so everything looks and moves like warm paper and a single
slow line of lamplight.

## Color

One background, one ink, one accent. Light paper #FDFCF8, surface
#FFFEF9, raised #F3EDE0, ink #23211D, muted #6F6A5E, faint #756F61.
Lamplight amber #A85B12, accent-strong #8A4A0E, line #E9E3D6,
line-strong #D8D0BC, on-accent #FDFCF8. Lamplight #E0A458 is
decorative only: it carries no text and lives only in the drift along
the rule. Dark paper #211C16, surface #2A231B, raised #372E22, ink
#F2EBDF, muted #B3A58F, faint #9C8E74, accent #E0A458,
accent-strong #E5B160, line #3A3226, line-strong #4A4030,
on-accent #211C16, lamplight #E5B160. No purple-blue gradients, no
violet or indigo, no glows, no glass.

## Type

One family: Newsreader only, weights 400, 500, 600, normal and
italic, loaded with next/font/google. Display clamp(2.25rem, 5vw,
3.5rem), heading 1.5rem, body 1rem, detail 0.8125rem. Weight 600 is
reserved for rare emphasis only: the active history row, the checked
preference option, markdown headings inside replies, table headers,
and the "L" lamp tiles. Everything else tops out at 500. Messages cap
at 70 characters per line. Times and counts use tabular numerals.

## Shape

Small 8px, control 12px, panel 20px. Nested radii add up: composer
20px outer with 12px inner controls, dialog 20px with 12px inputs,
user bubble 20px. One line style: hairline borders. One shadow style:
the soft panel shadow on overlays and the gentle lift on the focused
composer. One icon set: lucide, 16px, 1.5 stroke. Texture: warm
paper, used everywhere and nowhere else.

## Space

Airy and slow. The welcome view is centred in a 44rem measure with
room around it. The rule sits 16px under the headline it belongs to,
and the subhead 16px under the rule. Spacing sits on the 4px grid.

## Movement personality

Calm and precise. Exactly one curve: cubic-bezier(0.22, 1, 0.36, 1).
Press 120ms, scale 0.97. Hover and color changes 140ms. Newest
message fade 220ms. Welcome and view entrances 300ms, exits 200ms.
Dialogs and drawers 300ms in, 200ms out. The welcome view arrives in
a short staged entrance: headline, then rule, then subhead, then the
three prompts one by one. Thinking dots stagger 0.2s over 1.2s and
live only while Leo is genuinely thinking, always paired with
"Thinking…" text. No looping motion except the thinking dots, no
transition-all, no hover scale, no bouncy springs, never width,
height, top, left, margins or large blurs. prefers-reduced-motion
turns the drift off and replaces movement with gentle fades.

## The Signature Moment

The lamplight rule under the welcome headline: a 32px amber rule with
a 12px span of lighter amber drifting along it once on mount, over
2000ms after a short 350ms pause, then settling into stillness. This
project has no landing hero surface, so the moment lives on the
welcome view. The staged entrance is the one smaller supporting
moment on that view. The composer carries the single solid amber
action.
