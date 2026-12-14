# The design system on 13 December 2026

## Decisions

- Three interface folders: `src/design-system` (primitives and tokens), `src/composites` (shared assemblies) and `src/pages/<page>/components` (parts of one page).
- Styles are CSS modules. Every colour, size, space, radius and time is a token in `src/design-system/tokens.css` (98 tokens). Stylelint refuses a raw value.
- The font is Bricolage Grotesque, loaded only by the design system.
- The design system draws its own controls with a role and a label. It does not use a native fieldset, meter or radio input, because they cannot take the tokens.
- Storybook shows a page part on the whole screen and gives a primitive or a composite room around it. One decorator in `.storybook/preview.ts` decides this from the story title.
- No orange or amber accent, no tinted cards, no divider lines.

## Primitives

Button, Choice, DayRibbon, Dock, GradientRibbon, LedStrip, LineSlider, PowerButton, Pressable, Row, Scope, SearchField, Sheet, Slider, Stack, Stepper, Switch, Text, TextField.

## Composites

EventRow, LookKey, MotionSlider, MoverChip, PaletteBar, PaletteChip, SceneChip, SizeMeter, StripRow, TargetBar, Toast.

## Parts of the home page

Stage, LooksPanel, TunePanel, DayPanel, Build (with its layer and mix parts), Colours, the sheets and the Setup sheets.

Every one of these has a story file with its states. The accessibility check of Storybook runs on every story and fails the gate on a finding.

## Open points

- The Scenes row is a pressable that reports `aria-pressed="false"`. It opens a sheet, so it must not report a pressed state.
- When two lights of a room play different looks, both look keys show as pressed.
