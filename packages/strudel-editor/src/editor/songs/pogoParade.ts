import type { StrudelExample } from '../types'

export const pogoParade: StrudelExample = {
  id: 'pogo-parade',
  label: 'Pogo Parade (ska)',
  code: `// Pogo Parade: an original ska in Bb major at 150 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_electric_bass_pick, keys piano, guitar gm_electric_guitar_clean, lead gm_trombone, drums default kit
setcpm(150/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<Bb Eb F Bb>"
const chorusChords = "<Gm Eb Bb F Gm Eb F F7>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<Eb F Bb Bb>")
const riff = "<[bb3 d4 f4 d4] [eb4 g4 bb4 g4] [f4 a4 c5 a4] [bb4 f4 d4 bb3]>"
const solo = "<[d5 f5 bb5@2 f5 d5@3] [eb5 g5 bb5 g5 eb5@4] [c5 f5 a5@4 f5@2] [d5@2 bb4@2 f4@4] [bb4 d5 f5 bb5@5] [g5@3 eb5 bb4@4] [a4 c5 f5 a5 c6@4] [bb5@6 ~@2]>"
const theme = "<[d5@3 g5 bb5@4] [g5@3 eb5 bb4@4] [f5@4 d5@2 bb4@2] [c5@6 ~@2] [bb4 d5 g5@6] [g4 bb4 eb5@6] [a4 c5 f5@6] [eb5@4 c5@2 ~@2]>"
const ending = "<[g5 eb5 bb4@6] [a5 f5 c5@6] [bb4 d5 f5 bb5@5] [bb4@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x ~ x ~").gain(0.45).mask(full),
  s("sd").struct("~ x ~ x").gain(0.22).mask(full),
  s("hh").struct("~ x ~ x ~ x ~ x").gain(0.14),
  s("cr").struct("x").gain(0.18).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x").add(note("0 7 12 7"))
  .s("gm_electric_bass_pick").clip(.9).gain(0.8)._scope()
$: chord(changes).voicing().struct("[~ x] [~ x] [~ x] [~ x]").s("piano").clip(.8).gain(0.32).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_electric_guitar_clean").clip(.9).gain(0.5).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("gm_trombone").clip(.9).gain(0.45).room(.25).pan(.65)._spectrum()`
}
