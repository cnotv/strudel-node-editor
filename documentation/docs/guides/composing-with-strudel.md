---
sidebar_position: 34
---

# Composing with Strudel: from first beat to finished song

A course for a person who wants to write songs, not just loops. Each chapter teaches one
skill, shows a short pattern you can paste into the editor, and ends with an exercise. The
last chapters take apart three songs from this editor (Uptown Strut, Acid Doom and Psy Funk
Jazz) and give you a method for writing your own.

Press `ctrl+enter` to play and `ctrl+.` to stop. Every example is meant to be changed.

A condensed 18 page version with one exercise per page is a [PDF mini book](/files/compose-with-strudel.pdf).

## Where this course comes from

Nothing here replaces the sources below. This page orders them into one path and adds the
composing habits the editor's own songs use.

| Source                                                                                                                                | Use it for                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [Strudel getting started](https://strudel.cc/workshop/getting-started/)                                                               | The official interactive workshop, the best first hour                              |
| [Strudel first sounds](https://strudel.cc/workshop/first-sounds)                                                                      | Samples, sequences and the play and stop keys                                       |
| [Mini notation reference](https://strudel.cc/learn/mini-notation)                                                                     | Every symbol of the pattern language, with examples                                 |
| [Audio effects](https://strudel.cc/learn/effects/)                                                                                    | Filters, envelopes, delay, reverb, sidechain                                        |
| [Time modifiers](https://strudel.cc/learn/time-modifiers/)                                                                            | `fast`, `slow`, `euclid`, `ply`, `swing` and the other ways to bend time            |
| [Strudel Learning Course gist](https://gist.github.com/therebelrobot/fe161e21a8bffc5325891d7ad62ec49b)                                | A ten module self study path from a drum hit to a full performance                  |
| [Switch Angel on YouTube](https://www.youtube.com/@Switch-Angel)                                                                      | Process videos that show a whole track grown live, trance, techno and drum and bass |
| [Music Hack Space, live coding in Strudel with Lizzie Wilson](https://musichackspace.org/courses/live-coding-compositions-in-strudel) | A paid course on building compositions live                                         |
| [Hackaday on live coding techno](https://hackaday.com/2025/10/16/live-coding-techno-with-strudel)                                     | A short overview of why the pattern model works                                     |

Watch one Switch Angel video after chapter 6. You will recognise every move: a few lines,
a filter that opens, a layer added every few bars.

## Chapter 1: the cycle

Strudel loops a pattern over a **cycle**. Whatever you write inside one pair of quotes is
squeezed into one cycle, so adding a step makes every step shorter.

```js
s('bd sd') // two sounds in one cycle
s('bd sd cp hh') // four sounds, each half as long
```

Tempo is cycles per minute. This editor's songs treat one cycle as one bar of four beats, so
write the tempo as beats per minute divided by four:

```js
setcpm(120 / 4) // 120 BPM, one bar per cycle
```

Counting in bars is the habit that makes arrangement easy later: "eight cycles" means "eight
bars".

**Exercise.** Make `s("bd sd")` play twice as many sounds without typing another word, using
`.fast(2)`. Then undo it and use `*2` inside the quotes instead.

## Chapter 2: mini notation

The text inside the quotes is a small language. Learn these ten symbols and you can write
nearly any rhythm.

| Symbol  | Meaning                         | Example               |
| ------- | ------------------------------- | --------------------- |
| space   | next step in the cycle          | `s("bd sd")`          |
| `~`     | a rest                          | `s("bd ~ sd ~")`      |
| `[ ]`   | a group that shares one step    | `s("bd [sd sd]")`     |
| `*`     | repeat faster                   | `s("hh*8")`           |
| `/`     | stretch over several cycles     | `note("[c e g b]/2")` |
| `< >`   | one item per cycle, in turn     | `note("<c e g b>")`   |
| `,`     | play together (a chord)         | `note("c3,e3,g3")`    |
| `@`     | hold for more steps             | `note("c3@3 e3")`     |
| `!`     | repeat without speeding up      | `note("c3!2 e3")`     |
| `(3,8)` | a Euclidean rhythm, 3 hits in 8 | `s("bd(3,8)")`        |

Two symbols add chance: `?` drops an event at random and `|` picks one option at random.
Use them late in a song for life, never in the groove that has to hold.

```js
s('hh*8?') // each hat may drop out
s('hh*8?0.3') // drop about 30 percent of them
note('c3 | e3 | g3') // one of three notes, chosen at random
```

The `< >` bracket is the most useful one for composing. `"<A9 A9 E9 E9>"` is a four bar chord
plan in one line.

**Exercise.** Write a hi hat that plays eight steps, with the fourth and eighth as rests, then
turn it into an offbeat hat with `[~ hh]*4`.

## Chapter 3: drums that groove

A beat is a few layers, each in its own `$:` block so you can mute one by commenting it.

```js
setcpm(100 / 4)
$: s('bd ~ ~ bd ~ ~ bd ~').bank('RolandTR909')
$: s('~ sd ~ sd').bank('RolandTR909').gain(0.9)
$: s('hh*16').gain('[.5 .25 .4 .25]*4')
```

What makes it groove rather than tick:

- **Accents.** The hat above gets a gain pattern, loud then quiet. Equal volume is robotic.
- **Ghost notes.** Uptown Strut adds a snare at gain `.1` between the real hits. You feel it,
  you barely hear it.
- **Euclidean fills.** `s("perc(5,8)")` gives an uneven pattern that still repeats cleanly.
- **Swing.** `.swingBy(1/3, 4)` pushes the off steps late.
- **Space.** Leave steps empty. Drums that fill every slot leave no room for the bass.

One line for each case above, to paste into its own `$:` block:

```js
// Accents: loud then quiet
s('hh*16').gain('[.5 .25 .4 .25]*4')

// Ghost notes: a snare at gain .1 between the real hits
s('sd*16').gain('0 0 0 0 0 .1 0 .1 0 .1 0 0 0 .1 .1 0')

// Euclidean fill: five hits spread over eight steps
s('perc(5,8)')

// Swing: the off steps pushed late
s('hh*8').swingBy(1 / 3, 4)

// Space: a sparse kick leaves room for the bass
s('bd ~ ~ ~ bd ~ ~ ~')
```

**Exercise.** Write a half time beat: kick on 1, snare on 3, hats on every eighth, and one
ghost snare at gain `.15`.

## Chapter 4: melody and scales

`note("c4 e4 g4")` plays pitches by name. `n("0 2 4")` plus a scale plays steps of a scale,
which is safer: every number lands in key.

```js
n('0 2 4 7 4 2').scale('D4:dorian').s('sawtooth').lpf(1800)
```

A melody that sticks has three parts:

1. **A motif.** Two to four bars, a rhythm and a contour. Play it, repeat it, then change its
   ending. This is the one idea the listener hums.
2. **Repetition with a twist.** `.every(4, x => x.add(7))` or `.off(1/8, x => x.add(7))` copies
   the line a fifth up (7 semitones, on note names) and a little late. On scale steps from `n()`,
   a fifth is `add(4)`.
3. **Rests.** Phrases breathe. A line that never stops is a scale run, not a melody.

One line for each part:

```js
// Motif: a short rhythm and contour
const motif = n('0 2 4 ~ 4 2 0 ~').scale('D4:dorian')

// Twist: the same line again, a fifth up and an eighth late
motif.off(1 / 8, (x) => x.add(4))

// Rests: the phrase breathes
n('0 ~ 2 ~ 4 ~ ~ ~').scale('D4:dorian')
```

Which scale to pick, and why, is the next chapter.

**Exercise.** Write a four note motif, then play it again one step higher on the second bar
with `.add`.

## Chapter 5: scales and modes

A scale is the set of notes a song is allowed to use. Choose it before you write a note, because
it sets the mood more than the tempo or the sound does.

### A mode is a scale with a different home

Play the white keys from C to C and you have C major: C D E F G A B. Play the same keys from D
to D and you have **D dorian**: D E F G A B C. Same notes, different home note, different
feeling. Starting on each of the seven notes gives the seven modes.

| Mode              | Steps from the root | Against plain major or minor | Mood                       | Reach for it in                               |
| ----------------- | ------------------- | ---------------------------- | -------------------------- | --------------------------------------------- |
| `ionian` (major)  | 1 2 3 4 5 6 7       | the major scale              | bright, settled            | pop, folk, bright house, children's tunes     |
| `dorian`          | 1 2 b3 4 5 6 b7     | minor with a raised 6th      | cool, soulful, hopeful     | funk, jazz, house, soul, lofi, boom bap       |
| `phrygian`        | 1 b2 b3 4 5 b6 b7   | minor with a lowered 2nd     | dark, tense, Spanish       | doom, metal, psytrance, flamenco, film menace |
| `lydian`          | 1 2 3 #4 5 6 7      | major with a raised 4th      | floating, wonder           | film scores, ambient, dream pop               |
| `mixolydian`      | 1 2 3 4 5 6 b7      | major with a lowered 7th     | relaxed, bluesy, swagger   | funk, blues rock, reggae, Celtic tunes        |
| `aeolian` (minor) | 1 2 b3 4 5 b6 b7    | the natural minor scale      | sad, serious               | techno, trance, synthwave, trap, ballads      |
| `locrian`         | 1 b2 b3 4 b5 b6 b7  | minor with a lowered 5th     | unstable, no place to rest | rarely a home; a tense passage in metal       |

A `b` before a number means a semitone lower than in the major scale, a `#` a semitone higher.

The same six step motif in each mode, all rooted on D so you can compare them:

```js
n('0 2 4 6 4 2').scale('D:ionian') // bright, settled
n('0 2 4 6 4 2').scale('D:dorian') // cool, soulful
n('0 2 4 6 4 2').scale('D:phrygian') // dark, tense
n('0 2 4 6 4 2').scale('D:lydian') // floating
n('0 2 4 6 4 2').scale('D:mixolydian') // bluesy, relaxed
n('0 2 4 6 4 2').scale('D:aeolian') // sad, serious
n('0 2 4 6 4 2').scale('D:locrian') // unstable
```

Other scales you will meet:

| Scale                      | Strudel name          | Sound                                     | Reach for it in                       |
| -------------------------- | --------------------- | ----------------------------------------- | ------------------------------------- |
| major pentatonic (5 notes) | `C:major:pentatonic`  | open, happy, no wrong notes               | folk, country, easy hooks             |
| minor pentatonic (5 notes) | `A:minor:pentatonic`  | rock and blues, safe                      | stoner rock, blues, doom riffs        |
| blues                      | `A:blues`             | minor pentatonic plus a bent fifth        | blues, rock, funk bass lines          |
| harmonic minor             | `A:harmonic:minor`    | minor with a raised 7th, dramatic         | trance arpeggios, neoclassical, tango |
| phrygian dominant          | `E:phrygian:dominant` | Arabic or flamenco, a major 3rd over a b2 | psytrance leads, surf, film exotica   |
| melodic minor              | `A:melodic:minor`     | minor that sounds smooth going up         | jazz solos, thrillers                 |
| whole tone                 | `C:whole:tone`        | dreamy, no home note                      | dream sequences, transitions          |

In a scale name Strudel wants a colon where the name has a space, so `minor pentatonic`
becomes `minor:pentatonic`.

One line for each:

```js
n('0 1 2 3 4 3 2 1').scale('C4:major:pentatonic') // open, folk
n('0 1 2 3 4 3 2 1').scale('A3:minor:pentatonic') // rock riff
n('0 1 2 3 4 5 4 2').scale('A3:blues') // blues bend note included
n('0 2 4 6 7 6 4 2').scale('A3:harmonic:minor') // dramatic raised 7th
n('0 1 2 3 4 3 2 1').scale('E3:phrygian:dominant') // flamenco, psytrance lead
n('0 2 4 6 7 8 9 7').scale('A3:melodic:minor') // smooth jazz line
n('0 1 2 3 4 5 4 2').scale('C4:whole:tone') // dreamy, no home
```

### Hear the difference

Keep the root and change one word. This is the fastest way to learn the modes.

```js
$: n('0 2 4 6 4 2 0 -1').scale('D:dorian').s('sawtooth').lpf(1800)
```

Replace `dorian` with `aeolian`, then `phrygian`, then `lydian`. Only one or two notes move,
and the whole mood moves with them. D dorian has a B natural; D aeolian has a Bb; D phrygian
has an Eb and a Bb.

### Which one to choose

Ask what you want the listener to feel, then take the first match:

- **Minor, but not sad.** Dorian. It is the minor mode with a lift.
- **Menacing, heavy, hypnotic.** Phrygian. The note a semitone above the root does the work.
- **Major, but not cheesy.** Mixolydian for swagger, lydian for wonder.
- **Sad, serious, driving.** Aeolian, the plain minor scale.
- **No idea yet.** Minor pentatonic. Five notes, nothing clashes.
- **A hook that sounds exotic.** Harmonic minor or phrygian dominant, sparingly.

By style, as a tendency and not a rule:

| Style              | First choice               | Second choice                |
| ------------------ | -------------------------- | ---------------------------- |
| Funk               | dorian, mixolydian         | blues                        |
| Jazz               | dorian, mixolydian         | lydian                       |
| House              | dorian, aeolian            | minor pentatonic             |
| Techno             | aeolian, phrygian          | minor pentatonic             |
| Trance             | aeolian                    | harmonic minor               |
| Psytrance          | phrygian                   | harmonic minor               |
| Doom, stoner rock  | minor pentatonic, phrygian | blues, aeolian               |
| Synthwave          | aeolian                    | ionian                       |
| Lofi, boom bap     | dorian                     | ionian with major 7th chords |
| Reggae, dub        | aeolian                    | mixolydian                   |
| Cinematic, ambient | lydian, aeolian            | whole tone                   |
| Pop                | ionian, aeolian            | mixolydian                   |

A starting line for each style, with its first scale:

```js
n('0 ~ 0 3 ~ 4 ~ 6').scale('E2:dorian').s('gm_slap_bass_1') // funk
n('0 2 4 6 5 3 1 ~').scale('D4:dorian').s('gm_epiano1') // jazz
n('0 ~ 2 ~ 4 ~ 2 ~').scale('A3:dorian').s('sawtooth').lpf(1200) // house
n('0 0 ~ 0 1 ~ 0 ~').scale('E2:phrygian').s('sawtooth').lpf(500) // techno
n('0 2 4 7 4 2 0 2').scale('A3:aeolian').s('sawtooth').lpf(2500) // trance
n('[~ 0 1 0]*4').scale('E2:phrygian').s('sawtooth').lpf(450) // psytrance
n('0 ~ 0 3 ~ 2 ~ ~').scale('E2:minor:pentatonic').s('square').distort(1.2) // doom, stoner rock
n('0 2 4 7 4 2').scale('A3:aeolian').s('sawtooth').lpf(1800) // synthwave
n('0 2 4 6 4 2 ~ ~').scale('F3:ionian').s('gm_epiano1') // lofi, boom bap
n('0 ~ ~ 0 ~ ~ 3 ~').scale('G2:aeolian').s('sine') // reggae, dub
n('0 2 4 6 ~ ~ ~ ~').scale('C3:lydian').s('gm_string_ensemble_1') // cinematic, ambient
n('0 2 4 2 5 4 2 0').scale('C4:ionian').s('piano') // pop
```

### Why it works

Every mode has a **characteristic note**, the one that differs from plain major or minor. That
note is what the ear hears as the mode:

- dorian: the natural 6th over a minor chord (a B over D minor)
- phrygian: the b2 (an F over E)
- lydian: the #4 (an F# over C)
- mixolydian: the b7 (an F over G)

Each one as a line that lands on its characteristic note:

```js
n('0 2 4 5 ~ ~ ~ ~').scale('D4:dorian') // ends on the B, the natural 6th
n('0 1 0 ~ 0 1 2 ~').scale('E4:phrygian') // leans on the F, the b2
n('0 2 3 4 ~ ~ ~ ~').scale('C4:lydian') // lifts to the F#, the #4
n('4 5 6 7 ~ ~ ~ ~').scale('G4:mixolydian') // passes the F, the b7
```

Use it on purpose. Land on it, make it the top note of the hook, or play a chord built on it.
Each mode also has a signature chord move, the same note turned into harmony:

| Mode       | Signature move                      | Example in a key |
| ---------- | ----------------------------------- | ---------------- |
| dorian     | minor chord up to the major IV      | `Dm9` to `G13`   |
| phrygian   | root up a semitone to the major bII | `Em` to `F`      |
| lydian     | root up a tone to the major II      | `Cmaj7` to `D`   |
| mixolydian | root down a tone to the major bVII  | `G` to `F`       |
| aeolian    | bVI then bVII                       | `Am` `F` `G`     |

```js
chord('<Dm9 G13>').voicing() // dorian: minor up to the major IV
chord('<Em F>').voicing() // phrygian: up a semitone to the major bII
chord('<Cmaj7 D>').voicing() // lydian: up a tone to the major II
chord('<G F>').voicing() // mixolydian: down a tone to the major bVII
chord('<Am F G>').voicing() // aeolian: bVI then bVII
```

A mode is made by the chords and the melody together. If the melody uses D dorian but the chords
go `Dm` then `Bb`, the Bb pulls the ear to aeolian. Keep the chords and the scale in one mode.

The three songs in this editor use them this way: Psy Funk Jazz stays in D dorian (`Dm9 G13
Cmaj9 Fmaj7` are all D dorian chords), Acid Doom's `Em` to `F` is the phrygian bII, and Uptown
Strut's `A9 E9 B9` are all dominant chords, the mixolydian and blues family.

### Write it in Strudel

`n()` plays steps of a scale, counted from 0 at the root. `7` is an octave up, negative numbers
go below the root. Put the octave in the scale name: `D2:dorian` for a bass, `D4:dorian` for a
lead.

Name the mode once, then derive everything from it, as you did with the chord plan:

```js
setcpm(100 / 4)
const mode = 'dorian'

$: n('0 ~ 0 4 ~ 0 -3 ~')
  .scale('D2:' + mode)
  .s('sawtooth')
  .lpf(500) // bass
$: n('0 2 4 6 4 2 0 -1')
  .scale('D4:' + mode)
  .s('gm_epiano1')
  .room(0.3) // lead
$: chord('<Dm9 G13 Cmaj9 Fmaj7>').voicing().s('gm_epiano1').gain(0.4) // chords in the same mode
```

Change `"dorian"` to `"phrygian"` and the bass and lead both move together; then change the
chord line to match (`Dm Eb`, for example) so the harmony agrees.

More ways to use it:

- **Change mode inside the song** for a section contrast. The scale is a pattern, so
  `.scale("<D:dorian D:aeolian>/4")` plays four bars in dorian, then four in aeolian.
  Going from dorian to aeolian darkens a section; going the other way brightens it.
- **Move a motif along the scale** with `scaleTranspose`:
  `n("0 2 4").scale("D:dorian").scaleTranspose("<0 2 -1 1>")` plays the same shape from a new
  step each bar and keeps every note in key.
- **Use the pentatonic as a safety net.** `n("0 1 2 3 4").scale("D:minor:pentatonic")` never
  clashes with the chords above it.
- **Spell the key in the chord plan too.** Chords from the same mode (the table above) keep
  bass, lead and pad in agreement.

One line for each of the four:

```js
// Change mode inside the song: four bars of dorian, then four of aeolian
n('0 2 4 6 4 2 0 -1').scale('<D:dorian D:aeolian>/4')

// Move a motif along the scale
n('0 2 4').scale('D:dorian').scaleTranspose('<0 2 -1 1>')

// Pentatonic as a safety net over any chord
n('0 1 2 3 4').scale('D:minor:pentatonic')

// Chords from the same mode as the melody
chord('<Dm9 G13 Cmaj9 Fmaj7>').voicing()
```

**Exercise.** Write one four bar motif in D dorian, then play it in `phrygian`, `lydian` and
`aeolian` by changing one word. Write one sentence for each on what changed. Then pick a
style from the table, choose its first scale and write the signature chord move for it.

## Chapter 6: harmony and the chord plan

This is the habit that separates songs from loops: **write the chord plan once and derive
everything from it.**

```js
const plan = '<Em F Em Bb>' // one chord a bar

$: chord(plan).dict('ireal').voicing().s('gm_string_ensemble_1') // the pad
$: plan.rootNotes(2).struct('x ~ ~ x x ~ ~ ~').note().s('square') // the bass
$: chord(plan).dict('ireal').voicing().arp('0 2 1 3').s('sawtooth') // the arpeggio
```

Because the pad, bass and arpeggio all read `plan`, they can never disagree. Change one
chord and the whole song follows.

Progressions worth stealing:

| Mood           | Chords (in E)         | Heard in      |
| -------------- | --------------------- | ------------- |
| Dark, driving  | `Em F Em Bb`          | Acid Doom     |
| Funk, jazz     | `A9 E9 B9`            | Uptown Strut  |
| Cool, floating | `Dm9 G13 Cmaj9 Fmaj7` | Psy Funk Jazz |
| Epic           | `Em C G D`            | most trance   |

```js
chord('<Em F Em Bb>').dict('ireal').voicing() // dark, driving
chord('<A9 E9 B9>').voicing() // funk, jazz
chord('<Dm9 G13 Cmaj9 Fmaj7>').voicing() // cool, floating
chord('<Em C G D>').voicing() // epic
```

Extended chords (`9`, `13`, `maj9`) sound jazzy. Plain triads sound like pop and rock.

**Exercise.** Make a four bar plan, then write a pad, a bass and an arpeggio from it without
typing a note name twice.

## Chapter 7: bass

The bass decides whether the track feels alive. Three rules:

- **Answer the kick.** Put bass notes between kicks, not on top of every one.
- **Give it its own rhythm.** Roots on the downbeat are a pad. Use `struct` to set the rhythm.
- **Outline the chord.** Root, fifth, an approach note, then the next root.

```js
// Answer the kick: bass on the steps between kicks
$: s('bd ~ ~ ~ bd ~ ~ ~')
$: note('~ e2 e2 ~ ~ e2 e2 ~').s('sawtooth').lpf(500)

// Its own rhythm: struct sets where the bass plays
$: note('e2').struct('x ~ ~ x ~ x ~ ~').s('sawtooth').lpf(500)

// Outline the chord: root, fifth, approach note, next root
$: note('e2 b2 d3 e2').s('sawtooth').lpf(600)
```

Two bass types appear in this editor's songs:

```js
// psytrance rolling bass: three sixteenths between kicks
plan.rootNotes(2).struct('[~ x x x]*4').note().s('sawtooth').lpf(450)

// funk slap bass: a written line with octave jumps and passing notes
note('e1 ~ ~ e2 ~ ~ e1 ~ b1 ~ d2 ~ e2 ~ g1 g#1').s('gm_slap_bass_1')
```

**Exercise.** Take the beat from chapter 3 and write a bass that never plays on a kick hit.

## Chapter 8: sound design and movement

A sound that never changes gets boring in eight seconds. Three tools make it move.

**A filter that opens and closes.** The cheapest way to make a loop feel alive:

```js
.lpf(sine.range(250, 1400).slow(8))   // the cutoff glides between two values, once per 8 cycles
.lpq(8)                               // resonance: a sharper, more acid sweep
```

**An envelope.** `decay`, `sustain`, `attack` and `release` shape each note. Short decay and
`sustain(0)` gives a pluck; a slow `attack` gives a pad that swells.

**Space.** `room` is reverb, `delay` is echo. A little goes a long way; put more on the lead
and none on the kick and bass.

Also try `pan`, `distort`, `crush`, and `jux(rev)` for a stereo trick.

One line for each tool:

```js
// Envelope: a pluck, then a pad
note('c3 e3 g3').s('sawtooth').decay(0.1).sustain(0)
note('c3,e3,g3').s('sawtooth').attack(0.8).release(1).lpf(900)

// Space: reverb, then echo
note('c4 e4 g4').s('gm_epiano1').room(0.5)
note('c4 e4 g4').s('gm_epiano1').delay(0.25).delaytime(0.1875).delayfeedback(0.4)

// The extras
note('c3 e3 g3 b3').s('sawtooth').pan(sine.slow(4))
note('c3 e3 g3 b3').s('sawtooth').jux(rev)
note('c2 c2 g2 c2').s('sawtooth').distort(2)
s('hh*8').crush(6)
```

**Exercise.** Give a saw bass a slow filter sweep, then give a second copy of it a faster one
at a quieter gain.

## Chapter 9: transform a pattern

Instead of writing a new bar, bend the one you have.

| Function           | What it does                                   | Example                                               |
| ------------------ | ---------------------------------------------- | ----------------------------------------------------- |
| `.rev()`           | plays the pattern backwards                    | `n("0 1 2 3").scale("C:major").rev()`                 |
| `.every(4, fn)`    | applies `fn` on every fourth cycle             | `s("hh*8").every(4, x => x.fast(2))`                  |
| `.sometimes(fn)`   | applies `fn` to about half the events          | `s("bd*4").sometimes(x => x.ply(2))`                  |
| `.off(1/8, fn)`    | layers a shifted copy of the pattern on itself | `n("0 2 4").scale("C:major").off(1/8, x => x.add(2))` |
| `.ply(2)`          | repeats each event                             | `s("bd sd").ply(2)`                                   |
| `.iter(4)`         | rotates the start point each cycle             | `n("0 1 2 3").scale("C:major").iter(4)`               |
| `.linger(.25)`     | loops only the first quarter                   | `n("0 1 2 3 4 5 6 7").scale("C:major").linger(.25)`   |
| `.swingBy(1/3, 4)` | delays every other step                        | `s("hh*8").swingBy(1/3, 4)`                           |

`.every(4, x => x.fast(2))` on a hi hat gives a fill every fourth bar for free. This is how a
four bar loop stays interesting for thirty.

**Exercise.** Add a fill to the kick with `.every(8, ...)`.

## Chapter 10: form

A song is sections that differ. Everything so far made a loop; form is what makes it a song.

The editor's songs use two tools:

- **`arrange`** lays out sections in order, each with its length in bars:

  ```js
  arrange([8, intro], [16, groove], [8, breakdown], [16, drop], [4, outro])
  ```

- **`.mask`** switches a layer on and off by cycle. `.mask("<0 0 1 1 1 1 1 1>")` keeps a layer
  silent for two bars, then on.

Two ways to build a form. Acid Doom gives every role its own `arrange` row, so the kick plays
throughout while the acid arpeggio appears only in the drop. Psy Funk Jazz uses `.mask` to
bring layers in over eight bars: kick, then hats, then backbeat, then chords, then lead.

What makes sections feel different:

- **Density.** Fewer layers in the breakdown, all of them in the drop.
- **Register.** The lead climbs for the chorus.
- **Harmony.** Hold one chord in the intro, run the full progression after.
- **An arrival.** Remove the kick for a bar before the drop, so its return hits.

One line for each:

```js
// Density: a layer that joins in the third bar
s('hh*8').mask('<0 0 1 1>')

// Register: the lead climbs an octave (7 scale steps) for the chorus
n('0 2 4').scale('C4:major').add('<0 0 7 7>')

// Harmony: hold one chord, then run the full plan
chord('<Am Am Am Am F G C Em>').voicing()

// An arrival: the kick leaves for the last bar before the drop
s('bd*4').mask('<1 1 1 0>')
```

Always write an ending: a last chord, a fill, or a dropout. A loop that simply stops is
unfinished.

**Exercise.** Write a 32 bar song as four sections of eight, with the drums in from bar 1 and
the lead only in the last two sections.

## Chapter 11: mix and finish

- **Gain budget.** Eight loud layers clip. Set the kick and bass loudest, pads and leads
  quiet (`.gain(.3)`), then lower the whole stack with a final `.gain(.3)`.
- **Frequency room.** Roll the bass `lpf` down and hats `hpf` up so they do not fight.
- **Long samples.** A sample rings for its whole length unless you set `.clip(1)`. A busy part
  on a long sample stacks tails and distorts.
- **Sidechain.** The effects page covers `duckorbit` for pumping a pad under the kick.
- **Check muted.** `node scripts/strudel-check.mjs` renders a pattern and writes a
  spectrogram, so you can inspect a mix without playing it. See
  [Checking a sound without listening](./sound-check.md).

One line for each:

```js
// Gain budget: loud kick and bass, quiet pad, one gain on the whole stack
stack(
  s('bd*4').gain(0.9),
  note('c2').s('sawtooth').gain(0.6),
  chord('<Am>').voicing().s('gm_string_ensemble_1').gain(0.3)
).gain(0.5)

// Frequency room: bass rolled down, hats rolled up
note('c2').s('sawtooth').lpf(400)
s('hh*16').hpf(6000)

// Long samples: stop the tail at the end of each event
s('pad').clip(1)

// Sidechain: the pad ducks under the kick
$: note('<c3 g3>').s('sawtooth').orbit(2)
$: s('bd*4').duckorbit(2).duckattack(0.2).duckdepth(1)
```

```sh
# Check muted: render and draw the spectrogram
node scripts/strudel-check.mjs my-song.strudel --out-dir out --url http://localhost:5317
```

## Chapter 12: three songs taken apart

Open each in the editor's Songs drawer and mute one `$:` block at a time. Listen for what
each layer adds.

### Uptown Strut, funk in E, 105 BPM

- **Plan.** `E9` for eight bars, then an eight bar vamp `A9 A9 E9 E9 B9 A9 E9 B9`, repeated.
  `arrange` stitches it.
- **Bass leads.** A slap bass line written note by note, with an octave jump on the fourth step
  and a passing note on the last.
- **Groove.** Kick pattern with gaps, snare on 2 and 4, and a quiet ghost snare layer.
- **Comping.** A clavinet and a muted guitar play the same chords on different rhythms
  (`struct`), so they interlock instead of doubling.
- **Form.** Three `mask` strings (`full`, `comp`, `kit`) define who plays when. The brass
  stabs appear in the second half. The last bar is one bass note.

```js
const vamp = '<A9 A9 E9 E9 B9 A9 E9 B9>'
const changes = arrange([8, 'E9'], [8, vamp], [8, 'E9'], [8, vamp])

// the slap bass line
note('e1 ~ ~ e2 ~ ~ e1 ~ b1 ~ d2 ~ e2 ~ g1 g#1').s('gm_slap_bass_1')
// the ghost snare
s('~ sd ~ ~ ~ ~ ~ sd ~ sd ~ ~ ~ ~ ~ sd').gain(0.1)
// two comping rhythms on the same chords
chord(changes).voicing().struct('~ x ~ x ~ ~ x ~ ~ x ~ x ~ ~ x ~').s('gm_clavinet')
chord(changes).voicing().struct('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~').s('gm_electric_guitar_muted')
```

### Acid Doom, psytrance doom, 145 BPM

- **One chord plan,** `<Em F Em Bb>`, feeds the rolling bass, the doom riff, the acid
  arpeggio, the wail and the pad.
- **Two basses.** A rolling sixteenth bass for the groove sections, a slow fuzz riff on the
  same roots for the breakdown. Same harmony, opposite energy.
- **Section table.** Intro 8, groove 16, breakdown 8, drop 16, outro 4, written as one
  `arrange` row per role.
- **Movement.** The acid arpeggio filter is `sine.range(500,3200).slow(4)`, a slow sweep
  across four bars.

```js
const plan = '<Em F Em Bb>'

// rolling bass for the groove, doom riff for the breakdown
plan.rootNotes(2).struct('[~ x x x]*4').note().s('sawtooth').lpf(450)
plan.rootNotes(2).struct('x ~ ~ x x ~ ~ ~').note().s('square').lpf(600).distort(1.2)

// the acid arpeggio with its slow filter sweep
chord(plan)
  .dict('ireal')
  .voicing()
  .arp('0 2 1 3 2 1 3 2')
  .s('sawtooth')
  .lpf(sine.range(500, 3200).slow(4))

// sections, one arrange row per role
arrange([8, kick], [16, kick], [8, silence], [16, kick], [4, kick])
```

### Psy Funk Jazz, D dorian, 145 BPM

- **Genre collision.** A psytrance kick and rolling bass under jazz chords (`Dm9 G13 Cmaj9
Fmaj7`), clavinet style chops and an electric piano lead.
- **Layers by mask.** Each part has an eight value `mask` string, so the track builds across
  eight bars: kick first, lead at bar 4, the sweep at bar 5.
- **Space.** The lead gets delay on a dotted eighth (`.delaytime(.1875)`), which fills the gaps
  between phrases.
- **Ghost notes.** A sixteenth snare line is almost silent, with only a few steps at gain
  `.15` to `.2`.

```js
// the kick leaves for the last bar
s('bd*4').bank('RolandTR909').mask('<1 1 1 1 1 1 1 0>')
// the lead joins in bar 4, with a dotted eighth delay
n('<[0 2 4 5] [7 6 4 2] [4 ~ 2 4] [0 ~ ~ -1]>')
  .scale('D4:dorian')
  .s('gm_epiano1')
  .delay(0.25)
  .delaytime(0.1875)
  .delayfeedback(0.4)
  .mask('<0 0 0 1 1 1 1 1>')
// the almost silent ghost snares
s('sd*16').bank('RolandTR909').gain('0 0 0 0 0 .2 0 .15 0 .2 0 0 0 .15 .2 0')
```

## Chapter 13: write your own

Use this order every time. Each step is a small, testable thing.

1. **Brief, one line.** Who plays, where, and what it must not sound like.
2. **Tempo and key.** `setcpm`, one scale, one chord plan as a `const`.
3. **Drums.** Kick, backbeat, one hat. Add a ghost layer last.
4. **Bass.** Its own rhythm, answering the kick.
5. **Harmony layer.** Pad or comping from the plan.
6. **Hook.** A motif of two to four bars. Sequence it, change its ending.
7. **Form.** Choose sections and bar counts, then `arrange` and `mask`.
8. **Movement.** One filter sweep, one fill with `every`, one effect that is not on all bars.
9. **Ending.** Decide how it stops.
10. **Mix.** Lower the stack gain until nothing clips, then check muted.

A small song with one line of code for each step:

```js
// 1 Brief: drums, bass, pad and a hook in a late night club; not a backing loop

// 2 Tempo, key and chord plan
setcpm(110 / 4)
const plan = '<Am7 Dm7 Am7 Em7>'

// 3 Drums: kick, backbeat, one hat
$: s('bd*4').bank('RolandTR909').gain(0.9)
$: s('~ sd').bank('RolandTR909').gain(0.6)
$: s('hh*8').bank('RolandTR909').gain(0.3).mask('<0 1 1 1>')

// 4 Bass: its own rhythm, answering the kick
$: plan.rootNotes(2).struct('~ x ~ x ~ x x ~').note().s('sawtooth').lpf(500).gain(0.6)

// 5 Harmony layer: the pad reads the same plan
$: chord(plan).voicing().s('gm_epiano1').gain(0.4)

// 6 Hook: a motif of four notes, changed at its end
$: n('0 2 4 7 4 2 ~ ~')
  .scale('A4:dorian')
  .s('gm_epiano1')
  .gain(0.35)
  // 7 Form: the hook joins in bar 3
  .mask('<0 0 1 1 1 1 1 0>')
  // 8 Movement: a shifted copy every fourth bar
  .every(4, (x) => x.off(1 / 8, (y) => y.add(4)))

// 9 Ending: the mask above silences the hook in the last bar
// 10 Mix: nothing above .9, the whole stack leaves headroom
```

### Recipes to start from

| Idea              | Tempo | Key and chords                | Drums                          | Bass                           |
| ----------------- | ----- | ----------------------------- | ------------------------------ | ------------------------------ |
| Late night house  | 122   | A minor, `Am7 Dm7 G Cmaj7`    | four on the floor, offbeat hat | sub with a short decay         |
| Dub reggae        | 70    | G minor, `Gm Cm`              | one drop: kick and snare on 3  | slow, long notes, lots of echo |
| Lofi hip hop      | 80    | F major 7ths, `Fmaj9 Em7 Am9` | swung kick and snare, soft hat | warm sine, behind the beat     |
| Breakbeat         | 135   | E minor, two chords           | chopped break with `iter`      | a reese of two detuned saws    |
| Cinematic ambient | 60    | D minor, `Dm9`                | none, or one slow pulse        | a held drone                   |

One starting pattern for each recipe:

```js
// Late night house
setcpm(122 / 4)
$: s('bd*4').bank('RolandTR909')
$: s('[~ oh]*4').bank('RolandTR909').gain(0.5)
$: chord('<Am7 Dm7 G Cmaj7>').voicing().s('gm_epiano1').gain(0.4)
$: n('0 ~ 0 ~ 3 ~ 2 ~').scale('A2:aeolian').s('sine').decay(0.15).sustain(0)
```

```js
// Dub reggae
setcpm(70 / 4)
$: s('~ ~ sd ~').gain(0.8)
$: note('g1 ~ ~ ~ c2 ~ ~ ~').s('sine').gain(0.8)
$: chord('<Gm Cm>')
  .voicing()
  .struct('~ x ~ x')
  .s('gm_electric_guitar_muted')
  .delay(0.5)
  .delaytime(0.375)
  .delayfeedback(0.6)
```

```js
// Lofi hip hop
setcpm(80 / 4)
$: s('bd ~ ~ [~ bd] ~ ~ bd ~')
  .swingBy(1 / 3, 4)
  .gain(0.8)
$: s('~ sd')
  .swingBy(1 / 3, 4)
  .gain(0.5)
$: s('hh*8').lpf(5000).gain(0.25)
$: chord('<Fmaj9 Em7 Am9 Dm9>').voicing().s('gm_epiano1').gain(0.4)
$: note('<f1 e1 a1 d1>').s('sine').late(0.02)
```

```js
// Breakbeat
setcpm(135 / 4)
$: s('bd hh sd hh bd bd sd hh').iter(4)
$: stack(note('e1').s('sawtooth').detune(-10), note('e1').s('sawtooth').detune(10))
  .lpf(600)
  .gain(0.5)
```

```js
// Cinematic ambient
setcpm(60 / 4)
$: chord('<Dm9>').voicing().s('gm_string_ensemble_1').attack(1).release(2).gain(0.4)
$: note('d2').s('sawtooth').lpf(200).gain(0.5)
$: s('bd').slow(2).gain(0.4)
```

### Ways to go beyond the three songs

- **Odd lengths.** Write a four bar chord plan against a three bar bass (polymeter): the two
  realign after twelve bars.
- **Key change.** Raise the last section by two semitones with `.add(2)` on every part.
- **Call and response.** One instrument plays a phrase, a second answers it in the rests.
- **Contrast of density.** A breakdown with only a pad and one quiet lead, then the full
  drop.
- **Remove, don't add.** If a section is flat, take a layer out before adding another.
- **A third genre.** Take the drum from one style, the chords from another, the bass from a
  third.

One line for each:

```js
// Odd lengths: a four bar plan against a three bar bass
$: chord('<Am F C G>').voicing().s('gm_epiano1')
$: note('<a1 f1 c2>').s('sawtooth').lpf(400)

// Key change: the last two of eight bars two semitones higher
$: note('c4 e4 g4 c5').add('<0!6 2!2>')

// Call and response: the second line answers in the first one's rests
$: note('c4 e4 g4 ~ ~ ~ ~ ~').s('gm_epiano1')
$: note('~ ~ ~ ~ g4 e4 c4 ~').s('gm_epiano1')

// Contrast of density: the drums sit out the breakdown, the pad stays
$: s('bd*4').mask('<0 0 1 1>')
$: chord('<Am F>').voicing().s('gm_string_ensemble_1').gain(0.3)

// Remove, don't add: switch a busy layer off for a bar
$: s('hh*16').mask('<1 1 1 0>')

// A third genre: house drums, jazz chords, dub bass
$: s('bd*4').bank('RolandTR909')
$: chord('<Dm9 G13 Cmaj9 Fmaj7>').voicing().s('gm_epiano1')
$: note('g1 ~ ~ ~ c2 ~ ~ ~').s('sine')
```

## Rules to keep

- One chord plan, written once.
- A hook, a bass with its own rhythm, at least two different sections, and an ending.
- Every layer in its own `$:` block, named in a comment.
- Lower the gain until nothing clips. Check muted when you need to.
- Fix the song's weakest layer, not the loudest.

For the rules the editor's hint tab enforces per style, see
[Writing a song in a Strudel style](./strudel-genres.md).
