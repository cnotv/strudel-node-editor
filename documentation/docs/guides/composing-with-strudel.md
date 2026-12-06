---
sidebar_position: 34
---

import AudioExample from '@site/src/components/AudioExample'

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

**Listen.**

<AudioExample name="01-cycle" label="A kick and snare with eight hi hats in one cycle" />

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

The `< >` bracket is the most useful one for composing. `"<A9 A9 E9 E9>"` is a four bar chord
plan in one line.

**Listen.**

<AudioExample name="02-mini-notation" label="A Euclidean kick, an offbeat hat and a chord note per cycle" />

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

**Listen.**

<AudioExample name="03-drums" label="The beat from this chapter, with ghost snares and hat accents" />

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
   the line a fifth up and a little late.
3. **Rests.** Phrases breathe. A line that never stops is a scale run, not a melody.

Which scale to pick, and why, is the next chapter.

**Listen.**

<AudioExample name="04-melody" label="A dorian motif with a shifted copy layered on it" />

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

### Hear the difference

Keep the root and change one word. This is the fastest way to learn the modes.

```js
$: n('0 2 4 6 4 2 0 -1').scale('D:dorian').s('sawtooth').lpf(1800)
```

Replace `dorian` with `aeolian`, then `phrygian`, then `lydian`. Only one or two notes move,
and the whole mood moves with them. D dorian has a B natural; D aeolian has a Bb; D phrygian
has an Eb and a Bb.

**Listen.** The same eight note motif over a D drone, one mode at a time:

<AudioExample name="05-mode-dorian" label="D dorian: minor with a lift" />

<AudioExample name="05-mode-aeolian" label="D aeolian: plain minor" />

<AudioExample name="05-mode-phrygian" label="D phrygian: dark, tense" />

<AudioExample name="05-mode-lydian" label="D lydian: floating" />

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

### Why it works

Every mode has a **characteristic note**, the one that differs from plain major or minor. That
note is what the ear hears as the mode:

- dorian: the natural 6th over a minor chord (a B over D minor)
- phrygian: the b2 (an F over E)
- lydian: the #4 (an F# over C)
- mixolydian: the b7 (an F over G)

Use it on purpose. Land on it, make it the top note of the hook, or play a chord built on it.
Each mode also has a signature chord move, the same note turned into harmony:

| Mode       | Signature move                      | Example in a key |
| ---------- | ----------------------------------- | ---------------- |
| dorian     | minor chord up to the major IV      | `Dm9` to `G13`   |
| phrygian   | root up a semitone to the major bII | `Em` to `F`      |
| lydian     | root up a tone to the major II      | `Cmaj7` to `D`   |
| mixolydian | root down a tone to the major bVII  | `G` to `F`       |
| aeolian    | bVI then bVII                       | `Am` `F` `G`     |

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

Extended chords (`9`, `13`, `maj9`) sound jazzy. Plain triads sound like pop and rock.

**Listen.**

<AudioExample name="06-harmony" label="A pad and a bass, both read from one chord plan" />

**Exercise.** Make a four bar plan, then write a pad, a bass and an arpeggio from it without
typing a note name twice.

## Chapter 7: bass

The bass decides whether the track feels alive. Three rules:

- **Answer the kick.** Put bass notes between kicks, not on top of every one.
- **Give it its own rhythm.** Roots on the downbeat are a pad. Use `struct` to set the rhythm.
- **Outline the chord.** Root, fifth, an approach note, then the next root.

Two bass types appear in this editor's songs:

```js
// psytrance rolling bass: three sixteenths between kicks
plan.rootNotes(2).struct('[~ x x x]*4').note().s('sawtooth').lpf(450)

// funk slap bass: a written line with octave jumps and passing notes
note('e1 ~ ~ e2 ~ ~ e1 ~ b1 ~ d2 ~ e2 ~ g1 g#1').s('gm_slap_bass_1')
```

**Listen.**

<AudioExample name="07-bass" label="A psytrance rolling bass between the kicks" />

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

**Listen.**

