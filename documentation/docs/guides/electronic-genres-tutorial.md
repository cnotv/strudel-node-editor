---
sidebar_position: 27
---

# Tutorial: ten electronic genres

How to build acid techno, techno, breakbeat, drum and bass, liquid funk, synthwave, goa, psytrance,
tech trance and progressive trance in the [Strudel Editor](https://strudel.cnotv.xyz), what
separates them, and one example of each. Open the Preset tab, choose a genre and press Load pattern, or paste an example into the code editor
and press Play.

The examples are short loops that show a style's sound. To turn one into a song, read
[Writing a song in a Strudel style](./strudel-genres.md), which covers form, motif and ending.

## The five things you need first

| Idea                                                                                             | In code                                              |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Tempo: one cycle is one bar of four beats                                                        | `setcpm(bpm / 4)`                                    |
| One layer per `$:` line; all layers play together                                                | `$: s("bd*4")`                                       |
| Rhythm in mini notation: `~` is a rest, `*4` repeats, `[ ]` groups, `< >` takes one item per bar | `s("[~ hh]*4")`                                      |
| Tone: low pass, resonance, filter envelope, drive                                                | `.lpf(800).lpq(10).lpenv(4).distort(1)`              |
| Level: trim the whole mix when layers add up and distort                                         | `all(x => x.postgain(.7))`                           |
| Arrangement: `.mask` switches a layer on and off by bar                                          | `.mask("<0!4 1!4>")` (silent 4 bars, then 4 bars on) |

Every genre below is built in the same order: **drums, bass, hook, space, arrangement**. What
changes from one to the next is the choice made at each step.

## Words used here

### Time and rhythm

| Term              | Meaning                                                              |
| ----------------- | -------------------------------------------------------------------- |
| BPM               | beats per minute, the speed of a track                               |
| Beat              | the pulse you tap your foot to                                       |
| Bar               | a group of four beats; in Strudel one cycle                          |
| Sixteenth note    | a quarter of a beat, so sixteen fill a bar                           |
| Offbeat           | halfway between two beats                                            |
| Four on the floor | a kick on every beat                                                 |
| Backbeat          | a snare or clap on beats two and four                                |
| Two step          | a kick pattern that skips beats, leaving a gap before its second hit |
| Syncopated        | accents that land where you do not expect them, between the beats    |
| Swing             | every second short note played a little late, for a looser feel      |
| Ghost note        | a very quiet extra hit that fills the groove                         |

### Drums and samples

| Term                | Meaning                                                                        |
| ------------------- | ------------------------------------------------------------------------------ |
| Kick, snare, clap   | the low thump, the sharp crack and the hand clap of a drum kit                 |
| Hat, closed or open | the metal cymbal pair: a short tick when closed, a longer hiss when open       |
| Ride                | a large cymbal with a steady ring                                              |
| 909                 | the Roland TR909 drum machine, the usual techno and trance kit (`RolandTR909`) |
| Sample              | a recorded sound that the code plays back                                      |
| Break               | a short recording of a drummer playing alone                                   |
| Slice               | one piece of a sample after cutting it into equal parts                        |

### Notes and harmony

| Term                     | Meaning                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------ |
| Octave                   | the distance to the same note sounding twice as high or half as high                 |
| Semitone                 | the smallest step between two notes on a piano                                       |
| Chord                    | several notes played together                                                        |
| Seventh and ninth chords | chords with extra notes on top, which sound richer and jazzier                       |
| Minor                    | a scale or chord that sounds darker than major                                       |
| Phrygian dominant        | a scale with a low second note and a high third note; it sounds eastern to many ears |
| Arpeggio                 | the notes of a chord played one after another                                        |
| Riff                     | a short figure that repeats                                                          |
| Hook                     | the part you remember                                                                |
| Stab                     | a short chord or note hit, used as an accent                                         |
| Pad                      | a long soft chord that fills the background                                          |
| Pluck                    | a note that starts sharply and fades fast                                            |

### Sound design

| Term                        | Meaning                                                                   |
| --------------------------- | ------------------------------------------------------------------------- |
| Sine, triangle, square, saw | basic synth waves, from purest to brightest roughly in that order         |
| Supersaw                    | many slightly detuned saws at once, the wide trance sound                 |
| Detune                      | tuning a copy slightly off, so the two beat against each other            |
| Sub bass                    | a very low, plain bass you feel more than hear                            |
| Reese                       | a bass made of detuned saws, which seems to move and growl                |
| 303                         | the Roland TB303 bass synth, source of the squelching acid sound          |
| Low pass filter             | removes the high frequencies; the cutoff sets where                       |
| Resonance                   | a boost right at the cutoff, which makes the filter whistle or squelch    |
| Filter envelope             | moves the cutoff automatically each time a note starts                    |
| Distortion                  | overdriving the sound so it gets rougher and louder                       |
| Delay                       | echoes of the sound                                                       |
| Reverb                      | the sound of a room around the note                                       |
| Riser                       | noise or a tone that climbs to announce the next part                     |
| Pumping                     | the other parts dipping in volume on every kick, also called sidechaining |

### Code words in the examples

| Code                                            | What it does                                                               |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| `s`, `note`, `n`, `bank`                        | choose the sound, the note names, the scale step, the drum machine         |
| `scale`, `chord`, `voicing`                     | read numbers in a scale, name chords, arrange their notes                  |
| `gain`, `postgain`, `pan`                       | volume before and after effects, position left to right                    |
| `lpf`, `lpq`, `hpf`                             | low pass cutoff, its resonance, high pass cutoff                           |
| `lpenv`, `lpd`, `lps`                           | filter envelope amount, decay time and sustain level                       |
| `attack`, `decay`, `sustain`, `release`         | how a note fades in, drops, holds and fades out                            |
| `clip`                                          | cuts each note to a share of its length                                    |
| `room`, `roomsize`, `delay`, `delaytime`        | reverb amount and size, echo amount and spacing                            |
| `struct`, `segment`                             | give a part a rhythm, sample a changing value a set number of times a bar  |
| `splice`, `fit`                                 | cut a sample into slices and play them in any order, stretch it to the bar |
| `sine.range`, `saw.range`, `irand`              | a value that sweeps smoothly, one that ramps, a random whole number        |
| `add`, `swingBy`                                | add to the notes, delay every second step                                  |
| `orbit`, `duckorbit`, `duckattack`, `duckdepth` | put a part on an output bus, then dip that bus on each hit                 |

## The differences at a glance

| Genre              | BPM        | Drums                     | Bass                               | Hook                                     | Mood                 |
| ------------------ | ---------- | ------------------------- | ---------------------------------- | ---------------------------------------- | -------------------- |
| Acid techno        | 130 to 145 | four on the floor, hard   | the acid line is the bass          | a resonant 303 riff with a moving filter | raw, squelching      |
| Techno             | 125 to 140 | four on the floor         | short, low, between kicks          | a filtered stab, barely a melody         | hypnotic, mechanical |
| Breakbeat          | 120 to 140 | a chopped sampled break   | syncopated, gritty                 | a riff or stab                           | funky, rough         |
| Drum and bass      | 165 to 178 | two step or chopped break | long sub and Reese                 | the bass itself                          | tense, urgent        |
| Liquid funk        | 170 to 176 | soft, rolling break       | warm, melodic sub                  | jazzy chords and a singing line          | smooth, emotional    |
| Synthwave          | 80 to 118  | 80s machine, big clap     | pulsing eighths or octaves         | a slow lead over arpeggios               | nostalgic, cinematic |
| Goa                | 140 to 150 | four on the floor         | driving sixteenths                 | layered eastern sounding arpeggios       | ecstatic, winding    |
| Psytrance          | 138 to 148 | tight, punchy kick        | kick then three bass notes, always | short alien effects                      | relentless, trippy   |
| Tech trance        | 135 to 142 | techno drums              | offbeat, hard                      | one tough supersaw stab                  | driving, club        |
| Progressive trance | 126 to 134 | soft four on the floor    | smooth offbeat                     | pads and a slowly opening pluck          | patient, lifting     |

Three families help to keep them apart:

- **Steady kick, little harmony:** techno and acid techno. Interest comes from sound and filter
  movement.
- **Broken drums:** breakbeat, drum and bass, liquid funk. Interest comes from where the hits fall.
- **Melody and lift:** synthwave and the four trance styles (goa, psytrance, tech, progressive).
  Interest comes from notes, chords and builds.

## 1. Techno

Repetition is the point. One or two notes, a heavy kick, and small changes over long stretches.

1. Kick on every beat, from a 909.
2. Open hat between the kicks, clap on two and four, closed hats running under them.
3. A short low bass in the gaps.
4. One minor stab with delay. Move its filter slowly instead of writing new notes.

```js title="techno.strudel"
// techno
// drums: RolandTR909, bass: sawtooth, stab: square
setcpm(132 / 4)

$: s('bd*4').bank('RolandTR909').gain(0.9)
$: s('[~ oh]*4').bank('RolandTR909').gain(0.35)
$: s('~ cp ~ cp').bank('RolandTR909').gain(0.45).room(0.2)
$: s('hh*16').bank('RolandTR909').gain('[.15 .25]*8').mask('<0!2 1!6>')
$: note('[~ a1 a1 a1]*4').s('sawtooth').lpf(350).decay(0.1).sustain(0).gain(0.6)
$: note('<a3 a3 a3 c4>')
  .struct('~ ~ x ~ ~ x ~ ~')
  .s('square')
  .lpf(sine.range(400, 2400).slow(8))
  .lpq(6)
  .decay(0.12)
  .sustain(0)
  .delay(0.4)
  .delaytime(0.34)
  .room(0.3)
  .gain(0.3)
  .mask('<0!4 1!4>')
all((x) => x.postgain(0.7))
```

## 2. Acid techno

Techno plus the Roland TB-303 sound: a saw or square through a resonant low pass whose envelope
snaps open on every note. The difference from techno is that **one squelching line is the whole
show**, and the drums hit harder.

1. Same drum layout as techno, driven with `distort`.
2. A sixteenth note line with octave jumps and rests.
3. High resonance (`lpq`) and a filter envelope (`lpenv`, `lpd`).
4. Sweep the cutoff over eight bars, then add distortion.

```js title="acid-techno.strudel"
// acid techno
// drums: RolandTR909, acid: sawtooth with resonant filter
setcpm(138 / 4)

$: s('bd*4').bank('RolandTR909').distort(0.6).gain(0.75)
$: s('[~ oh]*4').bank('RolandTR909').gain(0.35)
$: s('~ cp ~ cp').bank('RolandTR909').gain(0.4).mask('<0!4 1!4>')
$: note('a1 a1 a2 ~ a1 c2 a1 a2 ~ a1 g2 a1 a1 bb1 a2 e2')
  .s('sawtooth')
  .lpf(sine.range(200, 1400).slow(8))
  .lpq(14)
  .lpenv(4)
  .lpd(0.12)
  .lps(0)
  .decay(0.2)
  .sustain(0.2)
  .clip(0.8)
  .distort(1)
  .gain(0.4)
all((x) => x.postgain(0.65))
```

## 3. Breakbeat

No kick on every beat. The groove is a recorded drum break, cut into slices and put back in a
different order. It is slower than drum and bass, and funkier than techno.

1. Take a break sample and split it into eight slices with `splice`.
2. Reorder the slices, with a different order every other bar.
3. Add a syncopated bass that leaves holes.
4. Add stabs on offbeats.

```js title="breakbeat.strudel"
// breakbeat
// drums: breaks125 sliced, bass: sawtooth, stab: square
setcpm(130 / 4)

$: s('breaks125').splice(8, '<[0 1 2 3 4 5 6 7] [0 1 4 3 2 5 [6 6] 7]>').gain(0.8)
$: s('~ cp ~ cp').gain(0.3).room(0.2).mask('<0!4 1!4>')
$: note('<[e1 ~ ~ e1 ~ g1 ~ ~] [e1 ~ e2 ~ ~ d1 ~ g1]>')
  .s('sawtooth')
  .lpf(600)
  .lpq(5)
  .distort(0.8)
  .decay(0.25)
  .sustain(0.3)
  .gain(0.45)
$: note('[e3,g3,b3]')
  .struct('~ ~ ~ x ~ ~ x ~')
  .s('square')
  .lpf(1800)
  .decay(0.1)
  .sustain(0)
  .delay(0.3)
  .gain(0.2)
  .mask('<0!2 1!6>')
```

## 4. Drum and bass

Twice the speed of hip hop, but it feels half as fast because the snare stays on two and four. The
low end is split in two: a sine sub for weight and a detuned saw pair (the **Reese** bass) for
movement. It comes from breakbeat through jungle, made faster and darker.

1. Kick on one and on the "and" of three, snare on two and four.
2. Sixteenth hats, or a fast break underneath.
3. A sine sub holding long notes.
4. A Reese above it: two saws a fraction of a semitone apart, filter moving.

```js title="drum-and-bass.strudel"
// drum and bass
// drums: RolandTR909 and breaks165, sub: sine, reese: two detuned saws
setcpm(174 / 4)

$: s('bd ~ ~ ~ ~ bd ~ ~').bank('RolandTR909').gain(0.8)
$: s('~ ~ sd ~ ~ ~ sd ~').bank('RolandTR909').gain(0.55)
$: s('hh*16').bank('RolandTR909').gain('[.12 .22]*8')
$: s('breaks165').fit().hpf(400).gain(0.35).mask('<0!4 1!4>')
$: note('<e1 e1 g1 d1>').s('sine').attack(0.01).release(0.05).gain(0.55)
$: note('<e2 e2 g2 d2>')
  .add(note('0,.18'))
  .s('sawtooth')
  .lpf(sine.range(250, 1200).slow(4))
  .lpq(4)
  .distort(0.6)
  .gain(0.2)
all((x) => x.postgain(0.65))
```

## 5. Liquid funk

The soft side of drum and bass. Same tempo and same skeleton, but where drum and bass is about
**pressure**, liquid is about **harmony**: seventh and ninth chords, a warm bass that plays a
tune, gentle drums and lots of reverb. Soul, jazz and funk are its sources.

1. The same two step, quieter, with ghost snares.
2. Electric piano seventh chords, one a bar.
3. A round bass that walks between the chord roots.
4. A short singing lead with delay and reverb.

```js title="liquid-funk.strudel"
// liquid funk
// drums: RolandTR909, chords: gm_epiano1, bass: triangle, lead: sine
setcpm(172 / 4)

$: s('bd ~ ~ ~ ~ bd ~ ~').bank('RolandTR909').gain(0.6)
$: s('~ ~ sd ~ ~ [~ sd:1] sd ~').bank('RolandTR909').gain('<.35>')
$: s('hh*8').bank('RolandTR909').gain('[.15 .25]*4').swingBy(0.05, 4)
$: chord('<Am9 F^7 C^7 G7>').voicing().s('gm_epiano1').room(0.6).gain(0.4)
$: note('<[a1 ~ e2 a1] [f1 ~ c2 f1] [c2 ~ g1 c2] [g1 ~ d2 b1]>')
  .s('triangle')
  .lpf(500)
  .release(0.1)
  .gain(0.7)
$: note('<[~ e5 ~ g5] [a5 ~ e5 ~] [~ g5 e5 d5] [b4 ~ ~ ~]>')
  .s('sine')
  .attack(0.02)
  .release(0.3)
  .delay(0.45)
  .room(0.6)
  .gain(0.2)
  .mask('<0!4 1!4>')
all((x) => x.postgain(0.8))
```

## 6. Synthwave

A modern imitation of 1980s film and game music. The slowest here, and the one most like a song:
verse, chorus, chords and a lead you can hum. Sounds are analog style saws, big gated drums and
arpeggios.

1. Kick on every beat, a large clap with reverb on two and four.
2. An eighth note bass pumping on the chord root, up and down an octave.
3. A four chord minor loop on a wide pad.
4. A sixteenth arpeggio, then a slow lead with dotted delay.

```js title="synthwave.strudel"
// synthwave
// drums: RolandTR909, bass: sawtooth, pad: supersaw, arp: square, lead: triangle
setcpm(100 / 4)

$: s('bd*4').bank('RolandTR909').gain(0.7)
$: s('~ cp ~ cp').bank('RolandTR909').room(0.7).roomsize(4).gain(0.5)
$: s('[~ hh]*4').bank('RolandTR909').gain(0.3)
$: note('<[a1 a2]*4 [f1 f2]*4 [c2 c3]*4 [g1 g2]*4>')
  .s('sawtooth')
  .lpf(600)
  .decay(0.2)
  .sustain(0.3)
  .gain(0.4)
$: chord('<Am F C G>').voicing().s('supersaw').lpf(1600).attack(0.1).release(0.4).gain(0.18)
$: n('0 1 2 3 2 1 2 3'.fast(2))
  .chord('<Am F C G>')
  .voicing()
  .s('square')
  .lpf(2200)
  .decay(0.1)
  .sustain(0)
  .gain(0.15)
$: note('<[e5@3 d5] [c5@3 a4] [e5@3 g5] [d5@4]>')
  .s('triangle')
  .delay(0.4)
  .delaytime(0.45)
  .release(0.2)
  .gain(0.35)
  .mask('<0!4 1!4>')
all((x) => x.postgain(0.7))
```

## 7. Goa trance

The older form of psychedelic trance, from the beach parties in Goa around 1990. **Melody heavy**:
long winding lines in scales with a flat second and a major third (phrygian dominant), several
arpeggios on top of each other, warm analog acid sounds.

1. Kick on every beat, open hat between.
2. A rolling sixteenth bass on one root.
3. An acid arpeggio in E phrygian dominant.
4. A second line answering it, panned away, entering later.

```js title="goa.strudel"
// goa trance
// drums: RolandTR909, bass: sawtooth, lines: sawtooth and square
setcpm(145 / 4)

$: s('bd*4').bank('RolandTR909').gain(0.85)
$: s('[~ oh]*4').bank('RolandTR909').gain(0.25)
$: note('[~ e1 e1 e1]*4').s('sawtooth').lpf(450).decay(0.09).sustain(0).gain(0.7)
$: n('0 1 2 4 5 4 2 1 0 2 4 7 8 7 5 4')
  .scale('E3:phrygian:dominant')
  .s('sawtooth')
  .lpf(sine.range(500, 3000).slow(8))
  .lpq(10)
  .lpenv(2)
  .lpd(0.1)
  .lps(0)
  .decay(0.15)
  .sustain(0.1)
  .delay(0.3)
  .gain(0.28)
  .pan(0.3)
$: n('<[7 8 7 5 4 5 4 2]*2 [9 8 7 8 5 4 2 1]*2>')
  .scale('E4:phrygian:dominant')
  .s('square')
  .lpf(2500)
  .decay(0.1)
  .sustain(0)
  .delay(0.45)
  .gain(0.14)
  .pan(0.7)
  .mask('<0!4 1!4>')
```

## 8. Psytrance

What goa became in the later 1990s: **cleaner, tighter, less melodic**. The signature is the bass:
kick, then exactly three sixteenth bass notes, on one note for bars at a time. Above it, short
synthetic effects replace goa's long tunes.

1. A short, punchy kick on every beat.
2. The three note bass in the gaps, very short so kick and bass never overlap.
3. Offbeat hat and a snare or clap on two and four.
4. Zaps and squelches: random notes, a sweeping filter, delay.

```js title="psytrance.strudel"
// psytrance
// drums: RolandTR909, bass: sawtooth, effects: square and sawtooth
setcpm(143 / 4)

$: s('bd*4').bank('RolandTR909').decay(0.2).sustain(0).gain(0.95)
$: note('[~ f#1 f#1 f#1]*4')
  .s('sawtooth')
  .lpf(700)
  .lpenv(2)
  .lpd(0.06)
  .lps(0)
  .decay(0.08)
  .sustain(0)
  .gain(0.75)
$: s('[~ hh]*4').bank('RolandTR909').gain(0.35)
$: s('~ cp ~ cp').bank('RolandTR909').gain(0.25).mask('<0!4 1!4>')
$: n(irand(12).segment(16))
  .scale('F#4:phrygian')
  .s('square')
  .struct('~ ~ x ~ x x ~ x')
  .lpf(sine.range(600, 4000).slow(4))
  .lpq(12)
  .decay(0.06)
  .sustain(0)
  .delay(0.5)
  .delaytime(0.16)
  .gain(0.18)
  .mask('<0!2 1!6>')
all((x) => x.postgain(0.75))
```

## 9. Tech trance

Trance with techno's body: **harder drums, a tough offbeat bass, one repeated stab** where
classic trance has a sweet melody. Built for the peak of a club night.

1. Techno drums: driven kick, ride or open hat, clap.
2. A distorted bass on the offbeats.
3. A supersaw stab with a syncopated rhythm on one or two notes.
4. A noise riser before the stab returns.

```js title="tech-trance.strudel"
// tech trance
// drums: RolandTR909, bass: sawtooth, stab: supersaw, riser: white noise
setcpm(138 / 4)

$: s('bd*4').bank('RolandTR909').distort(0.5).gain(0.75)
$: s('~ cp ~ cp').bank('RolandTR909').gain(0.4)
$: s('[~ oh]*4').bank('RolandTR909').gain(0.3)
$: note('[~ g1]*4').s('sawtooth').lpf(500).distort(1.2).decay(0.18).sustain(0).gain(0.55)
$: note('<[g3,g4] [g3,g4] [g3,g4] [bb3,bb4]>')
  .struct('x ~ ~ x ~ ~ x ~')
  .s('supersaw')
  .lpf(sine.range(900, 4000).slow(8))
  .decay(0.15)
  .sustain(0)
  .delay(0.3)
  .gain(0.35)
  .mask('<1!6 0!2>')
$: s('white*16')
  .hpf(saw.range(500, 8000).slow(2))
  .decay(0.05)
  .sustain(0)
  .gain(saw.range(0, 0.2).slow(2))
  .mask('<0!6 1!2>')
all((x) => x.postgain(0.7))
```

## 10. Progressive trance

The patient one: **slower, smoother, long builds** with no sudden drop. Layers arrive one at a
time and filters open over many bars.

1. A soft kick and a light offbeat hat.
2. A round offbeat bass.
3. Long minor chords on a supersaw pad.
4. A plucked arpeggio whose filter opens across the whole loop, pumped against the kick.

`duckorbit` is the pump: each kick briefly turns down everything sent to orbit 2.

```js title="progressive-trance.strudel"
// progressive trance
// drums: RolandTR909, bass: sawtooth, pad: supersaw, pluck: sawtooth
setcpm(130 / 4)

$: s('bd*4').bank('RolandTR909').gain(0.75).duckorbit(2).duckattack(0.2).duckdepth(0.7)
$: s('[~ hh]*4').bank('RolandTR909').gain(0.3).mask('<0!2 1!14>')
$: note('<[~ a1]*4 [~ a1]*4 [~ f1]*4 [~ g1]*4>')
  .s('sawtooth')
  .lpf(400)
  .decay(0.2)
  .sustain(0.2)
  .gain(0.55)
  .orbit(2)
$: chord('<Am Am F G>')
  .voicing()
  .s('supersaw')
  .lpf(sine.range(500, 2500).slow(16))
  .attack(0.3)
  .release(0.6)
  .room(0.5)
  .gain(0.2)
  .orbit(2)
$: n('0 2 4 7 4 2'.fast(2))
  .scale('<A3:minor A3:minor F3:lydian G3:mixolydian>')
  .s('sawtooth')
  .lpf(saw.range(400, 4000).slow(16))
  .lpq(5)
  .decay(0.14)
  .sustain(0)
  .delay(0.4)
  .gain(0.3)
  .orbit(2)
  .mask('<0!4 1!12>')
```

## Pairs that get confused

| Pair                               | The difference                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| Techno and acid techno             | Acid is built around one resonant 303 line. Plain techno can have none.         |
| Breakbeat and drum and bass        | Both use breaks. Drum and bass is about 40 BPM faster and led by the sub.       |
| Drum and bass and liquid funk      | Same drums and tempo. Liquid swaps the Reese for chords and a tune.             |
| Goa and psytrance                  | Goa is melodic and warm. Psytrance is a strict kick and bass grid with effects. |
| Tech trance and techno             | Tech trance keeps trance builds and supersaws; techno stays flat and dry.       |
| Tech trance and progressive trance | Tech hits hard with stabs; progressive unfolds slowly with pads.                |

## What to try next

- Change one thing at a time: the tempo, then the drums, then the bass. You will hear which one
  carries the genre.
- Swap the bass lines of psytrance and tech trance and listen to the style change.
- Open the preset tab: it names what a techno, trance, drum and bass, breakbeat or synthwave
  pattern is still missing.
- Render an example and read it without listening, as in [Checking a sound](./sound-check.md).
