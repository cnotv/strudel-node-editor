---
sidebar_position: 1
---

# How audio becomes MIDI

`@webgamekit/bass-midi` turns the sound of a bass or a guitar into MIDI notes as it is played.
The detector is Rust, in [`packages/bass-midi/crate`](https://github.com/cnotv/strudel-node-editor/tree/main/packages/bass-midi/crate),
compiled to WebAssembly and run on the browser's audio thread. This page follows one note from
the string to the `onNoteOn` callback. The editor's Instrument tab and the
[library guide](./bass-midi-library.md) sit on top of it.

It listens to one instrument at a time, live, a single note at a time. It does not read a
recorded file and it does not hear chords. A recorded song is analysed by a different, TypeScript
path, described under [Audio files are a different path](#audio-files-are-a-different-path).

## The path of a note

```text
microphone or interface
  -> AudioWorklet (TypeScript)        bassMidi.worklet.ts
       -> WebAssembly detector (Rust)
            1. low-pass and decimate to about 12 kHz         decimate.rs
            2. every 5 ms: level and pitch of the last 64 ms mpm.rs
            3. turn readings into note on and note off       segmenter.rs
            4. measure the note's inharmonicity              inharmonicity.rs
       <- events { kind, midi, velocity, frame, inharmonicity }
  -> main thread: pair on and off into finished notes        noteEvents.ts
```

### 1. Capture

`createBassMidi` asks for the input with echo cancellation, noise suppression and automatic
gain turned off, since each of them smears the pitch. It compiles `bass_midi.wasm` and loads the
worklet module in parallel, then starts an `AudioWorkletNode` and hands the compiled module to
it. The worklet instantiates the module synchronously, as a worklet must.

### 2. Cross into Rust

The crate exposes a plain C interface, with no `wasm-bindgen`, so the worklet can drive it with
nothing but numbers. `lib.rs` exports `bass_midi_create`, `bass_midi_input_ptr`,
`bass_midi_process`, `bass_midi_events_ptr`, `bass_midi_frequency`, `bass_midi_set_param` and
`bass_midi_destroy`. Per block of 128 frames, the worklet copies the samples into a buffer inside
the Wasm memory, calls `bass_midi_process`, and reads the events back from a second buffer, five
floats each. The crate allocates nothing after `create`, so the memory never grows and the
audio thread never waits on the allocator.

### 3. Shrink the problem

`decimate.rs` runs two Butterworth low-pass filters and keeps every n-th sample, bringing the input
to about 12 kHz. A bass fundamental stays under 400 Hz, so nothing is lost, and the next step
costs a sixteenth as much.

### 4. Read the pitch

The detector fills a 64 ms window and, every 5.3 ms (a hop), asks `mpm.rs` for the pitch. It
uses the McLeod pitch method: compare the window with a shifted copy of itself, take the first
strong peak rather than the tallest, and refine it between samples with a parabola. The peak's
height is the clarity, and a reading below the `clarity` parameter (0.8) is ignored. The steps and
the reason for taking the first peak are in [The McLeod pitch method](./bass-midi.md#the-mcleod-pitch-method).

The pitch in hertz becomes a fractional MIDI number:

```text
midi = 69 + 12 × log2(frequency / a4Hz)
```

A reading outside the instrument's range is dropped: MIDI 28 to 67 for the bass, 40 to 88 for the
guitar. The fraction is kept so the next step can average before it rounds.

### 5. Decide what is a note

`segmenter.rs` receives one reading per hop, a level in dB and an optional pitch, and emits
note on and note off events.

- A note starts when the level is above the gate (`gateDb`, -45) and three readings in a row
  (`stableHops`) fall within 0.6 semitones of each other. The note is their average, rounded.
- Its velocity comes from the loudest level reached: the gate maps to 0.05 and 0 dBFS to 1.
- It ends when the level drops under `releaseDb` (-55, lower than the gate so a decaying note
  does not flicker), when a level rise of `repluckJumpDb` (6) marks a new pluck, or when the pitch
  moves at least 0.75 of a semitone to another note while the string still rings. An exact octave
  jump is ignored, since it is the second harmonic taking over as the fundamental fades.
- On a new pluck the detector forgets the samples before it, so the old note cannot leak into
  the new reading.

Event times are in frames, corrected back by the delay of each stage, so the time of a note on is the
pluck itself and not the moment the pitch was known. The low E needs one and a half periods, about 50 ms, before
its pitch can be read; a high note takes about 20 ms.

### 6. Measure the string

While a note rings, `inharmonicity.rs` collects its samples. Once `stringGuessMs` (85) have
passed it windows them, finds partials 1 to 12, and fits the stiffness B of the string by least squares.
B grows as a string is stopped shorter, so the same MIDI note on a thick string at a high fret
and on a thin open string differ in B. The note off carries it, and the TypeScript side uses it to guess which string was played.
See [Guessing the string from the sound](./bass-midi-library.md#guessing-the-string-from-the-sound-prototype).

### 7. Back to the main thread

The worklet posts the events, with times in seconds on the `AudioContext` clock, and the current
pitch about every 21 ms. `createNotePairer` in `noteEvents.ts` matches each note off with the note on
that opened it and calls `onNoteOn` and `onNoteOff`. From there the data is MIDI-shaped:
`{ midi, time, duration, velocity }`. The Instrument tab's **Download MIDI** writes it with
`@tonejs/midi`, and the [library guide](./bass-midi-library.md#record-a-take-and-save-it) shows how.

## Build it

The compiled module is committed at `packages/bass-midi/src/bass_midi.wasm`, so installing the
package or running the editor needs no Rust. To rebuild it after a change to the crate, with the
Rust toolchain in `crate/rust-toolchain.toml` and the `wasm32-unknown-unknown` target:

```bash
pnpm build:wasm
```

The crate has its own tests in `crate/tests/detection.rs`, run with `cargo test` inside
`packages/bass-midi/crate`, and the TypeScript side is tested with the rest by `pnpm test:unit`.

## Audio files are a different path

Dropping an MP3 on the editor's Songs tab does not use this crate. It decodes the file to mono,
analyses it in a worker in TypeScript (`packages/strudel-editor/src/editor/transcription`), and
writes a drum, bass and chord sketch, as described in
[Turning an MP3 into a pattern](../guides/strudel-editor.md#turning-an-mp3-into-a-pattern) and
[Transcribing audio into a pattern](../journey/strudel-audio-transcription.md). The two meet at
MIDI: either one gives you notes, and [MIDI to Strudel](../midi-to-strudel/how-it-works.md) shows
what the editor does with notes.

## Limits

One note at a time, a 4-string bass or a 6-string guitar in standard tuning, and a string guess that is
untested on a real instrument. The full list is under [Limits](./bass-midi-library.md#limits).
