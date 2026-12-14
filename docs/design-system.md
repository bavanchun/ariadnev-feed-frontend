# Design system

How the approved design (the prototype in `prototypes/depth-v2/`) becomes product code, and how the product is kept equal to it. Commands and setup are in the [README](../README.md).

## Where design values live

- Every design value is a token in `src/styles/tokens.css`. `tests/unit/tokens.test.ts` keeps that file equal to the prototype's `tokens.css`, so a token changes in the prototype first.
- `src/styles/theme.css` maps the tokens into Tailwind (`@theme inline`) and declares the small shared utilities over tokens (`shadow-inset-highlight`, `t-ui`, `t-sm`, `t-label`, `t-repo`). Tailwind's stock palette, radii and shadows do not exist in this build.
- A length that the prototype's own CSS hard-codes, rather than takes from a token, may appear only in a plain CSS file next to the component or kit section that uses it (`src/features/kit/kit.css` for the kit), copied as the prototype has it, with a comment naming the prototype file and selector. Colours, shadows, radii, durations and easings always come from tokens. Class strings never use an arbitrary value other than a token reference.
- `color-mix()` is allowed in `src/` when every colour argument is a `var(--token)` or `transparent` (percentages and the `in <space>` keyword may accompany them), because a mix of tokens adds no colour of its own. A literal colour, inside a mix or outside one, still fails `tests/unit/no-raw-colours.test.ts`.

## Component layer

- Components are owned: Base UI primitives underneath, styled with tokens only. No pre-styled component library and no generated theme enters the repository.
- `src/components/ui/actions/button-variants.ts` is the one style recipe for buttons (`primary`, `secondary`, `ghost`, `danger`; sizes `sm`, `md`, `lg`). `Button` and the buttons inside dialogs and menus all use it.
- `src/components/icon/` holds `<Icon name size title>`. Names are the prototype's names (the `IconName` union), each drawn at stroke 1.75 with round caps and joins and marked `data-icon="<name>"`. Most names map to a Lucide glyph. `brand-marks.tsx` holds the GitHub, Google and dot marks, and `owned/redrawn-icons.tsx` holds the glyphs whose Lucide drawing reads differently from the prototype's, redrawn on the prototype's own paths. `tests/unit/icon-names.test.ts` fails when the names drift from the prototype's list.

## Motion spec

Motion shows state and never decorates. Movement uses `transform` and `opacity`; colour, border and shadow may cross-fade. CSS transitions handle hover, press and simple state; Motion handles layout, presence and gestures; the View Transitions API handles route changes and the theme reveal. Durations and easings come only from the tokens (`--dur-1` 120 ms, `--dur-2` 200 ms, `--dur-3` 320 ms, `--dur-4` 520 ms; `--ease-out`, `--ease-in`, `--ease-in-out`, `--ease-spring`); code reads them through `src/lib/motion/tokens.ts`.

| What                                                   | Animates                                                                                              | Duration and easing                                  |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Hover on any interactive surface                       | background, border or text colour                                                                     | `--dur-1` ease-out                                   |
| Press on buttons, icon buttons, chips, segmented items | scale 0.97 while pressed                                                                              | `--dur-1` ease-out                                   |
| Press on cards, list rows, bento tiles                 | scale 0.985 and `--overlay-press`                                                                     | `--dur-1` ease-out                                   |
| Switch knob                                            | translateX                                                                                            | `--dur-2` ease-spring                                |
| Segmented and tabs indicator                           | shared layout (`layoutId`) slide                                                                      | `--dur-2` ease-out                                   |
| Menu, popover, tooltip open                            | opacity and 4 px rise from the anchor side                                                            | in `--dur-2` ease-out, out `--dur-1` ease-in         |
| Dialog                                                 | backdrop opacity; panel opacity and scale 0.98 to 1                                                   | in `--dur-3` ease-out, out `--dur-2` ease-in         |
| Sheet and drawer                                       | translateY from the edge; follows the finger on swipe                                                 | `--dur-3` ease-out                                   |
| Toast                                                  | enter 8 px rise and fade; stack reflow; swipe dismiss                                                 | in `--dur-3`, reflow `--dur-2`, out `--dur-2`        |
| Copy action                                            | icon swaps to check with a small spring; reverts after 1.6 s                                          | `--dur-2` ease-spring                                |
| Route change                                           | old view fades and lifts 4 px, new view fades in from 8 px below (`av-main`)                          | out `--dur-2` ease-in, in `--dur-3` ease-out         |
| List to detail (feed item, repo card)                  | shared-element morph of the title and card via `view-transition-name`                                 | `--dur-3` ease-out                                   |
| Theme toggle                                           | circular clip-path reveal from the toggle                                                             | `--dur-4` ease-in-out                                |
| Sidebar collapse to rail                               | width change by transform of the label column and opacity                                             | `--dur-3` ease-out                                   |
| Items appended by "load more"                          | fade and 8 px rise, 30 ms stagger, at most 6 items staggered                                          | `--dur-3` ease-out                                   |
| Stat value changed live                                | count-up                                                                                              | `--dur-4` ease-out                                   |
| Chart entrance (first time in view)                    | line draw by stroke offset, bars grow from the baseline, donut sweep                                  | `--dur-4` ease-out                                   |
| Chart crosshair                                        | follows the pointer or arrow keys                                                                     | none                                                 |
| Bento edit mode                                        | handles and remove buttons fade in                                                                    | `--dur-2` ease-out                                   |
| Bento drag                                             | lifted tile scale 1.02 with `--shadow-3`; neighbours reflow with layout animation; drop settles       | lift `--dur-1`, reflow and settle `--dur-3` ease-out |
| Bento resize and remove                                | span change through layout animation; removed tile fades and scales to 0.96                           | `--dur-3`, `--dur-2`                                 |
| Live indicator tick                                    | one ripple                                                                                            | `--dur-4` ease-out                                   |
| Waiting                                                | skeleton shimmer 1.4 s, spinner 700 ms, indeterminate bar 1.3 s                                       | loops, only while waiting                            |
| Skeleton to content                                    | content fades in where the skeleton was; the skeleton has the content's final size, so nothing shifts | `--dur-2` ease-out                                   |
| Top bar over scrolled content                          | hairline (`--glass-line`) and shadow fade in once content sits under the bar                          | `--dur-2` ease-out                                   |

