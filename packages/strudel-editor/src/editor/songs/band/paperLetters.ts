import type { StrudelExample } from '../../types'

export const paperLetters: StrudelExample = {
  id: 'paper-letters',
  label: 'Paper Letters (soft rock ballad)',
  code: `// Paper Letters: a soft rock singer-songwriter ballad in G major
// Thirty-two bars: intro 4, verse 8, chorus 8, verse 8, ending 4.
// Instruments: drums default kit, bass gm_electric_bass_finger, guitar gm_acoustic_guitar_steel, piano piano
setcpm(76/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32))

const verse = "<G D Em C>"
const chorus = "<C G D Em C G Am D>"
const chords = arrange([4, verse], [8, verse], [8, chorus], [8, verse], [3, "<C D D>"], [1, "G"])

const under = "<[0@3 0 7@4] [0@3 0 4@2 5@2]>"
const bassLine = arrange([4, silence], [8, under], [8, "[0 ~ 0 0 7 ~ 12 7]"], [8, under], [3, under], [1, "0"])

const strum = "[x ~ x x ~ x x x]"
const guitarStruct = arrange([4, "x ~ x ~"], [8, strum], [8, strum], [8, strum], [3, "x ~ x ~"], [1, "x"])
const sung = "<[b4 ~ b4 a4 g4@2 d4 ~] [a4 ~ a4 g4 f#4@4] [g4 ~ g4 a4 b4@2 e4 ~] [e4 g4 a4 g4 e4@4]>"
const soar = "<[e5@3 d5 c5@2 e5@2] [d5@6 b4@2] [a4@2 d5@2 f#5@3 e5] [e5@4 b4@4] [e5@3 d5 c5@2 g5@2] [g5@2 d5@2 b4@4] [c5@2 e5@2 a5@3 g5] [f#5@4 d5@4]>"
const pianoLine = arrange([4, "<[d5 b4 g4 b4] [d5 a4 f#4 a4] [b4 g4 e4 g4] [c5 g4 e4 g4]>"], [8, sung], [8, soar], [8, sung], [3, "<[e5 c5] [f#5 d5] [d5 a4]>"], [1, "[b3,d4,g4,b4]"])

$: stack(
  s("bd ~ ~ ~ ~ bd ~ ~").gain(.65),
  s("~ ~ sd ~ ~ ~ sd ~").gain(.5).room(.35),
  s("hh*8").gain("[.25 .12]*4"),
  s("<cr ~!7>").gain(.2)
).mask("<0!8 1!20 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").gain(.85)
$: chord(chords).voicing().struct(guitarStruct).s("gm_acoustic_guitar_steel").gain(.32).room(.2)
$: note(pianoLine).s("piano").clip(1).release(.5).gain(.6).room(.35)`
}
