import type { StrudelExample } from '../types'

export const cornerBooth: StrudelExample = {
  id: 'corner-booth',
  label: 'Corner Booth (blues shuffle)',
  code: `// Corner Booth: an original blues shuffle in A at 96 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_acoustic_bass, keys piano, guitar gm_electric_guitar_jazz, lead gm_harmonica, drums default kit
setcpm(96/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<A7 D7 A7 A7>"
const chorusChords = "<D7 D7 A7 A7 E7 D7 A7 E7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<E7 D7 A7 A7>")
const riff = "<[a3 c#4 e4 f#4] [d4 f#4 a4 b4] [a3 c#4 e4 f#4] [g4 f#4 e4 c#4]>"
const solo = "<[e4 g4 a4@2 c5 a4@3] [d5@2 c5 a4 f#4@4] [a4 c5 c#5 e5@5] [g5 e5 d5 c5 a4@4] [a5@3 g5 e5@4] [d5 f#5 a5@2 f#5 d5@3] [c#5 e5 g5 e5 c#5 a4@3] [e5@6 ~@2]>"
const theme = "<[f#5@3 d5 a4@4] [c5@3 d5 f#5@4] [e5@3 c#5 a4@4] [g5@2 e5@2 c#5@4] [b4 d5 e5@6] [a4 c5 d5@6] [c#5 e5 a5@6] [g#5@4 b4@2 ~@2]>"
const ending = "<[e5 d5 b4 g#4@5] [f#5 d5 c5 a4@5] [a4 c#5 e5 g5@5] [a5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ x ~").gain(0.54).mask(full),
  s("sd").struct("~ x ~ x").gain(0.26).mask(full),
  s("hh").struct("x x x x x x x x").swingBy(1/6, 4).gain(0.17),
  s("cr").struct("x").gain(0.22).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x").add(note("0 4 7 9")).swingBy(1/6, 4)
  .s("gm_acoustic_bass").clip(.9).gain(0.96)._scope()
$: chord(changes).voicing().struct("~ x ~ x").s("piano").clip(.8).gain(0.38).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending)).swingBy(1/6, 4)
  .s("gm_electric_guitar_jazz").clip(.9).gain(0.6).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_harmonica").clip(.9).gain(0.54).room(.25).pan(.65)._spectrum()`
}
