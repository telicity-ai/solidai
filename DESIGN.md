---
name: solidual
description: Neutral, hairline-drawn agent UI for Solid 2 where color appears only when it means something.
colors:
  canvas: "#ffffff"
  canvas-dark: "#0c0c0e"
  wall: "#f5f5f6"
  wall-dark: "#121215"
  card: "#ffffff"
  card-dark: "#19191d"
  fill: "#f3f3f5"
  fill-dark: "#242429"
  fill-strong: "#e9e9ec"
  fill-strong-dark: "#2e2e34"
  ink: "#111114"
  ink-dark: "#f2f2f4"
  ink-hover: "#33333a"
  ink-hover-dark: "#d6d6db"
  ink-muted: "#62626b"
  ink-muted-dark: "#a2a2ac"
  hairline: "rgb(17 17 20 / 0.09)"
  hairline-dark: "rgb(255 255 255 / 0.1)"
  your-turn: "#c2410c"
  your-turn-dark: "#ff9a5c"
  your-turn-tint: "#fff3ea"
  your-turn-tint-dark: "#33211a"
  failure: "#c01c28"
  failure-dark: "#ff8088"
  failure-tint: "#fdeeef"
  failure-tint-dark: "#351c20"
  added: "#0a6640"
  added-dark: "#7fd6ab"
  added-tint: "#e9f7ef"
  added-tint-dark: "#16291f"
typography:
  display:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(36px, 4.6vw, 56px)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(27px, 3vw, 38px)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.035em"
  page-title:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  section-title:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.01em"
  lede:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "Geist, system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "20px"
  code:
    fontFamily: "Geist Mono, ui-monospace, Menlo, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
rounded:
  badge: "10px"
  option: "11px"
  row: "12px"
  segment: "15px"
  control: "16px"
  bubble: "18px"
  card: "20px"
  control-lg: "20px"
  command: "22px"
  frame: "24px"
spacing:
  row: "8px"
  trace: "10px"
  stack: "12px"
  card: "16px"
  wall: "20px"
  page: "24px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.control}"
    padding: "0 13px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  button-primary-lg:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    rounded: "{rounded.control-lg}"
    padding: "0 18px"
    height: "40px"
  button-outline:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 13px"
    height: "32px"
  button-outline-hover:
    backgroundColor: "{colors.fill}"
  button-soft:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 13px"
    height: "32px"
  button-soft-hover:
    backgroundColor: "{colors.fill-strong}"
  icon-button:
    backgroundColor: "{colors.fill}"
    rounded: "{rounded.control}"
    size: "32px"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  badge:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.badge}"
    padding: "0 8px"
  badge-waiting:
    backgroundColor: "{colors.your-turn-tint}"
    textColor: "{colors.your-turn}"
  badge-failed:
    backgroundColor: "{colors.failure-tint}"
    textColor: "{colors.failure}"
  option:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.option}"
    padding: "0 12px"
    height: "36px"
  option-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
  message-bubble:
    backgroundColor: "{colors.fill}"
    rounded: "{rounded.bubble}"
    padding: "8px 14px"
---

# Design System: solidual

## Overview

**Creative North Star: "The Living Run"**

The interface is one agent run you can watch, interrupt and answer. Working components carry the page, so the frame around them stays familiar: white cards on a pale neutral wall, hairline rings, near-black actions, and Geist throughout. Nothing decorative competes with the state of the work.

Color is information. Neutral covers everything that is going well, orange marks the moment a person must answer, red marks failure, and green appears only on added code. A screen with no color is a screen that needs nothing from you.

Light and dark are equal. Every color token is a `light-dark()` pair that follows the system setting, and `data-theme` on the root can force either one.

**Key Characteristics:**
- Neutral white and gray surfaces with hairline rings.
- One near-black action color that inverts in dark mode.
- Orange, red and green reserved for meaning.
- Six shared states, each with its own icon and plain words.
- Pill controls inside 20px cards inside 24px frames.
- Short motion that explains a change of state.

