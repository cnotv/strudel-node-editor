import type { StrudelExample } from '../types'

export const islandPost: StrudelExample = {
  id: 'island-post',
  label: 'Island Post (reggae)',
  code: `// Island Post: an original reggae in C major at 80 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_electric_bass_finger, keys piano, guitar gm_electric_guitar_muted, lead gm_drawbar_organ, drums default kit
setcpm(80/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<C F C G>"
const chorusChords = "<Am F C G Am F G G>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<F G C C>")
const riff = "<[e4 g4 c5 g4] [f4 a4 c5 a4] [e4 g4 c5 e5] [d4 g4 b4 g4]>"
const solo = "<[g4@3 e4 c5@4] [a4 c5 f5@4 e5 c5] [g5@3 e5 c5@4] [d5 b4 g4@6] [e5 g5 c6@4 g5@2] [a5@3 f5 c5@4] [e5 d5 c5 g4@5] [b4@2 d5@2 g5@4]>"
const theme = "<[c5@2 e5@2 a5@4] [a5@2 f5@2 c5@4] [g5@4 e5@2 c5@2] [d5@6 ~@2] [e5 a4 c5 e5@5] [f5 c5 a4 f5@5] [d5 g5 b5@6] [g5@6 ~@2]>"
const ending = "<[a4 c5 f5@6] [b4 d5 g5@6] [e5 g5 c6@6] [c5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("~ ~ x ~").gain(0.58).mask(full),
  s("rim").struct("~ ~ x ~").gain(0.38).mask(full),
  s("hh").struct("x x x x x x x x").gain(0.18),
  s("cr").struct("x").gain(0.23).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ x x ~ x x ~").add(note("0 0 0 7 0 12 7 0"))
  .s("gm_electric_bass_finger").clip(.9).gain(1.02)._scope()
$: chord(changes).voicing().struct("[~ x] [~ x] [~ x] [~ x]").s("piano").clip(.8).gain(0.41).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_electric_guitar_muted").clip(.9).gain(0.64).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_drawbar_organ").clip(.9).gain(0.58).room(.25).pan(.65)._spectrum()`
}
