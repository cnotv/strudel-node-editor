---
sidebar_position: 1
---

# How MIDI becomes a Strudel pattern

Drop a `.mid` or `.midi` file on the editor's **Songs** tab and it comes back as Strudel code.
Nothing is heard or guessed: the notes are read from the file, so what it writes is exact, and
what it leaves out is left out on purpose. This page follows the code, in
`packages/strudel-editor/src/editor/transcription`. How to use the tab is in
[Turning a MIDI file into a pattern](../guides/strudel-editor.md#turning-a-midi-file-into-a-pattern).

The reverse trip, a pattern out to a MIDI file, is [at the end](#the-other-direction-a-pattern-to-a-midi-file).

## The route

```text
.mid file
  -> isMidiFile                  by extension or MIME type          runTranscription.ts
  -> transcribeMidi              notes onto a 16 steps per bar grid midi.ts
       -> TranscriptionResult    { kind: 'grid', beatsPerMinute, bars }
  -> generateStrudelCode         one stack of layers                generateStrudelCode.ts
  -> the editor's code
```

`runTranscription` sends every upload to one of three readers: an image goes to the tab and score
reader, a MIDI file to `transcribeMidi`, and anything else is analysed as audio. The MIDI reader
is loaded on demand, so it stays out of the editor's first download. Audio and MIDI end in the
same `TranscriptionResult`, which is why the same code generator serves both.

## 1. Notes onto a grid

`transcribeMidi` parses the file with `@tonejs/midi` and places every note on a grid of
sixteenth notes, 16 steps to a bar of four beats.

- **Position in ticks, not seconds.** A note's step is `round(ticks / (ppq / 4))`, where `ppq`
  is the file's ticks per quarter note. A tempo change inside the file therefore never moves a
  note off the grid. Its length is the same division of its duration in ticks, at least one step.
- **Tempo** is the file's first tempo, rounded, or 120 when there is none.
- **Length** is the step of the last note start, up to 64 bars. A longer file is cut there.
- An empty file throws `The MIDI file has no notes`.

Each note also remembers whether its track is percussion, which is how drums are told from pitched notes.

## 2. Three layers per bar

For every bar it builds 16 steps and one chord.

| Layer  | How it is read                                                                                                                          |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Drums  | Percussion notes starting on the step. General MIDI keys 35, 36 become `bd`; 37 to 40 `sd`; 42, 44 and 46 `hh`; other keys are dropped. |
| Bass   | The lowest pitched note starting on the step, as a note name. Melody and inner voices are not kept.                                     |
| Chords | One triad per bar. Every pitched note adds the steps it is held inside the bar to its pitch class, and `matchTriad` names the best fit. |

`matchTriad` compares those twelve pitch-class energies with the 24 major and minor triads by
cosine similarity and returns the best one, or nothing when its similarity is under 0.6. So a
bar of one held note, or a chord richer than a triad, comes out as the nearest triad, and a bar
of unrelated notes as a rest.

## 3. Grid to code

`generateStrudelCode` writes a comment with the source name, tempo and bar count, then
`setcps(bpm / 60 / 4)`, then the layers in a `stack(...)`. A layer appears only if the file had
any of it.

```js
// Transcribed from "riff.mid": 120 BPM, 4 bars
setcps(120 / 60 / 4)

stack(
  s('[bd,hh] hh sd hh ...'),
  note('a1 ~ ~ a1 ...').s('sawtooth').lpf(400).gain(0.7),
  chord('<Am F C G>').voicing().s('triangle').gain(0.4)
)
```

Each layer is first written as one mini-notation string per bar. `formatBarSequence` then makes a
long file short:

1. It cuts the bars down to the shortest prefix that repeats the whole list, so a four-bar loop
   played eight times is four bars.
2. It collapses neighbours that are equal into `x!n`.
3. More than one distinct bar is wrapped as `<bar1 bar2 ...>`, one bar per cycle.

A drum step with several sounds becomes `[bd,hh]`, a step with none a `~` rest.

## Where it stops

- It is a three layer sketch. Melody, a second bass line, velocity, and any rhythm finer than a
  sixteenth note are not kept.
- Drum keys outside the table above, such as toms and cymbals, are dropped.
- The sounds are fixed: dirt-samples drums, a filtered sawtooth bass, a triangle chord pad.
  Change them in the code afterwards.

## The other direction: a pattern to a MIDI file

The editor's **Export** tab, and `renderStrudelCodeToNotes` for a host app, go the other way with
`buildPatternMidi` in `patternMidi.ts`. It takes every event the pattern schedules for one pass
and writes a standard MIDI file:

- One track per sound, named after it. Events with a `note` or `freq` become a note through
  Strudel's own `valueToMidi`; a known drum sample goes to a `drums` track on channel 10 with its
  General MIDI key; anything else, such as a vocal chop, is skipped.
- A cycle is a bar of four beats, so the tempo is `cyclesPerSecond × 60 × 4` beats per minute.
- Velocity is the event's `velocity` (0.8 when absent) times its `gain`, kept between 0 and 1.

The full key table is in [How Strudel notes are mapped to MIDI](../guides/strudel-note-mapping.md),
and the helper exports in [Embedding the Strudel editor](../guides/embedding-the-strudel-editor.md#playing-a-song-and-reading-its-notes).
The two directions are not inverses: export keeps every note and track, import keeps a three
layer sketch.