## Colors

A cool-leaning neutral scale with three signal colors. Values below are light, then dark; `-dark` tokens in the frontmatter hold the second half of each pair.

### Primary
- **Ink** (#111114 / #f2f2f4, `--fg`): text, primary buttons, selected options, focus outlines, and the current bar on a timeline. Text on it uses the canvas color. Buttons hover to #33333a / #d6d6db.

### Secondary
- **Your Turn** (#c2410c / #ff9a5c, `--wait`): the waiting icon, the ring on a live request, the waiting badge and the waiting bar on a timeline. Its tint (#fff3ea / #33211a, `--waitbg`) backs the badge.

### Tertiary
- **Failure** (#c01c28 / #ff8088, `--bad`): failed steps, failing terminal lines, failed bars and badges, and removed diff lines. Its tint (#fdeeef / #351c20, `--badbg`) backs badges and removed lines.
- **Added** (#0a6640 / #7fd6ab, `--add`): added diff lines, on their tint (#e9f7ef / #16291f, `--addbg`).

### Neutral
- **Canvas** (#ffffff / #0c0c0e, `--bg`): the page and the header.
- **Wall** (#f5f5f6 / #121215, `--wall`): the band behind live components, preview stages and block sidebars.
- **Card** (#ffffff / #19191d, `--card`): anything that sits on the wall, plus dialogs and outline buttons.
- **Fill** (#f3f3f5 / #242429, `--fill`): soft buttons, options, message bubbles, inline commands and the current sidebar row.
- **Fill Strong** (#e9e9ec / #2e2e34, `--fill2`): meter and timeline tracks, avatars, segmented controls on the wall, and hover on Fill.
- **Muted Ink** (#62626b / #a2a2ac, `--mut`): secondary text, finished trace lines and quiet icons.
- **Hairline** (`rgb(17 17 20 / 0.09)` / `rgb(255 255 255 / 0.1)`, `--ring`): rings, dividers and nesting lines.

### Named Rules
**The Your Turn Rule.** Orange means a person must answer. If nobody has to act, it is not orange.

**The Failure Rule.** Red means something failed or a line was removed. Deny, Stop and other cautious actions stay neutral.

**The Added Lines Rule.** Green belongs to added lines in a diff. Done is a neutral check, never green.

## Typography

**Display Font:** Geist (with system-ui, -apple-system, sans-serif)
**Body Font:** Geist (with system-ui, -apple-system, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, Menlo, monospace)

One sans does all the reading work. Size and tight tracking make headings; weights stay at 400, 500 and 600. Mono is only for things a machine reads: commands, code, file headers, state keys and terminal output.

### Hierarchy
- **Display** (600, `clamp(36px, 4.6vw, 56px)`, 1.05, -0.04em): the home headline, balanced over as few lines as possible.
- **Headline** (600, `clamp(27px, 3vw, 38px)`, 1.12, -0.035em): home section headings.
- **Page title** (600, 36px, 1.05, -0.035em): component and docs pages, which use a fixed size.
- **Section title** (600, 22px, 1.12, -0.025em): headings inside those pages.
- **Title** (600, 16px, 1.5, -0.01em): panel and group headings.
- **Lede** (400, 18px, 1.5): one muted line under a title; 17px and at most 62ch on docs pages.
- **Body** (400, 16px, 1.5): default page text.
- **UI** (400, 14px, 20px): everything inside a component. Weight 500 marks the question or name.
- **Label** (500, 12px, 20px): badges and keyboard hints.
- **Code** (400, 13px, 20px): commands and terminal lines; 22px line height for diffs and source.

### Named Rules
**The Shimmer Size Rule.** The running shimmer is only for 14px trace text. At display size the words stay solid and only the icon turns.

**The Steady Numbers Rule.** Times, costs and counts use tabular figures so a ticking value never moves its neighbors.

## Layout

Content sits in a 1240px container with 24px side padding, 16px on phones. Home sections breathe at `clamp(72px, 9vw, 120px)` top and bottom; inside components the rhythm is tight: 8px in a row, 10px between trace lines, 12px between card parts, 16px card padding and 20px between cards.

- **Component wall:** three equal columns with a 20px gap. Two columns at 1020px and below, with the third column spanning the full width; one column at 680px and below. On phones the chat and the approval come first.
- **Docs shell:** a 200px sticky sidebar, a 56px gap and one content column. At 860px and below the sidebar becomes a horizontal strip with a faded edge.
- **Gallery:** auto-filled columns of at least 290px, with 224px previews.
- **Blocks:** full screens inside one frame. They respond to their own width through container queries at 980px, 860px, 680px and 560px, so they work at any size a project gives them.
- **Header:** 60px tall and sticky.

## Elevation & Depth

Depth is mostly tonal: canvas, wall, card, fill. A hairline ring draws each edge, and a faint shadow separates cards from the wall in light mode. In dark mode the shadows turn transparent and tone does the work.

### Shadow Vocabulary
- **Card** (`0 0 0 1px var(--ring), 0 1px 2px light-dark(rgb(17 17 20/.04),transparent), 0 6px 16px -8px light-dark(rgb(17 17 20/.1),transparent)`): cards, app frames and code blocks.
- **Control** (`0 0 0 1px var(--ring), 0 1px 2px light-dark(rgb(17 17 20/.05),transparent)`): outline buttons.
- **Live request** (`0 0 0 1.5px var(--wait), 0 8px 20px -10px light-dark(rgb(194 65 12/.35),transparent)`): a card that is waiting for an answer.
- **Input focus** (`0 0 0 1px var(--fg), 0 0 0 4px var(--ring)`): the prompt input while focused.
- **Dialog** (card shadow plus `0 24px 60px -20px rgb(0 0 0/.35)`): the search dialog, over a 32% black backdrop.

### Named Rules
**The One Ring Rule.** Edges are 1px rings in the hairline color. Only a live request gets a heavier, colored ring, and it loses it the moment the person answers.

## Shapes

Controls are full pills: the radius is half the height (32px buttons at 16px, 40px buttons at 20px). Containers are rounded rectangles that grow with their role: options 11px, session rows 12px, bubbles 18px, cards 20px, the search dialog 22px, frames and stages 24px. Dividers are 1px hairlines, and nested steps hang from a single 1px line under the parent icon.

Icons are 16px outlines on a 24-unit grid with a 1.9 stroke, round caps and round joins, drawn in the current text color. The home state list uses them at 24px.

## Components

### Buttons
Compact pills that react to the press.
- **Shape:** 32px tall, 16px radius, 13px side padding, 14px at weight 500. The large size is 40px tall with 18px padding and 15px text. An invisible 6px extension above and below gives 32px buttons a 44px touch height.
- **Primary:** ink with canvas text. The answer that moves the run forward.
- **Outline:** card color with a hairline ring. The other answer, such as Deny.
- **Soft:** fill color with ink text. Settings and undo.
- **Ghost:** no background until hover. Quiet actions such as Restart.
- **Icon button:** a 32px circle in fill; ink when it sends.
- **States:** hover changes background only. Press scales to .97. Focus shows a 2px ink outline with a 2px offset. Disabled drops to 40% opacity (35% for icon buttons).

### States and trace lines
The line every step is built on: a 16px icon, a short sentence and an optional 13px detail.

| State | Icon | Treatment |
|---|---|---|
| `queued` | dashed circle | softer muted text (#6a6a74 / #92929c) |
| `running` | open arc, turning | muted text with a shimmer |
| `waiting` | circle with pause bars | ink text, orange icon |
| `done` | circle with a check | muted text |
| `failed` | circle with a cross | red icon and text |
| `stopped` | circle with a square | muted text |

**The Six States Rule.** Every component uses these six states, these icons and nothing else. The words always say the state too; color and icon never carry it alone.

### Approval
The signature component. It asks one question, shows the exact command in a mono block, and offers Deny (outline) then Approve (primary).
- **Waiting:** the live request ring appears over 250ms.
- **Answered:** the ring goes away and the same card shows Running, Done or Stopped. Denial states that nothing was changed and offers Ask again.

**The Same Size Rule.** An approval keeps its size when it changes state. Both faces share one grid cell and cross-fade, so nothing around the card moves.

### Question
Full-width options (at least 36px tall, 11px radius, fill color) with an icon. The chosen option inverts to ink; the rest fade to 50% opacity.

### Badges
12px text in a 20px pill. Neutral by default; orange tint for a request, red tint for a failure.

### Cards
White, 20px radius, 16px padding, card shadow. Code and nested previews inside use fill or wall color with a smaller radius, without another shadow.

### Inputs
The prompt input is a card, with a borderless 14px textarea (16px on touch, so the page does not zoom) and its controls in a row below. Focus draws an ink ring around the whole card. Send stays disabled while the text is empty.

### Segmented control
A fill-colored pill track with 3px padding. The selected item is a card-colored pill with a hairline ring. On the wall the track uses Fill Strong so it stays visible.

### Navigation
15px muted links that turn ink when hovered or current, beside a pill search button with a keyboard hint. Sidebar rows are 14px; the current row gets a fill background.

### Diff
13px mono lines running edge to edge in the card. Added lines are green on their tint and removed lines are red on theirs. Counts such as +18 -4 stay muted.

### Meters and timelines
An 8px meter and 20px timeline bars on neutral tracks. Meter segments use ink and grays; on a timeline, ink marks the current bar, orange a wait and red a failure.

### Motion
Movement explains what just changed, then stops.
- **Curve:** `cubic-bezier(.23,1,.32,1)` for anything that moves. Plain `ease` at 150ms for color and background fades.
- **Press:** scale to .97 over 160ms.
- **Swap:** 200ms cross-fade with a .98 scale and a 2px blur on the hidden face.
- **Enter:** 300ms fade with a 4px rise.
- **Running:** the icon turns every .8s and the text shimmers every 1.8s, both linear. These are the only loops.

**The 300ms Rule.** No transition runs longer than 300ms. Only the running icon and shimmer loop.

**The Quiet Motion Rule.** With reduced motion, the running icon and shimmer stop, running text turns solid ink, press scale, swap blur and entry movement go away, and streamed text appears at once. Opacity fades stay.

**The Fine Pointer Rule.** Hover styles apply only under `(hover:hover) and (pointer:fine)`, and change color only.

## Do's and Don'ts

### Do:
- **Do** use orange (#c2410c / #ff9a5c) only when a person must answer.
- **Do** pair every state with its shared icon and plain words.
- **Do** define each color as a `light-dark()` pair and check both themes.
- **Do** keep a card the same size when its state changes, by stacking both faces in one grid cell.
- **Do** write UI copy in short, plain English with sentence case: "Run the migration on staging?", "You approved", "Nothing was changed".
- **Do** name the action on a button: Approve, Deny, Ask again, Undo.
- **Do** say when tasks, prices and times are sample data.
- **Do** keep 32px controls reachable with a 44px touch height.

### Don't:
- **Don't** use red for Deny or Stop; red is for failure and removed lines.
- **Don't** use green for done or success; green is for added lines in a diff.
- **Don't** put the running shimmer on text larger than 14px trace text.
- **Don't** add a seventh state or a second icon for an existing one.
- **Don't** run a transition longer than 300ms, or scale anything on hover.
- **Don't** let hover styles reach touch devices.
- **Don't** set prose in Geist Mono; keep it for commands, code and state keys.
