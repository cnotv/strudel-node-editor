import type { StrudelExample } from '../types'

export const bellaCiao: StrudelExample = {
  id: 'bella-ciao',
  label: 'Bella Ciao (folk)',
  code: `// Bella Ciao: an Italian folk song in A minor at 112 BPM
// Melody: traditional, public domain. Arrangement: cnotv, CC BY-SA 4.0
// https://creativecommons.org/licenses/by-sa/4.0/
// Forty bars: intro 4, verse 8, verse 8, piano break 8, verse 8, ending 4.
// Instruments: bass gm_acoustic_bass, keys piano, guitar gm_acoustic_guitar_nylon, drums default kit
setcpm(112/4)

const plan = (intro, verse, rest, ending) =>
  arrange([4, intro], [8, verse], [8, verse], [8, rest], [8, verse], [4, ending])
const changes = plan("<Am Am E Am>", "<Am Am Am Am Dm Am E Am>", "<Dm Am E Am Dm Am E E>", "<Dm Am E Am>")
const pickup = "[~@5 e4 a4 b4]"
const verse = "<[c5@2 a4@3 e4 a4 b4] [c5@2 a4@3 e4 a4 b4] [c5@2 b4 a4 c5@2 b4 a4] [e5@2 e5@2 e5@2 d5 e5] [f5@2 f5@4 f5 e5] [d5 f5 e5@4 d5 c5] [b4@2 e5@2 c5@2 b4@2] [a4@5 e4 a4 b4]>"
const intro = arrange([3, silence], [1, pickup])
const rest = arrange([7, silence], [1, pickup])
const ending = "<[f5@2 f5@4 f5 e5] [d5 f5 e5@4 d5 c5] [b4@4 e5@4] [a4@6 ~@2]>"
const full = "<0!4 1!16 0!8 1!8 0!4>"
const breakBars = "<0!20 1!8 0!12>"

$: stack(
  s("bd").struct("x ~ x ~").gain(.5).mask(full),
  s("sd").struct("~ x ~ [x x]").gain(.25).mask(full),
  s("hh").struct("x x x x x x x x").gain(.15),
  s("cr").struct("x").gain(.2).mask("<0!4 1 0!15 0!8 1 0!11>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ x x").add(note("0 0 7 0"))
  .s("gm_acoustic_bass").clip(1).gain(.9)._scope()
$: stack(
  chord(changes).voicing().struct("~ x ~ x").s("piano").clip(1).gain(.35),
  n("0 1 2 3 2 1 2 1").chord(changes).voicing().add(note(12)).s("piano").clip(1).gain(.3).mask(breakBars)
).room(.2)._pianoroll()
$: note(plan(intro, verse, rest, ending)).s("gm_acoustic_guitar_nylon").clip(1).gain(.9).room(.25)
  ._spectrum()`
}
