import type { StrudelExample } from '../../types'

export const countyLine: StrudelExample = {
  id: 'county-line',
  label: 'County Line (country ballad)',
  code: `// County Line: a country ballad in D major
// Thirty-two bars: intro 4, verse 8, chorus 8, verse 8, tag 4.
// Instruments: drums default kit, bass gm_acoustic_bass, rhythm gm_acoustic_guitar_steel, lead gm_electric_guitar_clean, piano piano
setcpm(80/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32))

const verse = "<D D G D D Bm E7 A7>"
const chorus = "<G A D Bm G D A7 D>"
const chords = arrange([4, "<D G D A7>"], [8, verse], [8, chorus], [8, verse], [4, "<G A7 D D>"])

const boomChick = "[0 ~ 7 ~]"
const bassLine = arrange([4, boomChick], [8, boomChick], [8, "[0 ~ 7 ~ 0 4 5 6]"], [8, boomChick], [3, boomChick], [1, "0"])

const pick = "[~ x ~ x ~ x ~ x]"
const rhythmStruct = arrange([31, pick], [1, "x"])
const steel = "<[f#4@2 a4@2] [d5@3 b4] [b4@2 d5@2] [a4@4] [f#4@2 a4@2] [b4@2 d5@2] [g#4@2 b4@2] [c#5@2 e5@2]>"
const leadLine = arrange([4, silence], [8, steel], [8, "<~ [~ ~ c#5 e5] ~ [~ ~ d5 f#5]>"], [8, steel], [3, "<d5 c#5 [a4 f#4]>"], [1, "d4"])
const tonk = "<[b4 d5 g5 [f#5 g5] a5@2 g5@2] [e5 ~ c#5 [d5 e5] a4@4] [f#5@2 a5 f#5 d5 [e5 f#5] a4@2] [d5@2 f#5 d5 b4@4]>"
const pianoPart = arrange([4, chord("<D G D A7>").voicing().struct("x x x x")], [8, chord(verse).voicing().struct("[~ x]*4")], [8, note(tonk)], [8, chord(verse).voicing().struct("[~ x]*4")], [4, chord("<G A7 D D>").voicing().struct("<[x x x x] [x x x x] [x ~ x ~] x>")])

$: stack(
  s("bd ~ bd ~").gain(.55),
  s("~ rim ~ rim").gain(.4),
  s("hh*8").gain("[.2 .1]*4").swingBy(1/3, 4)
).mask("<0!4 1!24 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_acoustic_bass").gain(.9)
$: stack(
  chord(chords).voicing().struct(rhythmStruct).s("gm_acoustic_guitar_steel").gain(.25).swingBy(1/3, 4),
  note(leadLine).s("gm_electric_guitar_clean").attack(.08).vib(5).vibmod(.2).gain(.35).room(.4)
)
$: pianoPart.s("piano").clip(1).release(.3).gain(.45).room(.25)`
}