Never animated: anything on the first server-rendered paint; focus rings; error and validation messages; width, height, top or left directly; page scroll position; parallax, cursor-following effects, gradient shifts, decorative loops, and hover movement of surfaces larger than a card.

Under reduced motion (`prefers-reduced-motion: reduce` or `data-motion="reduce"`) every duration token collapses to 0.01 ms, view transitions are skipped, loops stop and show a static state. The `reduced-motion` Playwright project checks it. `expectSpecMotion(locator, action)` in `tests/e2e/support/motion.ts` checks the spec with motion on: it reads `getAnimations()` while the action runs and fails when a property outside `transform`, `opacity`, `clip-path`, colours, `box-shadow` and `border-color` moves, or a duration is not one of the four tokens (waiting loops are passed in as exceptions).

## Fidelity process

Each comparison opens the same region of the prototype and of the product in one Playwright run, under the same viewport, theme and locale, and diffs the screenshots with `pixelmatch`. Nothing is committed as a baseline. The prototype's fonts are answered from the same Fontsource files the product serves, its control strip and fixed shell are hidden, and animations are disabled.

A comparison (`compareWithPrototype` in `tests/e2e/support/compare.ts`) fails on any of three checks:

1. the overall mismatch ratio is over the target's tolerance in `tests/e2e/visual/tolerances.ts`;
2. a 32 px cell of the region is more than 25 % mismatched (a wrong small control barely moves the ratio, but it fills a cell);
3. a listed element pair differs: the prototype and product selectors of each pair must have boxes within 1 px of each other, relative to the region, and equal computed `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `color`, `background-color`, `border-radius`, `padding` and `gap`.

To add a comparison, add the product screen or kit section, then a spec that calls `compareWithPrototype` with the region selector (present on both sides), the target name and the geometry pairs for every distinct control, row, card and frame in it. Icon boxes are masked on both sides (`[data-icon]` in the product, `svg.icon` in the prototype) because Lucide's drawing differs from the prototype's; only the `kit-icons` target turns the mask off. Any other mask needs a reason string in the spec; a mask with `hide: true` removes text that differs between the sides (such as each side's own helper names) from both pages.

Tolerances start at 0.5 % for every target and 1.5 % for the icon grid. Raising a value needs the project lead's approval in the pull request. A section must not raise its value to hide icon differences. `axe` runs on the whole kit in both themes with WCAG 2.2 A and AA tags and no rule disabled.

The live account routes (`tests/e2e/signed-in/account.visual.spec.ts`) are checked by geometry only, with no screenshot. On a live route the page header holds data: the prototype shows its sample member (a collection's name and description, a count of saved repositories, unread notifications), while the product shows the signed-in person or the designed unavailable state of a screen whose API does not exist yet. The header's height, the widths of the title and lead, the header actions and the account strip's tab widths therefore differ on purpose, and a screenshot of the header differs by 20 to 50 % even when the frame is right; no tolerance can separate layout from data there. The check instead compares what the data cannot change: the content column (width, gutters, padding), the account strip's place and the height of its tabs, and where the header, its text column, the breadcrumbs, the title and the lead start, with the same computed type, colour, padding and gap. A geometry pair may name only the box edges its layout fixes (`box` in `tests/e2e/support/geometry.ts`). Each route states whether the design gives it the account strip and breadcrumbs; where it gives neither, the pair is an absence check (`absent`), and neither side may show the element. The populated account screens, every pixel included, stay compared in the default suite (`tests/e2e/account/account-screens.visual.spec.ts`).

## Design guardrails

- No new visual idea: no colour, gradient, shadow, radius, font size, spacing value, icon or illustration that the prototype does not have. A need for one is reported to the project lead, not invented.
- Values come from tokens. No colour literal outside `tokens.css` (raw-colour test) and no Tailwind arbitrary value unless it reads a token, such as `w-[var(--sidebar-w)]` (arbitrary-value test, phase 4). Tailwind's stock palette, radii and shadows do not exist in this build.
- Copy comes from the prototype's catalogues in both languages. New copy is needed only for the unavailable, error and offline states; it is plain, specific to the feature, promises no date, and the Vietnamese is written as Vietnamese, not translated word for word. No filler text, no emoji, no exclamation marks the prototype does not use.
- Motion follows the motion spec above. Anything not in the table does not move.
- Components are owned and built on Base UI; no pre-styled component library and no generated shadcn theme enters the repo.

## Adding a kit section

Add a file to `src/features/kit/sections/` that exports `kitSection` with `id`, `order`, `titleKey`, optional `descKey` and a `Section` component. The route collects the files with a glob and sorts them by `order`, so nothing else changes. Strings go in `src/i18n/messages/kit/` in both languages. Sample data goes in `src/features/kit/fixtures/` and is documentation only. The section is rendered as `<section id="kit-<id>" aria-labelledby="kit-h-<id>">`, the same element the prototype's kit has, so a comparison can clip the same region on both sides.
