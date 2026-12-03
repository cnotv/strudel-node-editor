import type { StrudelExample } from '../types'

export const paperLantern: StrudelExample = {
  id: 'paper-lantern',
  label: 'Paper Lantern (lofi)',
  code: `// Paper Lantern: an original lofi hip hop in D major at 76 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_fretless_bass, keys piano, guitar gm_electric_guitar_jazz, lead gm_vibraphone, drums default kit
setcpm(76/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<Dmaj7 Bm7 Gmaj7 A7>"
const chorusChords = "<Gmaj7 A7 F#m7 Bm7 Em7 A7 Dmaj7 A7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<Em7 A7 Dmaj7 Dmaj7>")
const riff = "<[d4 f#4 a4 c#5] [d4 f#4 a4 b4] [d4 g4 b4 f#4] [c#4 e4 g4 a4]>"
const solo = "<[f#5@3 e5 c#5@4] [d5@2 b4 a4@2 f#4@3] [g4 b4 d5 f#5@5] [e5@3 c#5 a4@4] [a5@3 f#5 d5@4] [b4 d5 f#5 a5@5] [g5 f#5 d5 b4@5] [c#5@2 e5@2 g5@4]>"
const theme = "<[b4@3 d5 f#5@4] [c#5@3 e5 a5@4] [a5@4 e5@2 c#5@2] [d5@6 ~@2] [g4 b4 e5@6] [a4 c#5 g5@6] [f#5@4 a5@4] [e5@6 ~@2]>"
const ending = "<[g5 e5 b4@6] [g5 e5 c#5@6] [d5 f#5 a5 c#6@5] [d5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ ~ x ~ x ~ ~").gain(0.45).mask(full),
  s("sd").struct("~ x ~ x").gain(0.22).mask(full),
  s("hh").struct("x x x x x x x x").swingBy(1/6, 4).gain(0.14),
  s("cr").struct("x").gain(0.18).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x ~ ~ x ~ x ~ ~").add(note("0 0 0 7 0 12 0 0")).swingBy(1/6, 4)
  .s("gm_fretless_bass").clip(.9).gain(0.8)._scope()
$: chord(changes).voicing().struct("x ~ [~ x] ~").s("piano").clip(.8).gain(0.32).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending)).swingBy(1/6, 4)
  .s("gm_electric_guitar_jazz").clip(.9).gain(0.5).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_vibraphone").clip(.9).gain(0.45).room(.25).pan(.65)._spectrum()`
}
