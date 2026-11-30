# Leo design system

## Master

Leo is a personal chat assistant. Its interface follows a reading room layout. The reply takes the full reading column. The history stays visible at the edge on desktop and opens as a drawer on smaller screens.

| Role | Light | Dark |
| --- | --- | --- |
| Ground and history | `#f7f8f8` | `#1b2023` |
| Reading surface | `#ffffff` | `#22282c` |
| Raised surface | `#eef0f1` | `#292f33` |
| Ink | `#202528` | `#eef1f2` |
| Secondary text | `#555f64` | `#aeb8bd` |
| Green | `#1f604b` | `#92d2b7` |

Mix rules, scrims and selection fills from these tokens. Use green for focus, the selected state, links and the primary action. Announce errors with text and a recovery action where one exists.

Use Sora for interface and reading text. Reserve the system monospace token for code. The display headline ranges from 40 to 66 px, body copy uses 16 px with a 1.6 line height, and detail uses 13 px. Use a 4 px spacing grid for controls and groups. Use 8 px for compact actions, 12 px for fields and controls, and 20 px for the composer, prompt bubbles and settings dialog. Match the composer shell at 20 px to its 12 px controls and 8 px inset. Use borders for structure and reserve elevation for overlays. Use Lucide with 1.5 px strokes for regular controls and 2 px for primary actions.

Keep button labels stable and announce feedback separately. Use native buttons, inputs, radios, select and modal dialogs. Keep focus immediate. Escape closes an overlay or cancels inline rename when the field has focus. Use 40 px minimum button height, 44 px on touch layouts. Disable optional movement under reduced motion.

## Screen overrides

- Chat uses a centred column capped at 44 rem inside a shell capped at 96 rem. Put the composer below the scrolling transcript. Put the empty-state headline and suggestion actions on the same left edge as the transcript.
- History is 18 rem on desktop. Below 1024 px it opens on the left as a dialog. Keep search above the history and preferences below it. Keep rename and delete visible on touch layouts.
- Settings uses a centred dialog with native radio groups for tone, model and theme. Save changes to name, tone and model with the form. Theme applies on selection.
- Memory opens from the right, with a scrollable fact list and a separate add form.
- Composer groups attachments, dictation and the native model picker on the left. Send and Stop share a position on the right. Keep copy beside the reply it acts on.
