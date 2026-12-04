import type { StrudelExample } from '../../types'

export const slowSnowfall: StrudelExample = {
  id: 'slow-snowfall',
  label: 'Slow Snowfall (dream pop)',
  code: `// Slow Snowfall: sparse slowcore dream pop in E major
// Twenty-eight bars: intro 4, verse 8, bloom 8, verse 4, thaw 4.
// Instruments: drums LinnDrum, bass gm_electric_bass_pick, guitar gm_electric_guitar_clean, piano piano
setcpm(68/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 28))

const verse = "<E^7 C#m7 A^7 Am6>"
const bloom = "<A^7 E^7 F#m7 C#m7>"
const chords = arrange([4, verse], [8, verse], [8, bloom], [4, verse], [3, verse], [1, "E^7"])

const sparse = "<[0@6 ~ 7] [0@8] [0@5 ~ 4 7] [0@8]>"
const bassLine = arrange([4, silence], [8, sparse], [8, "[0 0 0 0 0 0 0 0]"], [4, sparse], [3, sparse], [1, "0"])

const arpeggio = "[0 2 3 4 5 4 3 2]"
const guitarLine = arrange([4, arpeggio], [8, arpeggio], [8, "[0,2,3,4] ~ [0,2,3,4] [0,2,3,4]"], [4, arpeggio], [3, arpeggio], [1, "[0,2,3,4]"])
const ache = "<[~ g#5@3] [~@2 e5 d#5] [c#5@4] [~ c5@3]>"
const high = "<[e5@2 g#5@2] [b5@3 g#5] [a5@2 e5@2] [g#5@4] [c#5@2 e5@2] [d#5@3 b4] [c#5@2 a4@2] [b4@4]>"
const pianoLine = arrange([4, silence], [8, ache], [8, high], [4, ache], [3, ache], [1, "[g#4,b4,d#5]"])

$: stack(
  s("bd ~ ~ ~ ~ ~ ~ bd").gain(.6),
  s("~ ~ ~ ~ sd ~ ~ ~").gain(.45).room(.8).roomsize(6),
  s("hh*4").gain(.12)
).bank("LinnDrum").mask("<0!4 1!20 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_pick").lpf(900).gain(.8)
$: n(guitarLine).chord(chords).voicing().s("gm_electric_guitar_clean").gain(.3).room(.9).roomsize(6).delay(.3).delaytime(.662).delayfeedback(.4)
$: note(pianoLine).s("piano").clip(1).release(1.2).gain(.55).room(.7)`
}
