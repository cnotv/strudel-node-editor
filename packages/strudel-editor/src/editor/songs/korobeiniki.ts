import type { StrudelExample } from '../types'

export const korobeiniki: StrudelExample = {
  id: 'korobeiniki',
  label: 'Korobeiniki (folk)',
  code: `// Korobeiniki: a Russian folk tune in A minor at 136 BPM
// Melody: traditional, public domain. Arrangement: cnotv, CC BY-SA 4.0
// https://creativecommons.org/licenses/by-sa/4.0/
// Forty bars: intro 4, theme 8, theme 8, middle 8, theme 8, ending 4.
// Instruments: bass gm_electric_bass_finger, keys piano, lead square, drums RolandTR909
setcpm(136/4)

const plan = (intro, theme, middle, ending) =>
  arrange([4, intro], [8, theme], [8, theme], [8, middle], [8, theme], [4, ending])
const changes = plan("<Am E Am E>", "<E Am E Am Dm C E Am>", "<Am E Am E Am E Am E>", "<Dm E Am Am>")
const theme = "<[e5@2 b4 c5 d5@2 c5 b4] [a4@2 a4 c5 e5@2 d5 c5] [b4@3 c5 d5@2 e5@2] [c5@2 a4@2 a4@4] [~ d5@2 f5 a5@2 g5 f5] [e5@3 c5 e5@2 d5 c5] [b4@2 b4 c5 d5@2 e5@2] [c5@2 a4@2 a4@2 ~@2]>"
const middle = "<[e5 c5] [d5 b4] [c5 a4] [g#4 b4] [e5 c5] [d5 b4] [c5@2 e5@2 a5@4] [g#5@6 ~@2]>"
const ending = "<[f5@2 e5 d5 f5@4] [e5@2 d5 c5 b4@2 g#4@2] [a4@2 c5@2 e5@2 a5@2] [a4@4 ~@4]>"
const full = "<0!4 1!32 0!4>"

$: stack(
  s("rolandtr909_bd").struct("x ~ x ~").gain(.5).mask(full),
  s("rolandtr909_sd").struct("~ x ~ x").gain(.3).clip(1).mask(full),
  s("rolandtr909_hh").struct("~ x ~ x ~ x ~ x").gain(.18).clip(1),
  s("rolandtr909_cp").struct("~ ~ ~ [x x]").gain(.25).clip(1).mask("<0!11 1 0!7 1 0!7 1 0!7 1 0!4>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x").add(note("0 7 0 7"))
  .s("gm_electric_bass_finger").clip(.9).gain(.7)._scope()
$: chord(changes).voicing().struct("~ x ~ x").s("piano").clip(1).gain(.35).room(.2)._pianoroll()
$: note(plan(silence, theme, middle, ending)).s("square").lpf(2600).decay(.4).sustain(.5)
  .clip(.9).gain(.3).room(.2)._spectrum()`
}
