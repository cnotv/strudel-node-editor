import type { StrudelExample } from '../types'

export const sparkPlug: StrudelExample = {
  id: 'spark-plug',
  label: 'Spark Plug (rock)',
  code: `// Spark Plug: an original rock in E major at 138 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_electric_bass_pick, keys piano, guitar gm_overdriven_guitar, lead square, drums default kit
setcpm(138/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<E D A E>"
const chorusChords = "<A B E C#m A B E B>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<A B E E>")
const riff = "<[e3 e3 g#3 b3 e4 b3 g#3 b3] [d3 d3 f#3 a3 d4 a3 f#3 a3] [a3 a3 c#4 e4 a4 e4 c#4 e4] [e3 g#3 b3 e4@5]>"
const solo = "<[e4@2 g#4 b4@2 c#5 b4 g#4] [f#4 a4 d5@4 a4@2] [e5@3 c#5 a4@4] [b4 g#4 e4 g#4 b4@4] [e5@2 g#5 b5@5] [a5 f#5 d5 a4 f#5@4] [c#5 e5 a5@4 e5@2] [e5@6 ~@2]>"
const theme = "<[c#5@3 e5 a5@4] [b4@3 d#5 f#5@4] [g#5@4 e5@2 b4@2] [c#5@3 e5 g#5@4] [a5@2 e5@2 c#5@4] [f#5@2 d#5@2 b4@4] [e5 g#5 b5@6] [f#5@6 ~@2]>"
const ending = "<[a4 c#5 e5@6] [b4 d#5 f#5@6] [e5 g#5 b5 e6@5] [e5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ ~ ~ x x ~ ~").gain(0.45).mask(full),
  s("sd").struct("~ x ~ x").gain(0.22).mask(full),
  s("hh").struct("x x x x x x x x").gain(0.14),
  s("cr").struct("x").gain(0.18).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x x x x x").add(note("0"))
  .s("gm_electric_bass_pick").clip(.9).gain(0.8)._scope()
$: chord(changes).voicing().struct("x ~ x ~").s("piano").clip(.8).gain(0.32).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_overdriven_guitar").clip(.9).gain(0.35).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("square").lpf(2600).decay(.4).sustain(.5).clip(.9).gain(0.28).room(.25).pan(.65)._spectrum()`
}
