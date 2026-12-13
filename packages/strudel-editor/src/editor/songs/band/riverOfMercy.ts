import type { StrudelExample } from '../../types'

export const riverOfMercy: StrudelExample = {
  id: 'river-of-mercy',
  label: 'River of Mercy (gospel ballad)',
  code: `// River of Mercy: a gospel ballad in C major, in a slow triplet feel
// Twenty-eight bars: intro 4, verse 8, chorus 8, verse 4, amen ending 4.
// Instruments: drums default kit, bass gm_electric_bass_finger, guitar gm_electric_guitar_clean, piano piano, organ gm_drawbar_organ
setcpm(68/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 28).postgain(.75))

const verse = "<C E7 Am C7 F Fm C G7>"
const chorus = "<F G7 Em7 Am7 Dm7 G7 C C7>"
const chords = arrange([4, "<C F C G7>"], [8, verse], [8, chorus], [4, verse], [4, "<F Fm C C>"])

const deep = "<[0@5 7 0@3 ~ 4 5] [0@3 7@3 12@3 7 5 4]>"
const bassLine = arrange([4, "0"], [8, deep], [8, "[0 ~ 0 7 ~ 7 12 ~ 7 5 ~ 4]"], [4, deep], [3, "0 7"], [1, "0"])

const testify = "<[4@2 5 6@3 ~@3 5 4 3] [~@3 4@2 5 6@3 4@3]>"
const guitarLine = arrange([4, silence], [8, "<[~@3 [4 5 6]@3] ~>"], [8, testify], [4, testify], [3, "<4 3 2>"], [1, "4"])
const hands = "[x ~ x x ~ x x ~ x x ~ x]"
const pianoStruct = arrange([4, "x ~ ~ x"], [8, hands], [8, hands], [4, hands], [3, "x ~ x ~"], [1, "x"])

$: stack(
  s("bd ~ ~ ~ ~ ~ bd ~ bd ~ ~ ~").gain(.65),
  s("~ ~ ~ sd ~ ~ ~ ~ ~ sd ~ ~").gain(.45).room(.5),
  s("hh*12").gain("[.25 .1 .15]*4")
).mask("<0!4 1!20 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").gain(.85)
$: n(guitarLine).chord(chords).voicing().s("gm_electric_guitar_clean").gain(.35).room(.5)
$: chord(chords).voicing().struct(pianoStruct).s("piano").clip(1).release(.4).gain(.5).room(.4)
$: chord(chords).voicing().s("gm_drawbar_organ").attack(.3).release(.4).gain("<.1!4 .12!8 .2!8 .12!8>").room(.5)`
}
