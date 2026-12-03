import type { StrudelExample } from '../types'

export const mirrorFloor: StrudelExample = {
  id: 'mirror-floor',
  label: 'Mirror Floor (disco)',
  code: `// Mirror Floor: an original disco in E minor at 118 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_slap_bass_1, keys piano, guitar gm_electric_guitar_clean, lead gm_string_ensemble_1, drums default kit
setcpm(118/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<Em7 Am7 Em7 B7>"
const chorusChords = "<C D Em7 Em7 C D B7 B7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<Am7 B7 Em Em>")
const riff = "<[e4 g4 b4 d5] [e4 a4 c5 e5] [g4 b4 d5 e5] [d#4 f#4 a4 b4]>"
const solo = "<[b4@2 d5 e5@2 g5 e5 d5] [c5@3 e5 a5@4] [g5 e5 d5 b4 e5@4] [f#5@2 d#5@2 b4@4] [e5 g5 b5@2 d6 b5@3] [a5 g5 e5 c5 a4@4] [e5@3 d5 b4@4] [b4 d#5 f#5 a5@5]>"
const theme = "<[e5@3 g5 c6@4] [a5@3 f#5 d5@4] [g5@4 e5@2 b4@2] [e5@6 ~@2] [g5@2 e5@2 c5@4] [f#5@2 d5@2 a4@4] [f#5@3 d#5 b4@4] [a5@4 f#5@2 ~@2]>"
const ending = "<[c5 e5 a5@6] [d#5 f#5 b5@6] [e5 g5 b5 e6@5] [e5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x x x x").gain(0.45).mask(full),
  s("sd").struct("~ x ~ x").gain(0.22).mask(full),
  s("hh").struct("~ x ~ x ~ x ~ x").gain(0.14),
  s("cr").struct("x").gain(0.18).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x x x x x").add(note("0 12 0 12 0 12 0 12"))
  .s("gm_slap_bass_1").clip(.9).gain(0.8)._scope()
$: chord(changes).voicing().struct("[~ x] x [~ x] x").s("piano").clip(.8).gain(0.32).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_electric_guitar_clean").clip(.9).gain(0.5).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_string_ensemble_1").clip(.9).gain(0.45).room(.25).pan(.65)._spectrum()`
}
