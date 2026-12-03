import type { StrudelExample } from '../types'

export const harborLights: StrudelExample = {
  id: 'harbor-lights',
  label: 'Harbor Lights (city pop)',
  code: `// Harbor Lights: an original city pop in F major at 104 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_electric_bass_finger, keys piano, guitar gm_electric_guitar_clean, lead gm_tenor_sax, drums default kit
setcpm(104/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<Fmaj7 Em7 Dm7 G7>"
const chorusChords = "<Bbmaj7 C7 Am7 Dm7 Gm7 C7 Fmaj7 C7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<Bbmaj7 C7 Fmaj7 Fmaj7>")
const riff = "<[a4 c5 e5 c5] [g4 b4 d5 b4] [f4 a4 c5 a4] [g4 b4 d5 f5]>"
const solo = "<[a4@2 c5 e5@2 f5 e5 c5] [d5@3 b4 g4@4] [f5 e5 d5 c5 a4@4] [b4 d5 f5 g5@5] [a5@3 g5 e5@2 c5@2] [b4 d5 e5 g5 e5@4] [f5@2 d5@2 c5 a4 f4 a4] [g4@2 b4@2 d5@4]>"
const theme = "<[d5@3 f5 a5@4] [g5@3 e5 c5@4] [e5@3 c5 a4@4] [f5@3 d5 a4@4] [bb4 d5 g5@6] [e5 g5 bb5@6] [a5@4 f5@2 c5@2] [g5@6 ~@2]>"
const ending = "<[d5@2 f5@2 a5@4] [g5@2 e5@2 c5@4] [a4 c5 e5 f5@5] [f5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ ~ x x ~ ~ ~").gain(0.5).mask(full),
  s("sd").struct("~ x ~ x").gain(0.25).mask(full),
  s("hh").struct("x x x x x x x x").gain(0.16),
  s("cr").struct("x").gain(0.2).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ ~ x x ~ x x").add(note("0 0 0 7 12 0 7 10"))
  .s("gm_electric_bass_finger").clip(.9).gain(0.9)._scope()
$: chord(changes).voicing().struct("~ x ~ [~ x]").s("piano").clip(.8).gain(0.36).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_electric_guitar_clean").clip(.9).gain(0.56).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_tenor_sax").clip(.9).gain(0.5).room(.25).pan(.65)._spectrum()`
}
