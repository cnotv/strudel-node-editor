import type { StrudelExample } from '../../types'

export const echoChamber: StrudelExample = {
  id: 'echo-chamber',
  label: 'Echo Chamber (dub)',
  code: `// Echo Chamber: a stripped dub version in A minor
// Thirty-two bars: bass intro 4, riddim 8, strip down 8, riddim 8, echo out 4.
// Instruments: drums RolandTR808, bass gm_electric_bass_finger, guitar gm_electric_guitar_muted, piano piano
setcpm(70/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32))

const main = "<Am Am Dm Em>"
const deepChords = "<F^7 Em7 Dm7 Em7>"
const chords = arrange([4, main], [8, main], [8, deepChords], [8, main], [3, main], [1, "Am"])

const heavy = "<[0 ~ 0 ~ ~ 3 5 ~] [~ ~ 7 5 3 ~ 0 ~] [0 ~ 0 ~ ~ 3 7 ~] [0 ~ -2 ~ 0 3 ~ ~]>"
const bassLine = arrange([4, heavy], [8, heavy], [8, "<[0@3 ~ 7@2 ~@2] [0@2 ~ 0 ~ 3 5 7]>"], [8, heavy], [3, heavy], [1, "0"])

const chop = arrange([4, silence], [8, "[~ x]*4"], [8, "<[~ x ~ ~] ~ [~ ~ ~ x] ~>"], [8, "[~ x]*4"], [3, "<[~ x ~ ~] ~ ~>"], [1, "x"])
const stab = "<[~ ~ e5 ~] ~ [~ ~ ~ [a4 d5]] ~ >"
const melodica = "<[a4 ~ c5 e5] [~ e5 d5 c5] [d5 ~ f5 a5] [g5 ~ e5 b4]>"
const pianoLine = arrange([4, silence], [8, stab], [8, melodica], [8, stab], [3, stab], [1, "[a3,c4,e4]"])

$: stack(
  s("~ ~ bd ~").gain(.95),
  s("~ ~ rim ~").gain(.55).room(.6).delay("<0 0 0 .5>").delaytime(.643).delayfeedback(.5),
  s("hh*8").gain("[.25 .12]*4").swingBy(1/3, 4).mask("<1!12 0!6 1!14>")
).bank("RolandTR808").mask("<0!4 1!24 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").lpf(450).gain(1.1)
$: chord(chords).voicing().struct(chop).s("gm_electric_guitar_muted").decay(.15).sustain(0).gain(.45).room(.4).delay(.55).delaytime(.643).delayfeedback(.55)
$: note(pianoLine).s("piano").clip(1).release(.3).gain(.5).room(.5).delay(.4).delaytime(.643).delayfeedback(.45)`
}
