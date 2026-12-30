---
slug: /
sidebar_position: 1
---

# Getting started

The Strudel Node Editor is a live-coding music editor built on [Strudel](https://strudel.cc):
a code editor, a node editor for instruments and effects, a timeline, import from audio, MIDI,
tabs and scores, an AI composer, and WAV or MIDI export. It runs at
[strudel.cnotv.xyz](https://strudel.cnotv.xyz), and its parts are published as three libraries.

| Package                      | What it is                                                      | Read                                                  |
| ---------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| `@webgamekit/strudel-editor` | The whole editor as a Vue 3 component                           | [Install the editor](#install-the-editor)             |
| `@webgamekit/strudel-flow`   | The node editor, which compiles a patch of nodes into Strudel   | [Install the node editor](#install-the-node-editor)   |
| `@webgamekit/bass-midi`      | A Rust pitch tracker, in WebAssembly, for bass and guitar input | [Install the Rust library](#install-the-rust-library) |

## Use the editor

Open [strudel.cnotv.xyz](https://strudel.cnotv.xyz). Nothing to install, and nothing leaves your
browser except what you send to your own AI key.

1. Pick a song in the pattern library, or type code in the editor.
2. Press **Play**. The button reads **Update** once you edit the code; press it, or Ctrl+Enter,
   to swap the playing pattern for the new code.
3. Open a tool from the toolbar:

| Tab        | Use it to                                          | Read more                                                |
| ---------- | -------------------------------------------------- | -------------------------------------------------------- |
| Songs      | Import an MP3, a MIDI file, a tab or a piano score | [MIDI to Strudel](./midi-to-strudel/how-it-works.md)     |
| MIDI       | Connect keyboards and controllers                  | [Editor guide](./guides/strudel-editor.md#midi-devices)  |
| Instrument | Play a bass or guitar and see its notes            | [Rust library](./rust-library/how-audio-becomes-midi.md) |
| Synth      | Shape your own instrument presets                  | [Editor guide](./guides/strudel-editor.md#instruments)   |
| Compose    | Ask a model to write, revise, review or fix code   | [AI generator](./ai-generator/how-it-works.md)           |
| Functions  | Edit the pattern as nodes and cables               | [Node editor package](./packages/strudel-flow.md)        |
| Hints      | See what the pattern is missing for its style      | [Editor guide](./guides/strudel-editor.md#hints)         |

Songs, instruments and settings are kept in the browser. To keep a copy in IndexedDB or in a database of your
own (Firebase, Supabase or a REST endpoint), open Settings and fill in the Database section; see
[Connect a database](./guides/connect-a-database.md), which also covers copying data between
local storage and the database and exporting or importing it as a file.

The open tab, pattern and mode sit in the address (`?tab=`, `?pattern=`, `?mode=`), so a link
opens the editor where you were. For example
[strudel.cnotv.xyz/?tab=compose](https://strudel.cnotv.xyz/?tab=compose).

The full tour is in [Live-coding music with Strudel](./guides/strudel-editor.md).

## Run the editor from source

```bash
pnpm install
```

```bash
pnpm dev --port 5317 --strictPort
```

The editor is then at `http://localhost:5317`. `pnpm test:unit` runs the tests and `pnpm build`
builds the site. The Rust library has its own build, covered in
[Build the WebAssembly](./rust-library/how-audio-becomes-midi.md#build-it).

## Install the editor

The editor needs Vue 3.4 or later, Vue Router 4 and Pinia 2 in the host app, and a bundler that
handles `new URL(..., import.meta.url)` workers, such as Vite.

```bash
pnpm add @webgamekit/strudel-editor vue vue-router pinia
```

```ts
import '@webgamekit/strudel-editor/tokens.css'
import '@webgamekit/strudel-editor/style.css'
import { StrudelEditor } from '@webgamekit/strudel-editor'
```

```vue
<StrudelEditor v-model:code="code" />
```

Install Pinia before the editor mounts with `app.use(createPinia())`, and give the app a router,
even on a single route. Sizing, slots, events and every helper export are in
[Embedding the Strudel editor](./guides/embedding-the-strudel-editor.md).

## Install the node editor

```bash
pnpm add @webgamekit/strudel-flow
```

```ts
import { compileStrudelFlow, type StrudelFlowPatch } from '@webgamekit/strudel-flow'

const { code, errorMessage } = compileStrudelFlow(patch)
```

A patch is nodes, cables, a tempo and setup lines; `compileStrudelFlow` returns one Strudel
program. The nodes and the Vue components are in [@webgamekit/strudel-flow](./packages/strudel-flow.md).

## Install the Rust library

```bash
pnpm add @webgamekit/bass-midi
```

```ts
import { createBassMidi } from '@webgamekit/bass-midi'

startButton.addEventListener('click', async () => {
  const bassMidi = await createBassMidi({
    onNoteOn: (note) => console.info('on', note.midi, note.time),
    onNoteOff: (note) => console.info('off', note.midi, note.duration)
  })
  stopButton.addEventListener('click', () => bassMidi.stop(), { once: true })
})
```

It needs a secure page, a click before it starts, and a bundler that understands
`new URL('./file', import.meta.url)`. Setup, the API and recipes are in
[Using @webgamekit/bass-midi](./rust-library/bass-midi-library.md); how it works is in
[How audio becomes MIDI](./rust-library/how-audio-becomes-midi.md).

## Where next

- [Rust library](./rust-library/how-audio-becomes-midi.md): how a played note becomes MIDI.
- [MIDI to Strudel](./midi-to-strudel/how-it-works.md): how a MIDI file becomes a pattern, and a pattern a MIDI file.
- [AI generator](./ai-generator/how-it-works.md): how the Compose tab turns a request into code.
- The source is on [GitHub](https://github.com/cnotv/strudel-node-editor).
