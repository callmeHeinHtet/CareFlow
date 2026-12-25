# CareFlow component guide

Use the shared properties in [globals.css](../src/app/globals.css). The [design brief](../DESIGN.md) describes the station sequence and demo boundaries.

## Color and type

- Navy ink and muted slate text sit on white or a pale blue background. Cobalt marks primary actions and the active workspace. Mint indicates progress or completion.
- Reserve amber and red for attention, critical priority and allergies. Pair every status color with a label.
- Use Instrument Sans for headings, controls and records. Use JetBrains Mono for station numbers, times, verification codes and amounts.

## Layout and behavior

- The navy header holds search, identity and four destinations. Overview, Patients and Queue stay visible. More groups the other workspaces by task. At 960px and below, the same navigation moves to the bottom of the screen.
- Show the interactive clinic tour only at sign-in. Keep account verification focused on the form.
- Use consistent rows for visits, patient records and arrivals. Show priority in text. Put critical and urgent visits first in worklists and flag them on the overview. Keep pending prescriptions beside stock levels on wide screens.
- Keep actions in reach at the bottom of record drawers and clinical forms. Preserve visible keyboard focus, 44px touch targets and reduced motion.
- Staff choose priority and make clinical decisions. Use fictional data throughout.
