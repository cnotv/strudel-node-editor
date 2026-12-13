import type { StrudelExample } from '../../types'

export const cornerCrate: StrudelExample = {
  id: 'corner-crate',
  label: 'Corner Crate (boom-bap jazz rap)',
  code: `// Corner Crate: jazz rap on a boom-bap beat, in C minor
// Thirty-two bars: sample intro 4, verse 8, hook 8, verse 8, drop out 4.
// Instruments: drums AkaiMPC60, bass gm_acoustic_bass, guitar gm_electric_guitar_jazz, piano gm_epiano1
setcpm(90/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32).postgain(.7))

const verse = "<Cm9 Cm9 Fm9 G7b9>"
const hookChords = "<Ab^9 G7b9 Cm9 Bb13>"
const chords = arrange([4, verse], [8, verse], [8, hookChords], [8, verse], [3, hookChords], [1, "Cm9"])

const upright = "<[0 ~ ~ 0 ~ 3 5 ~] [~ 7 ~ 10 12 ~ 10 7] [0 ~ ~ 0 ~ 3 5 6] [0 ~ 7 ~ 4 ~ 2 1]>"
const turnaround = "[0 ~ 12 ~ 7 7 ~ 5]"
const bassLine = arrange([4, silence], [8, upright], [8, turnaround], [8, upright], [3, turnaround], [1, "0"])

const chop = "<[x ~ ~ ~ ~ ~ x x] [~ ~ ~ x ~ ~ ~ ~]>"
const pianoStruct = arrange([31, chop], [1, "x"])
const lick = "<~ [~ ~ g4 bb4 c5 ~ eb5 d5] ~ [~ b4 d5 f5 ab5 ~ g5 ~]>"
const hookLine = "<[c5 ~ eb5 ~ g5 f5 eb5 c5] [b4 ~ d5 ~ f5 ~ ~ ~] [bb4 ~ c5 ~ eb5 d5 c5 g4] [g4 ~ bb4 ~ d5 ~ ~ ~]>"
const guitarLine = arrange([4, lick], [8, lick], [8, hookLine], [8, lick], [3, hookLine], [1, "c5"])

$: stack(
  s("bd ~ ~ ~ ~ ~ ~ bd ~ bd bd ~ ~ ~ ~ ~").gain(.95),
  s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").gain(.7),
  s("hh*8").gain("[.35 .18]*4").swingBy(1/3, 4),
  s("~!15 oh").gain(.2)
).bank("AkaiMPC60").mask("<0!4 1!24 0!3 1>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_acoustic_bass").gain(1).swingBy(1/4, 4)
$: note(guitarLine).s("gm_electric_guitar_jazz").gain(.42).room(.25).swingBy(1/4, 4)
$: chord(chords).voicing().struct(pianoStruct).s("gm_epiano1").decay(.5).sustain(.15).gain(.4).room(.2)`
}