<AudioExample name="08-sound-motion" label="A bass with a slow filter sweep over eight bars" />

**Exercise.** Give a saw bass a slow filter sweep, then give a second copy of it a faster one
at a quieter gain.

## Chapter 9: transform a pattern

Instead of writing a new bar, bend the one you have.

| Function           | What it does                                   |
| ------------------ | ---------------------------------------------- |
| `.rev()`           | plays the pattern backwards                    |
| `.every(4, fn)`    | applies `fn` on every fourth cycle             |
| `.sometimes(fn)`   | applies `fn` to about half the events          |
| `.off(1/8, fn)`    | layers a shifted copy of the pattern on itself |
| `.ply(2)`          | repeats each event                             |
| `.iter(4)`         | rotates the start point each cycle             |
| `.linger(.25)`     | loops only the first quarter                   |
| `.swingBy(1/3, 4)` | delays every other step                        |

`.every(4, x => x.fast(2))` on a hi hat gives a fill every fourth bar for free. This is how a
four bar loop stays interesting for thirty.

**Listen.**

<AudioExample name="09-transform" label="A fill every fourth bar and a doubled kick, from one bar each" />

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

Always write an ending: a last chord, a fill, or a dropout. A loop that simply stops is
unfinished.

**Listen.**

<AudioExample name="10-form" label="A twelve bar version of the form: intro, groove, break, drop" />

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

**Listen.**

<AudioExample name="11-mix" label="A stacked mix with the gain lowered so nothing clips" />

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

### Acid Doom, psytrance doom, 145 BPM

- **One chord plan,** `<Em F Em Bb>`, feeds the rolling bass, the doom riff, the acid
  arpeggio, the wail and the pad.
- **Two basses.** A rolling sixteenth bass for the groove sections, a slow fuzz riff on the
  same roots for the breakdown. Same harmony, opposite energy.
- **Section table.** Intro 8, groove 16, breakdown 8, drop 16, outro 4, written as one
  `arrange` row per role.
- **Movement.** The acid arpeggio filter is `sine.range(500,3200).slow(4)`, a slow sweep
  across four bars.

### Psy Funk Jazz, D dorian, 145 BPM

- **Genre collision.** A psytrance kick and rolling bass under jazz chords (`Dm9 G13 Cmaj9
Fmaj7`), clavinet style chops and an electric piano lead.
- **Layers by mask.** Each part has an eight value `mask` string, so the track builds across
  eight bars: kick first, lead at bar 4, the sweep at bar 5.
- **Space.** The lead gets delay on a dotted eighth (`.delaytime(.1875)`), which fills the gaps
  between phrases.
- **Ghost notes.** A sixteenth snare line is almost silent, with only a few steps at gain
  `.15` to `.2`.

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

### Recipes to start from

| Idea              | Tempo | Key and chords                | Drums                          | Bass                           |
| ----------------- | ----- | ----------------------------- | ------------------------------ | ------------------------------ |
| Late night house  | 122   | A minor, `Am7 Dm7 G Cmaj7`    | four on the floor, offbeat hat | sub with a short decay         |
| Dub reggae        | 70    | G minor, `Gm Cm`              | one drop: kick and snare on 3  | slow, long notes, lots of echo |
| Lofi hip hop      | 80    | F major 7ths, `Fmaj9 Em7 Am9` | swung kick and snare, soft hat | warm sine, behind the beat     |
| Breakbeat         | 135   | E minor, two chords           | chopped break with `iter`      | a reese of two detuned saws    |
| Cinematic ambient | 60    | D minor, `Dm9`                | none, or one slow pulse        | a held drone                   |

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

## Rules to keep

- One chord plan, written once.
- A hook, a bass with its own rhythm, at least two different sections, and an ending.
- Every layer in its own `$:` block, named in a comment.
- Lower the gain until nothing clips. Check muted when you need to.
- Fix the song's weakest layer, not the loudest.

For the rules the editor's hint tab enforces per style, see
[Writing a song in a Strudel style](./strudel-genres.md).
