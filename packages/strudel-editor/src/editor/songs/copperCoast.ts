import type { StrudelExample } from '../types'

export const copperCoast: StrudelExample = {
  id: 'copper-coast',
  label: 'Copper Coast (bossa nova)',
  code: `// Copper Coast: an original bossa nova in A minor at 124 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_acoustic_bass, keys piano, guitar gm_acoustic_guitar_nylon, lead gm_flute, drums default kit
setcpm(124/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<Am7 Dm7 E7 Am7>"
const chorusChords = "<Dm7 G7 Cmaj7 Fmaj7 Dm7 E7 Am7 E7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<Dm7 E7 Am7 Am7>")
const riff = "<[e4 a4 c5 e5] [f4 a4 d5 c5] [e4 g#4 b4 d5] [c5 a4 e4 a4]>"
const solo = "<[e5@2 c5 a4@2 g4 a4 c5] [d5@3 f5 a5@4] [g#5 f5 e5 d5 b4@4] [c5@3 e5 a5@4] [g5 e5 c5 a4 e5@4] [f5@2 d5@2 a4@4] [b4 d5 e5 g#5 b5@4] [a5@6 ~@2]>"
const theme = "<[a4 d5 f5@6] [b4 d5 g5@6] [e5@3 g5 b5@4] [a5@3 e5 c5@4] [f5 e5 d5@6] [e5 d5 b4 g#4@5] [a4 c5 e5@6] [b4@4 g#4@2 ~@2]>"
const ending = "<[f5@2 d5@2 a4@4] [g#4@2 b4@2 e5@4] [a4 c5 e5 g5@5] [a5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ ~ x x ~ ~ x").gain(0.45).mask(full),
  s("rim").struct("x ~ ~ x ~ ~ x ~").gain(0.3).mask(full),
  s("hh").struct("x x x x x x x x").gain(0.14),
  s("cr").struct("x").gain(0.18).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ ~ x x ~ ~ x").add(note("0 0 0 7 7 0 0 0"))
  .s("gm_acoustic_bass").clip(.9).gain(0.8)._scope()
$: chord(changes).voicing().struct("[x ~] [~ x] [~ x] [x ~]").s("piano").clip(.8).gain(0.32).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_acoustic_guitar_nylon").clip(.9).gain(0.5).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_flute").clip(.9).gain(0.45).room(.25).pan(.65)._spectrum()`
}
