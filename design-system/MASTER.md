# CareFlow component guide

Use the shared properties in [globals.css](../src/app/globals.css). The [design brief](../DESIGN.md) describes the station sequence and demo boundaries.

## Color and type

- Use navy for the navigation bar, white for records and light gray for the page. Cobalt marks the main action, selected filters and keyboard focus. Mint shows capacity in use.
- Reserve amber and red for attention, critical priority and allergies. Pair every status color with a label.
- Use Instrument Sans for headings, controls and records. Set queue numbers with `.queue-id`. Use JetBrains Mono for station numbers, times, verification codes and amounts.

## Layout and behavior

- The navy header holds search, identity and four destinations. Overview, Patients and Queue stay visible. More groups the other workspaces by task. At 960px and below, the same navigation moves to the bottom of the screen.
- Show the interactive clinic tour only at sign-in. Keep account verification focused on the form.
- Use consistent rows for visits, patient records and arrivals. Show priority in text. Put critical and urgent visits first in worklists and flag them on the overview. Keep pending prescriptions beside stock levels on wide screens.
- Keep actions in reach at the bottom of record drawers and clinical forms. Show save errors below the patient identity inside the form. Preserve visible keyboard focus, 44px touch targets and reduced motion.
- Use the main chart to compare visits by stage. Show priority counts beside their share of active visits and reserve alert colors for nonzero counts.
- Staff choose priority and make clinical decisions. Use fictional data throughout.
