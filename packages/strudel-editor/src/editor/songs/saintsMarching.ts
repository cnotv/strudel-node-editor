import type { StrudelExample } from '../types'

export const saintsMarching: StrudelExample = {
  id: 'when-the-saints',
  label: 'When the Saints (swing)',
  code: `// When the Saints Go Marching In: a traditional spiritual in F major at 126 BPM, swung
// Melody: traditional, public domain. Arrangement: cnotv, CC BY-SA 4.0
// https://creativecommons.org/licenses/by-sa/4.0/
// Forty bars: intro 4, chorus 16, chorus 16, tag 4.
// Instruments: bass gm_acoustic_bass, keys piano, trumpet gm_trumpet, drums default kit
setcpm(126/4)

const plan = (intro, chorus, tag) => arrange([4, intro], [16, chorus], [16, chorus], [4, tag])
const changes = plan("<F C7 C7 F>", "<F F F F F F F C7 C7 F F7 Bb F F C7 F>", "<Bb F C7 F>")
const chorus = "<[~ f4 a4 bb4] c5 [~ f4 a4 bb4] c5 [~ f4 a4 bb4] [c5 a4] [f4 a4] g4 [~ a4 a4 g4] [f4@3 f4] [a4 c5] [c5 bb4@3] [~@2 a4 bb4] [c5 a4] [f4 g4] f4>"
const intro = "<~ ~ ~ [~ f4 a4 bb4]>"
const tag = "<[bb4 d5] [c5 a4] [f4 g4] [f4@3 ~]>"
const full = "<0!4 1!32 1!3 0>"

$: stack(
  s("bd").struct("x ~ x ~").gain(.45).mask(full),
  s("sd").struct("~ x ~ x").gain(.22).mask(full),
  s("hh").struct("x x x x x x x x").swingBy(1/6, 4).gain(.15),
  s("cr").struct("x").gain(.2).mask("<0!4 1 0!15 1 0!18 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x").add(note("0 4 7 4"))
  .s("gm_acoustic_bass").clip(1).gain(.9)._scope()
$: chord(changes).voicing().struct("~ x ~ x").s("piano").clip(.8).gain(.35).room(.2)._pianoroll()
$: note(plan(intro, chorus, tag)).s("gm_trumpet").clip(.9).gain(.55).room(.25)._spectrum()`
}
