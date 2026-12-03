import type { StrudelExample } from '../types'

export const drunkenSailor: StrudelExample = {
  id: 'drunken-sailor',
  label: 'Drunken Sailor (shanty)',
  code: `// Drunken Sailor: a sea shanty in D dorian at 112 BPM
// Melody: traditional, public domain. Arrangement: cnotv, CC BY-SA 4.0
// https://creativecommons.org/licenses/by-sa/4.0/
// Forty bars: intro 4, verse 8, chorus 8, verse 8, chorus 8, ending 4.
// Instruments: bass gm_acoustic_bass, keys piano, fiddle gm_fiddle, drums default kit
setcpm(112/4)

const plan = (intro, verse, chorus, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, verse], [8, chorus], [4, ending])
const bars = "<Dm Dm C C Dm Dm C Dm>"
const changes = plan("<Dm C Dm C>", bars, bars, "<Dm C Dm Dm>")
const verse = "<[a4@2 a4 a4 a4@2 a4 a4] [a4 d4 f4 a4] [g4@2 g4 g4 g4@2 g4 g4] [g4 c4 e4 g4] [a4@2 a4 a4 a4@2 a4 a4] [a4 b4 c5 d5] [c5 a4 g4 e4] [d4 d4]>"
const chorus = "<[a4@4 a4@3 a4] [a4 d4 f4 a4] [g4@4 g4@3 g4] [g4 c4 e4 g4] [a4@4 a4@3 a4] [a4 b4 c5 d5] [c5 a4 g4 e4] [d4 d4]>"
const ending = "<[a4 b4 c5 d5] [c5 a4 g4 e4] [d4 d4] [d5@3 ~]>"
const full = "<0!4 1!32 1!3 0>"
const loud = "<0!12 1!8 0!8 1!8 0!4>"

$: stack(
  s("bd").struct("x ~ x ~").gain(.5).mask(full),
  s("sd").struct("~ x ~ x").gain(.2).mask(full),
  s("cp").struct("~ x ~ x").gain(.25).mask(loud),
  s("tambourine").struct("x x x x x x x x").gain(.2).clip(1)
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ x [x x]").add(note("0 0 7 [7 0]"))
  .s("gm_acoustic_bass").clip(1).gain(.9)._scope()
$: chord(changes).voicing().struct("x ~ [~ x] x").s("piano").clip(.8).gain(.35).room(.2)._pianoroll()
$: note(plan(silence, verse, chorus, ending)).s("gm_fiddle").clip(.95).gain(.6).room(.3)._spectrum()`
}
