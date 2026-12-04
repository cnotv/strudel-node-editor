import type { StrudelExample } from '../../types'

export const sweetHarbour: StrudelExample = {
  id: 'sweet-harbour',
  label: 'Sweet Harbour (roots reggae)',
  code: `// Sweet Harbour: lovers rock and roots reggae in G minor
// Thirty-two bars: intro 4, verse 8, chorus 8, verse 8, ending 4.
// Instruments: drums RolandTR707, bass gm_electric_bass_finger, guitar gm_electric_guitar_muted, piano piano, bubble gm_percussive_organ
setcpm(76/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32).postgain(.65))

const verse = "<Gm7 Cm7 Gm7 D7>"
const chorus = "<Eb^7 F Bb^7 D7>"
const chords = arrange([4, verse], [8, verse], [8, chorus], [8, verse], [3, chorus], [1, "Gm7"])

const riddim = "<[0 ~ 0 3 ~ 7 ~ ~] [~ 0 ~ 0 3 5 7 ~] [0 ~ 0 3 ~ 7 10 7] [0 ~ ~ 4 7 ~ 4 2]>"
const roll = "<[0 ~ 7 ~ 4 ~ 7 12] [0 0 ~ 4 7 ~ 4 ~]>"
const bassLine = arrange([4, riddim], [8, riddim], [8, roll], [8, riddim], [3, roll], [1, "0"])

const skank = arrange([31, "[~ x]*4"], [1, "x"])
const melody = "<[~ d5 ~ bb4 g4@2 ~ ~] [~ eb5 ~ c5 g4@2 ~ ~] [~ d5 f5 d5 bb4@2 g4 ~] [f#4 a4 c5 d5@3 ~@2]>"
const sing = "<[g5@3 f5 eb5@2 bb4@2] [a4@2 c5@2 f5@4] [f5@3 d5 bb4@2 a4@2] [f#4@2 a4@2 d5@4]>"
const pianoLine = arrange([4, silence], [8, melody], [8, sing], [8, melody], [3, sing], [1, "[bb3,d4,g4]"])

$: stack(
  s("~ ~ bd ~ ~ ~ bd ~").gain(.85),
  s("~ ~ rim ~ ~ ~ rim ~").gain(.5).room(.3),
  s("hh*8").gain("[.3 .15]*4").swingBy(1/3, 4)
).bank("RolandTR707").mask("<0!2 1!29 0>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").lpf(800).gain(1)
$: chord(chords).voicing().struct(skank).s("gm_electric_guitar_muted").decay(.12).sustain(0).gain(.45)
$: note(pianoLine).s("piano").clip(1).release(.4).gain(.55).room(.3)
$: chord(chords).voicing().struct("[~ x x x]*4").s("gm_percussive_organ").decay(.08).sustain(0).gain(.16).mask("<0!4 1!24 0!4>")`
}
