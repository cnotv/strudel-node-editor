# Strudel Node Editor

The Strudel live-coding music editor served at strudel.cnotv.xyz: a code editor, a node
editor for instruments and effects (`packages/strudel-flow`), a timeline, transcription and
WAV or MIDI export, in `packages/strudel-editor/src/editor/`. A Netlify function
(`netlify/functions/strudel-render.ts`) renders a pattern to WAV or MIDI by driving the
editor in a headless browser. It was cut out of
[cnotv/generative-art](https://github.com/cnotv/generative-art).

This file holds the rules that apply to every change. Rules for one area load from
`.claude/rules/`, procedures from agent-base's `workflow` plugin and `.claude/skills/` — all
indexed below.

## How work starts

Every request opens an issue, a branch and a draft pull request, in that order, before any
code. There is no plan-first step and nothing to wait for: the issue says what and why in a
few lines, and the decisions land in the pull request body as they are made.

1. **The issue.** One that already exists is read, comments included; otherwise it is written
   from the request. If intent, scope or expected behaviour is unclear, ask one focused
   question covering everything missing, wait, and write it from the answer.
2. **The branch**, off main, named `<type>/<issue-number>-<description>`. A fresh branch every
   time, never the current one, never reused.
3. **The draft pull request**, opened at the first commit rather than the last, carrying
   `Closes #<issue-number>` and kept current as the work moves.

`start-issue` covers the first two steps and `open-pr` the third; neither is optional and their
steps are not reorderable. Tests come first, except for an exploratory prototype, which still
owes them before the pull request is marked ready.

## Working agreements

- **Ask before assuming.** If intent, scope or expected behaviour is unclear, ask one focused
  question covering everything missing, and wait. This applies especially to bug reports with
  no reproduction, ambiguous acceptance criteria, and anything solvable several ways with
  different trade-offs.
- **Give an opinion.** When asked what you think, or whether X beats Y, say what you would do
  and why. Never stop at "it depends".
- **Write it once, at the length it earns.** A one-line fix gets one line; a surprising
  constraint gets a paragraph. Prose that repeats the diff or restates something already
  written above is noise that hides what matters. Each kind of writing has one home, below.
- **Never modify `eslint.config.js`** unless explicitly asked. Fix violations by changing the
  code, not by loosening the rule.
- **Never use `eslint-disable`**, in any form, and never `--no-verify`. If a hook or a rule
  fails, it is usually right.
- **No emoji** anywhere — code, comments, UI text, commit messages, documentation, output —
  unless explicitly requested. Use SVG icons or text.
- **Prefer `debugger` over `console.log`.** When a fix has failed twice and the bug persists,
  add logging at the relevant paths to see the real runtime values before trying again.

## Code

- **TypeScript only.** No plain JavaScript. No `any` — use a specific type, a generic, or
  `unknown` with narrowing. Never `as SomeType` on unvalidated external data.
- **Functional style.** No classes. No `for` / `while` loops — use `map`, `filter`, `reduce`,
  `flatMap`, `Array.from`. Prefer pure functions and `const`; return new values rather than
  mutating. Keep state in closures, tuples or plain objects.
- **Long descriptive names.** `elementCount`, not `count`. `randomGenerator`, not `rng`.
- **Split large functions** into small, single-purpose ones with names that say what they do.
- **Exported types live in a types module** — a `types.ts` or `types/` folder containing only
  type declarations, never alongside logic. A component's own local `interface Props` is exempt.
- **Config files hold data, never logic.** A `config.ts` or `src/config/**` is a flat list of
  literal values: no functions, no `map` building entries, no branching, nothing derived from
  another value. Whatever has to be worked out, the module that uses it works out.
- **Update every call site.** When a signature, type or export changes, `grep` the whole repo
  and fix all consumers in the same change. Never add an overload, a shim or a deprecated
  alias to keep old callers working. Fix it properly rather than layering a workaround.
- **Comments explain why, never what.** If code needs a comment to say what it does, rewrite
  the code. No commented-out debug notes, no "was X, now Y", no section labels.
- **Spell out a domain acronym on first use**, e.g. `ccd` (continuous collision detection).
- **DRY and KISS.** If a pattern appears twice, extract it. Prefer the simplest thing that
  works over an abstraction you might need later.
- **Reuse before writing.** Check `src/components/` (the `ui/` primitives and shared root
  components), `src/utils/` and `packages/strudel-flow` first. Verify a dependency is
  actively maintained before adding it.
- **A second surface shares the first one's logic.** When a feature already exists on one
  surface (a node, a panel, a view) and is wanted on another, extract the logic and the markup
  into a shared function, composable or component in the package that owns it, and make both
  surfaces use it. Never copy it, and never reach into the first surface's component.
- **No pointless wrappers.** Before adding a `<div>` or `<section>`, ask what layout,
  semantics or behaviour it adds that the parent cannot. If none, drop it.

## Git

- Branches are always `<type>/<issue-number>-<description>` (`feat`, `fix`, `docs`,
  `refactor`, `test`, `chore`), so the number is on the branch from its first commit.
- **Rebase, never merge.** `git fetch origin main && git rebase origin/main`. Never `git pull`,
  which merges by default. After a rebase, `git push --force-with-lease`, never `--force`.
- **Commit subjects never reference an issue number**, in subject or body, no exception:
  write `<type>: <summary>`. The PR carries it, linked by GitHub: its title ends with it,
  `<type>: <summary> (#<issue-number>)`, and its body starts `Closes #<issue-number>`.
- A pull request body ends with its own content, and neither it nor a commit message carries a
  session link or a "Generated with Claude Code" footer.

## Where output goes

Documentation lives in this repository's Docusaurus site, `documentation/docs/`, published at
cnotv.github.io/strudel-node-editor. Guides go in `guides/`, and a finding about the editor
goes in `journey/` as a journey doc. A constraint that will bite the next person here goes in
the matching `.claude/rules/` file. A PR body links to those homes. Documentation for Strudel
is never added to generative-art.

## Project facts

- **Dev server:** `pnpm dev --port 5317 --strictPort`, served at `http://localhost:5317`
- **Routes:** `/` only, addressed by query (`?tab=`, `?pattern=`, `?mode=`); every other path redirects to `/` and keeps its query
- **Checks:** `pnpm lint`, `pnpm lint:css`, `pnpm test:unit`, `pnpm type-check:netlify`, `pnpm build`; **Security:** `pnpm audit --prod`, no threat model
- **Dead code:** `npx knip` (entry points in `knip.json`); tests are outside its project, so check a dependency against the tests before removing it
- **Preview:** `https://strudel-node-editor-pr-<pr-number>.preview.cnotv.xyz`, without the render function. In a pull
  request body, an issue or a reply, name a view by its full URL on that host, such as
  `.../?tab=export` written out whole, never by a bare path or query
- **Render export:** `node scripts/strudel-export.mjs --url <site>` drives `/?tab=export`
- **Deploy:** a push to `main` builds `ghcr.io/cnotv/strudel-node-editor` and runs it on the Hetzner host, port 3004; run `Deploy to cloud` with an older image tag to roll back. The checks, previews and deploy come from [cnotv/gateway](https://github.com/cnotv/gateway), so fix them there. The render function deploys on Netlify
- **Errors:** Sentry, from the `VITE_SENTRY_DSN` secret; no analytics
- **Sound is on by default, off for agents:** the editor remembers its volume in `localStorage` under `strudel-editor-volume` (0 to 1, audible on a first visit). Anything an agent, script or test runs against the page sets it to `0` before the page loads (Playwright `addInitScript`, or `localStorage.setItem` then reload in a browser pane) so nothing plays through the speakers; `src/test-setup.ts` does this for unit tests. Raise it only when a human asks to hear it
- **PR media:** `media-capture` screenshot and one GIF of `/`, in the body before ready; a sound change adds the `scripts/strudel-check.mjs` spectrogram, waveform and report
- **Scoped rules and local skills:** `.claude/rules/` and `.claude/skills/`, indexed below

### Done checklist

- [ ] A change to a node or instrument has a test in `packages/strudel-flow` or `packages/strudel-editor/src/editor`
- [ ] A sound change was checked muted, never through the speakers, with `scripts/strudel-check.mjs`; its spectrogram image, as proof, and report are in the PR body
- [ ] Every artifact the issue named exists, not just the ones forced by a deletion
- [ ] Every requirement in the request, including each option, provider or variant it lists or implies, has its own test (a mock or fake server where a live service is needed) and is described in `documentation/docs/getting-started.md` or a guide it links to; re-read the request line by line against the diff before marking the pull request ready

## Scoped rules

Each file in `.claude/rules/` declares a `paths:` glob and loads only when a matching file is touched. Read one directly if you are working in its area without opening a matching file.

| File in `.claude/rules/` | Covers                                                             |
| ------------------------ | ------------------------------------------------------------------ |
| `vue-components.md`      | anything in `src/components/` or `src/views/`, or a stylesheet     |
| `music.md`               | a Strudel style, song, or music pattern                            |
| `tests.md`               | any `*.test.ts`                                                    |
| `colour.md`              | choosing any colour — a material, a background, a token, a diagram |

## Procedures

`.claude/settings.json` installs the workflow skills (`start`, `start-issue`, `open-pr`, `verify`,
`finish-change`, `journey-doc`, `security-audit`) from agent-base in every session, local or cloud.
Never copy them into `.claude/skills/`, which holds only this repository's own skills:

| Skill           | Use when                                                        |
| --------------- | --------------------------------------------------------------- |
| `strudel-sound` | asked for music or a sound, or to save a pattern as WAV or MIDI |
| `sound-design`  | deciding what a sound is made of, editing audio, or teaching it |
