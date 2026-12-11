import type { StrudelExample } from '../../types'

export const rooftopStrut: StrudelExample = {
  id: 'rooftop-strut',
  label: 'Rooftop Strut (jazz-funk)',
  code: `// Rooftop Strut: smooth jazz funk in E minor
// Thirty-two bars: intro 4, groove 8, hook 8, groove 8, ending 4.
// Instruments: drums RolandTR707, bass gm_slap_bass_1, guitar gm_electric_guitar_muted, piano gm_epiano1
setcpm(96/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32).postgain(.9))

const groove = "<Em9 Em9 A13 A13>"
const hookChords = "<C^9 B7b9 Em9 A13>"
const chords = arrange([4, groove], [8, groove], [8, hookChords], [8, groove], [3, hookChords], [1, "Em9"])

const pop = "<[0 ~ ~ 12 ~ ~ 0 ~ 10 ~ 12 ~ ~ 7 ~ 10] [0 ~ 0 ~ 12 ~ ~ 10 ~ 7 ~ ~ 5 6 7 ~]>"
const push = "<[0 ~ ~ 0 ~ 7 ~ 12 ~ ~ 0 ~ 7 ~ 12 ~] [0 ~ 12 0 ~ ~ 7 ~ 10 ~ 11 12 ~ 7 ~ ~]>"
const bassLine = arrange([4, pop], [8, pop], [8, push], [8, pop], [3, push], [1, "0 ~ ~ ~"])

const chank = "[~ x x ~ x ~ x x ~ x x ~ x ~ x ~]"
const guitarStruct = arrange([31, chank], [1, "x ~ ~ ~"])
const hook = "<[b4 ~ d5 e5 ~ g5 ~ e5] [d#5 ~ c5 ~ b4 ~ ~ ~] [g4 b4 d5 f#5 ~ e5 ~ d5] [c#5 ~ e5 ~ f#5 ~ ~ ~]>"
const answer = "<[~ ~ ~ ~ b4 d5 e5 ~] ~ [~ ~ ~ ~ e5 g5 b4 ~] ~>"
const pianoLine = arrange([4, silence], [8, answer], [8, hook], [8, answer], [3, hook], [1, "[e4,g4,b4,f#5]"])

$: stack(
  s("bd ~ ~ ~ ~ ~ ~ bd bd ~ bd ~ ~ ~ ~ ~").gain(.8),
  s("~ ~ ~ ~ cp ~ ~ ~ ~ ~ ~ ~ cp ~ ~ ~").gain(.4),
  s("hh*16").gain("[.3 .12 .2 .12]*4"),
  s("[~ ~ ~ oh]").gain(.2)
).bank("RolandTR707").mask("<0!2 1!29 0>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_slap_bass_1").decay(.3).sustain(.2).gain(.75)
$: chord(chords).voicing().struct(guitarStruct).s("gm_electric_guitar_muted").decay(.1).sustain(0).gain(.35)
$: note(pianoLine).s("gm_epiano1").gain(.55).room(.3).delay(.15)`
}
