# @webgamekit/bass-midi

Live bass and guitar to MIDI in the browser. Plug a bass or a guitar into an audio interface and get each note
as it is played: MIDI number, onset time, duration and velocity, plus a tuner and the places on
the fretboard where the note can be played.

A Rust pitch tracker (the McLeod pitch method), compiled to WebAssembly, runs in an AudioWorklet,
so detection stays on the audio thread. It is monophonic (single notes, no chords) and covers a 4-string bass
(E1 to G4, the default) or a 6-string guitar (E2 to E6), both in standard tuning. Pick with
`instrument: 'guitar'`, and pass the same value to `fretPositions`, `tuneString` and the other
string helpers.

```sh
pnpm add @webgamekit/bass-midi
```

```ts
import { createBassMidi } from '@webgamekit/bass-midi'

startButton.addEventListener('click', async () => {
  const bassMidi = await createBassMidi({
    instrument: 'bass',
    onNoteOn: (note) => console.info('on', note.midi, note.time),
    onNoteOff: (note) => console.info('off', note.midi, note.duration),
    onLog: (line) => console.info(line) // "12.345s  A2 (45)  vel 0.72  dur 0.410s"
  })
  // Hear the raw bass through the speakers; it starts silent.
  bassMidi.setMonitorVolume(0.8)
})
```

It needs a bundler that handles `new URL('./file', import.meta.url)` (Vite, webpack 5, Rollup),
a secure page and a user gesture before it starts.

## Documentation

- [Using @webgamekit/bass-midi](https://cnotv.github.io/strudel-node-editor/rust-library/bass-midi-library):
  setup, MIDI mapping, how one note sits on several frets, the full API, and recipes for
  logging, recording, practice and a rhythm game.
- [Bass to MIDI](https://cnotv.github.io/strudel-node-editor/rust-library/bass-midi): the editor's
  Bass tab, how the detection works, and calibration.

## License

AGPL-3.0-or-later
