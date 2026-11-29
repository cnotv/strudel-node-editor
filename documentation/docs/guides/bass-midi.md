---
sidebar_position: 32
---

# Bass to MIDI

`@webgamekit/bass-midi` listens to a bass plugged into an audio interface and reports each note
it hears, live, as a MIDI note event. The editor's **Bass** tab (`?tab=bass`) is a small
front end for it: pick the input and the interface channel, start listening, and each note
appears in a log. Nothing is played back.

![The Bass tab](/img/bass/bass-tab.png)

## Using the library

```ts
import { createBassMidi, listAudioInputs } from '@webgamekit/bass-midi'

const bassMidi = await createBassMidi({
  deviceId: (await listAudioInputs())[0]?.deviceId,
  inputChannel: 0,
  onNoteOn: (note) => {}, // { midi, time, velocity }, as soon as the note is recognised
  onNoteOff: (note) => {}, // { midi, time, duration, velocity }, once it ends
  onLog: (line) => {} // "12.345s  E1 (28)  vel 0.72  dur 0.410s"
})

bassMidi.setParams({ gateDb: -50 })
await bassMidi.stop()
```

Times are seconds on `bassMidi.audioContext`'s clock and mark when the note was played, not
when it was recognised, so a game can score timing against them. A finished note has the same
fields as a note from the editor's MIDI export.

## How it works

The detection is a Rust crate in `packages/bass-midi/crate`, compiled to WebAssembly and run in
an AudioWorklet, so it works on the audio thread and never waits on the page.

1. The input is low-passed and decimated to about 12 kHz: a bass's fundamentals stay under
   400 Hz, so nothing is lost and the next step costs a sixteenth as much.
2. Every 5 ms, the McLeod pitch method reads the pitch of the last 64 ms. It takes the first
   strong period rather than the strongest, which keeps the bass's loud harmonics from reading
   as the wrong octave.
3. A segmenter turns those readings into notes: a note starts when the level is above the gate
   and the same semitone holds for three readings, and ends when the level drops below the
   release level, the pitch moves to another semitone, or a level jump marks a new pluck.

After a pluck only the samples since that pluck are analysed, so the previous note cannot leak
into the new one. A high note is recognised within about 20 ms; the low E needs about 50 ms,
since one and a half periods of it must arrive before its pitch can be read.

## Calibration

Pickups and interfaces differ. Every knob has a default and can change while listening:

| Parameter       | Default | What it does                                                 |
| --------------- | ------- | ------------------------------------------------------------ |
| `gateDb`        | -45     | Level a silent string must rise above to start a note        |
| `releaseDb`     | -55     | Level a sounding note must fall below to end                 |
| `clarity`       | 0.8     | How periodic the signal must be to count as a pitch (0 to 1) |
| `stableHops`    | 3       | 5 ms readings a semitone must hold before it becomes a note  |
| `a4Hz`          | 440     | Tuning reference                                             |
| `minNoteMs`     | 60      | Shortest note a re-pluck may cut off                         |
| `repluckJumpDb` | 6       | Level rise that counts as a new pluck of the same note       |

Raise the gate if string noise or hum starts notes; lower it if soft notes are missed.

## Changing the Rust code

The built `src/bass_midi.wasm` is committed, so the site builds without Rust. After changing
the crate, rebuild it and commit the result:

```sh
pnpm build:wasm
```

The `rust` CI job runs `cargo test`, `cargo fmt --check` and `cargo clippy`, rebuilds the
module, and fails if the committed one differs. The toolchain version is pinned in
`crate/rust-toolchain.toml`, which keeps the build byte for byte the same on every machine.

## Limits

- One note at a time: chords and double stops are not detected.
- E1 to G4, a 4-string bass in standard tuning. A 5-string or a drop tuning needs a longer
  analysis window.
