# Changelog

## 0.2.0 - 2026-11-26

### Bug fixes

- **design**: Run the theme reveal for its full duration and prove the motion setup (#32)
- **kit**: Render the kit page at its final height and name every toggle on the server (#35)
- **bff**: Keep the configured issuer and make the session store safe under concurrency (#33)
- **ui**: Show the button focus ring at once instead of fading it (#34)
- **i18n**: Keep the page text and document language in step after a language switch (#61)
- **feed**: Answer 404 for an unknown story and check the signed-in member journey (#64)
- **account**: Name the account menu button with the initials it shows (#69)

### Continuous integration

- Run the end-to-end tests in four shards (#38)
- Run workflows on self-hosted runners with draft PR gating (#52)
- Run the end-to-end tests in five shards (#54)
- Run light jobs and end-to-end shards on separate runner lanes (#57)

### Features

- **design**: Add the Depth v2 tokens, fonts, theme and motion preferences (#26)
- **kit**: Add the UI kit route and prototype fidelity checks (#27)
- **bff**: Add the server data layer, session store and feature availability (#28)
- **ui**: Add sparkline, area, bar, donut, heatmap and meter charts (#30)
- **ui**: Add data display, status and empty state components (#31)
- **ui**: Add action and form control components (#29)
- **ui**: Add dialog, sheet, menu, popover, tooltip and toast components (#36)
- **shell**: Add the app shell, navigation, system screens and route transitions (#39)
- **shell**: Add the command palette and keyboard shortcuts help (#43)
- **auth**: Add the landing page and sign-in screens (#44)
- **feed**: Add rankings, repository, compare, feed, digest and search screens (#45)
- **home**: Add the bento dashboard with drag, resize and saved layouts (#46)
- **account**: Add the member and account screens (#55)
- **admin**: Add the eight admin screens (#56)
- **pwa**: Make the app installable with an offline page (#50)
- **auth**: Sign in with GitHub through the BFF and show the live feed (#62)

### Maintenance

- **prototypes**: Add the selected Depth v2 design prototype (#23)
- **policy**: Sync the shared policy bundle for font licences (#24)
- **policy**: Sync the shared policy bundle for the 0BSD licence (#25)
- **api**: Sync the contract with backend develop (#53)

### Refactoring

- **e2e**: Keep visual tolerances in one file per area (#37)

### Tests

- Let the button transitions finish before measuring appended-item motion (#42)
- **admin**: Prove the admin area refuses signed-in members (#58)
- **motion**: Sample the layout animation on the test clock (#59)
## 0.1.0 - 2026-11-23

### Bug fixes

- Enforce SPDX expressions in package licence checks (#9)
- **release**: Format the generated changelog so Biome accepts it (#20)

### Features

- **frontend**: Scaffold the TanStack Start app and delivery checks (#1)

### Maintenance

- Initialize repository
- **api**: Sync the contract from the backend develop branch (#2)
- **policy**: Re-sync the policy bundle from the workspace (#10)
