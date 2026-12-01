# Leo design system

## Master

Leo is a personal chat assistant. Its interface follows a dusk desk: warm grey paper, one amber lamp of accent, nothing else competing for attention. The reply takes the full reading column. The history stays visible at the edge on desktop and opens as a drawer on smaller screens.

| Role | Light | Dark |
| --- | --- | --- |
| Ground and history | `#f6f2ea` | `#211c16` |
| Reading surface | `#fffdf8` | `#2a231b` |
| Raised surface | `#ece5d8` | `#372e22` |
| Ink | `#2c2620` | `#f2ebdf` |
| Secondary text | `#6f6355` | `#b3a58f` |
| Amber | `#9f4a06` | `#e3a94f` |
| Amber, filled buttons | `#7c3a05` | `#e5b160` |

Mix rules, scrims and selection fills from these tokens. Use amber for focus, the selected state, links and the primary action. Announce errors with text and a recovery action where one exists. Error text stays ink; no red ramp.

Use Source Sans 3 for interface and reading text. Reserve the system monospace token for code. The display headline ranges from 40 to 66 px at -0.02em tracking, body copy uses 16 px with a 1.6 line height, and detail uses 13 px. Use a 4 px spacing grid for controls and groups. Use 8 px for compact actions, 12 px for fields and controls, and 20 px for the composer, prompt bubbles and settings dialog. Match the composer shell at 20 px to its 12 px controls and 8 px inset. Use borders for structure and reserve elevation for overlays. Use Lucide with 1.5 px strokes for regular controls and 2 px for primary actions.

Motion answers a state change and nothing else, transform and opacity only, ease-out cubic-bezier(0.23, 1, 0.32, 1). The newest message fades in and slides 6 px up over 220 ms. The welcome screen fades in once over 240 ms. The settings dialog fades in from scale 0.98 over 200 ms. Side panels slide in from their own edge over 240 ms. Buttons press to scale 0.96 over 120 ms and hover crossfades over 140 ms. Streaming and loading states are plain status text, no spinner. Respect prefers-reduced-motion: all motion off, content stays visible.

Keep button labels stable and announce feedback separately. Use native buttons, inputs, radios, select and modal dialogs. Keep focus immediate: one 2 px solid amber ring with a 2 px offset on :focus-visible, no second ring from a utility. Escape closes an overlay or cancels inline rename when the field has focus. Use 40 px minimum button height, 44 px on touch layouts. Disable optional movement under reduced motion.

## Screen overrides

- Chat uses a centred column capped at 44 rem inside a shell capped at 96 rem. Put the composer below the scrolling transcript. Put the empty-state headline and suggestion actions on the same left edge as the transcript.
- History is 18 rem on desktop. Below 1024 px it opens on the left as a dialog. Keep search above the history and preferences below it. Keep rename and delete visible on touch layouts.
- Settings uses a centred dialog with native radio groups for tone, model and theme. Save changes to name, tone and model with the form. Theme applies on selection.
- Memory opens from the right, with a scrollable fact list and a separate add form.
- Composer groups attachments, dictation and the native model picker on the left. Send and Stop share a position on the right. Keep copy beside the reply it acts on.
