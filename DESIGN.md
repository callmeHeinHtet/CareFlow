# CareFlow

CareFlow follows one outpatient visit through six stations. The sign-in map shows the order of the stations. Keep the 3D clinic on the sign-in page only. Staff land on active visits, with critical and urgent patients first.

## Staff access

- Keep the work email, verification and recovery steps on a single staff badge. On phones the form comes first.
- The public clinic tour is a code-built Three.js scene. It contains no patient records or external artwork. Keep the six station buttons usable with a keyboard and without WebGL.
- Camera movement follows a selection. Render on demand and respect reduced motion.

## Workstation

- Give the most space to the current visit list or task. Keep the stage and priority visible as text.
- Search all patient files and visits by name, medical record number, queue number, phone or department. Let staff open a single match directly. Keep the next permitted action beside the patient name and preserve 44px touch targets on phones.
- Show the selected patient's actual visit details. Never fabricate appointment history, staff activity, shift times or alerts.
- Preserve the fictional data notice, staff permissions, invitation requirement and MFA.

See [the component guide](design-system/MASTER.md) for colors, type and layout.
