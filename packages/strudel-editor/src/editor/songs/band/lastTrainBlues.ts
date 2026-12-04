import type { StrudelExample } from '../../types'

export const lastTrainBlues: StrudelExample = {
  id: 'last-train-blues',
  label: 'Last Train Blues (slow blues)',
  code: `// Last Train Blues: a slow twelve-bar blues in A, in triplets
// Twenty-eight bars: turnaround intro 2, guitar chorus 12, piano chorus 12, ending 2.
// Instruments: drums default kit, bass gm_electric_bass_finger, guitar gm_overdriven_guitar, piano piano
setcpm(64/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 28).postgain(.75))

const twelve = "<A7 D9 A7 A7 D9 D9 A7 A7 E9 D9 A7 E7>"
const chords = arrange([2, "<D9 E7>"], [12, twelve], [12, twelve], [2, "<E9 A9>"])

const roll = "<[0 ~ 0 4 ~ 4 7 ~ 7 9 ~ 7] [10 ~ 10 9 ~ 9 7 ~ 7 4 ~ 4]>"
const bassLine = arrange([2, roll], [12, roll], [12, roll], [1, roll], [1, "0"])

const cry = "<[~@3 e4 g4 a4 c5@3 a4@3] [c5@2 a4 g4@3 ~@6] [~@3 a4 c5 d5 eb5 d5 c5 a4@3] [g4 a4@5 ~@6] [~@3 d5@3 f5@2 d5 c5@3] [a4@6 ~@3 g4 a4 c5] [e5@3 d5 c5 a4 g4@3 e4@3] [a4@9 ~@3] [b4@2 d5 e5@3 g5@3 e5@3] [d5@2 c5 a4@3 f#4@3 a4@3] [c5 a4 g4 e4@3 g4 a4 ~@3] [~@3 e5@3 d5@3 b4@3]>"
const stabs = "<[~@2 x] ~ [~@2 x] [~ x ~]>"
const guitarLine = arrange([2, silence], [12, note(cry)], [12, chord(twelve).voicing().struct("[~ ~ x]*2")], [1, note("[e5@3 d5@3 c5@3 b4@3]")], [1, note("[c#4,g4,a4]")])
const backing = "[x x x]*4"
const fills = "<[a4 c5 c#5 e5@3 a5@3 g5@3] [f#5@2 e5 c5@3 a4@3 ~@3]>"
const pianoPart = arrange([2, chord("<D9 E7>").voicing().struct(backing)], [12, chord(twelve).voicing().struct(backing)], [12, note(fills)], [1, chord("E9").voicing()], [1, chord("A9").voicing()])

$: stack(
  s("bd ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~").gain(.7),
  s("~ ~ ~ sd ~ ~ ~ ~ ~ sd ~ ~").gain(.45).room(.4),
  s("hh*12").gain("[.3 .1 .2]*4")
).mask("<0!2 1!25 0>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").gain(.9)
$: guitarLine.s("gm_overdriven_guitar").lpf(2600).gain(.28).room(.4)
$: pianoPart.s("piano").clip(1).release(.3).gain(.45).room(.3)`
}
