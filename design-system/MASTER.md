# CareFlow component guide

Use the shared properties in [globals.css](../src/app/globals.css). The [design brief](../DESIGN.md) describes the station sequence and demo boundaries.

## Color and type

- Navy ink and muted slate text sit on white or a pale blue background. Cobalt marks primary actions and the active workspace. Mint indicates progress or completion.
- Reserve amber and red for attention, critical priority and allergies. Pair every status color with a label.
- Use Instrument Sans for headings, controls and records. Use JetBrains Mono for station numbers, times, verification codes and amounts.

## Layout and behavior

- The navy header holds search, identity and eight workspace tabs. More opens the remaining six. At 1080px and below all workspaces move into a navigation drawer.
- The clinic map labels each station with its visit count. Selecting one filters the clipboard next to it or below it on narrow screens.
- Use labeled folders for patient records, the numbered display for the queue and clinical charts for triage and consultation. Pharmacy staff see prescriptions alongside stock and reorder levels.
- Keep actions in reach at the bottom of record drawers and clinical forms. Preserve visible keyboard focus, 44px touch targets and reduced motion.
- Staff choose priority and make clinical decisions. Use fictional data throughout.
