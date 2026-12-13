import type { StrudelExample } from '../../types'

export const mareCalma: StrudelExample = {
  id: 'mare-calma',
  label: 'Mare Calma (bossa nova)',
  code: `// Mare Calma: a bossa nova in A minor
// Thirty-two bars: intro 4, A 8, B 8, A 8, ending 4.
// Instruments: drums RolandTR626, bass gm_acoustic_bass, guitar gm_acoustic_guitar_nylon, piano piano
setcpm(90/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32))

const a = "<Am9 Am9 Dm9 E7b9 Am9 F^7 Bm7 E7b9>"
const b = "<C^9 C^9 Bm7 E7 Am7 D9 Dm7 G13>"
const chords = arrange([4, "<Am9 E7b9>"], [8, a], [8, b], [8, a], [3, "<Dm9 E7b9 Am9>"], [1, "Am6"])

const surdo = "[0@3 7 7@3 0]"
const bassLine = arrange([28, surdo], [3, surdo], [1, "0"])

const clave = "<[x ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ x ~ ~] [~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~]>"
const guitarStruct = arrange([31, clave], [1, "x"])
const tune = "<[e5@3 b4 c5@2 ~ b4] [a4@6 ~@2] [f5@3 d5 e5@2 ~ c5] [d5@3 f5 e5@4] [e5@3 b4 c5@2 ~ e5] [a5@3 g5 e5@4] [d5@2 f5@2 a5@2 f5@2] [g#4@8]>"
const second = "<[~ g4 b4 d5 e5@4] [d5@2 e5 d5 b4@4] [~ f#4 a4 b4 d5@4] [d5@2 b4 g#4 e4@4] [~ a4 c5 e5 g5@4] [f#5@2 e5 c5 a4@4] [~ f4 a4 c5 e5@4] [d5@2 b4 a4 e5@4]>"
const pianoLine = arrange([4, silence], [8, tune], [8, second], [8, tune], [3, "<[f5@2 e5@2] [d5@2 g#4@2] [c5@2 b4@2]>"], [1, "[c4,e4,f#4,a4]"])

$: stack(
  s("bd ~ ~ bd bd ~ ~ bd").gain(.35),
  s("rim ~ ~ rim ~ ~ rim ~ ~ ~ rim ~ ~ rim ~ ~").gain(.22),
  s("hh*16").gain("[.18 .08 .12 .08]*4")
).bank("RolandTR626").mask("<0!2 1!29 0>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_acoustic_bass").gain(.85)
$: chord(chords).voicing().struct(guitarStruct).s("gm_acoustic_guitar_nylon").gain(.45).room(.2)
$: note(pianoLine).s("piano").clip(1).release(.4).gain(.55).room(.35)`
}
