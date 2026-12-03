import type { StrudelExample } from '../types'

export const tinRoof: StrudelExample = {
  id: 'tin-roof',
  label: 'Tin Roof (country)',
  code: `// Tin Roof: an original country in G major at 112 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_acoustic_bass, keys piano, guitar gm_acoustic_guitar_steel, lead gm_fiddle, drums default kit
setcpm(112/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<G C G D>"
const chorusChords = "<C G D G C G D D7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<C D G G>")
const riff = "<[g3 b3 d4 g4] [c4 e4 g4 e4] [b3 d4 g4 b4] [a3 d4 f#4 a4]>"
const solo = "<[g4 a4 b4 d5 g5 d5 b4 d5] [e5@2 c5 g4@2 c5 e5@2] [d5 b4 g4 b4 d5@4] [f#5 e5 d5 a4 d5@4] [b4 d5 g5 a5 b5@4] [g5 e5 c5 e5 g5@4] [b4 a4 g4 d4 g4@4] [a4@2 d5@2 f#5@4]>"
const theme = "<[e5@3 g5 c6@4] [b5@3 g5 d5@4] [f#5@3 d5 a4@4] [g5@6 ~@2] [c5 e5 g5@6] [b4 d5 g5@6] [a4 d5 f#5@6] [c6@4 a5@2 ~@2]>"
const ending = "<[e5 g5 c6@6] [d5 f#5 a5@6] [g4 b4 d5 g5@5] [g5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ x ~").gain(0.55).mask(full),
  s("sd").struct("~ [x x] ~ [x x]").gain(0.27).mask(full),
  s("hh").struct("x x x x x x x x").gain(0.17),
  s("cr").struct("x").gain(0.22).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ x ~").add(note("0 0 7 0"))
  .s("gm_acoustic_bass").clip(.9).gain(0.98)._scope()
$: chord(changes).voicing().struct("~ x ~ x").s("piano").clip(.8).gain(0.39).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_acoustic_guitar_steel").clip(.9).gain(0.61).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_fiddle").clip(.9).gain(0.55).room(.25).pan(.65)._spectrum()`
}
