---
sidebar_position: 150
---

# Redesigning the editor screen

Scope reading: the repo has nothing called a "dashboard". This plans the whole main screen at `/`
(`packages/strudel-editor/src/editor/StrudelEditor.vue`, 1048 lines): the toolbar, the code and
node canvas, the timeline, and the right-hand drawer. Planned from main after PR 136.

## What is there today

- One grid: a code section (toolbar header, code or flow canvas, timeline) and one drawer on the right, 18 to 26rem wide, that stacks below the editor under 900px.
- The toolbar is nine icon-only buttons (Songs, MIDI, Instrument, Synth, Compose, Console, Settings, Functions, Hints) plus a code/flow toggle. Each opens the same single drawer; only one panel at a time.
- Tab bodies are large: BassTab 1114 lines, InstrumentsTab 413, PatternLibrary 431, StrudelTimeline 922.
- Tokens are a small neutral set in `styles/tokens.css`; Export and Import sit inside other panels rather than at the top level.

## Problems to fix (my read, confirm or correct)

1. Nine unlabelled icons: nothing says which are for making music, which are for getting data in or out, and which are setup.
2. One drawer means you cannot watch the Console or Hints while using Songs, and the canvas shrinks whenever it opens.
3. The timeline is the transport (play, stop, loop, volume) as well as the arrangement, so it is tall and the controls move with it.
4. Phone layout stacks the drawer under a 70dvh editor, which hides the canvas whenever a panel is open.
5. Panels are very uneven in size, so some tabs (Bass) are their own app inside a drawer.

## Proposed structure

1. **Top bar, always visible**: transport (play, pause, stop, skip, loop, volume, tempo) moves here from the timeline, plus song name and Export. The timeline becomes arrangement only, so it can collapse.
2. **Left rail, grouped and labelled**: Create (Songs, Compose, Instrument, Synth, MIDI), Shape (Functions, Hints), Output (Export, Import), System (Console, Settings). Icon plus label on wide screens, icon only when narrow.
3. **Main area**: code/flow stays, but the toggle becomes a segmented control "Code | Flow | Split".
4. **Side panel**: keep one panel, but make it pinnable and resizable; Console and Hints can dock to a bottom strip so they can sit open next to a panel.
5. **Timeline**: collapsible bottom dock with a mini mode (playhead and lane mute/solo only).
6. **Phone**: bottom tab bar for the rail, panels as full-height sheets over the canvas instead of stacking.
7. **Tokens**: extend `tokens.css` with a surface scale (canvas, panel, raised), one accent, and spacing/radius for the bar and rail; check colours against `.claude/rules/colour.md`.

## Room for machine-like nodes and user sets

The separate "Plan nodes modelled on real machines" thread owns what the nodes are, their functions and how user-made sets work. This layout only reserves places for it:

- The rail gets a **Sets** entry under Create, a panel to browse, apply and manage user-made sets (and where a set is created or imported).
- The canvas keeps node chrome generic: a node header, a faceplate area and a ports area, so a machine-style node can fill the faceplate without layout changes.
- The side panel can host the node/function picker for the active set.

## Delivery in order (each its own issue, branch and draft PR, tests first)

1. Extract the toolbar config and layout into `StrudelEditor` sub-components (`EditorTopBar`, `EditorRail`, `EditorDrawer`) with no visual change. Moves logic out of the 1048-line file and gives later steps a seam.
2. Move transport out of `StrudelTimeline` into the top bar (shared component, so the timeline can still show it when embedded as a package).
3. Grouped, labelled rail and the new tokens.
4. Resizable and pinnable panel, bottom dock for Console and Hints.
5. Collapsible timeline.
6. Phone layout: bottom bar and sheets.
7. Split the largest tabs (Bass first) into sections within the panel.

Every step ships a screenshot and one GIF of `/` on the PR; muted, per the repo rules.

## Risks

- `strudel-editor` is a published package, so `StrudelEditor`'s props, slots (`actions`) and CSS variables are public; changing the layout must keep those or update every host in the same change.
- Existing browser tests (`StrudelEditor.browser.test.ts`) assume the current toolbar and `?tab=` addressing; `?tab=` must keep opening the same panels.
- Moving the transport touches media-session and queue wiring (`useMediaSession`, `useSongQueue`).

## Open questions

1. Is "dashboard" the whole editor screen, or something narrower (for example only the toolbar and drawer)?
2. Keep the editor's light-neutral look, or is a new visual direction part of "full redesign"?
3. Should Export move out of its current place into the top bar?

## Progress

Built in one pull request: the transport top bar with the tempo (a shared `TransportControls`,
moved out of the timeline), the grouped and labelled left rail with Export in the top bar, a Sets
panel listing the built-in machines, a side panel that resizes by dragging its edge or with the
arrow keys, a console that docks under any panel, the collapsible timeline and the phone bottom bar.

The top bar also names the loaded song beside the brand; once the code differs from it the name shows Edited and a Save button, and clicking the name renames (see "Naming and saving the song" in the editor guide). It is hidden on phones.

Not built yet: user-made sets ("My sets", New set and Import set). They belong with the
machine-nodes work.
