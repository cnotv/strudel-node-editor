import type { StrudelExample } from '../types'

export const summitRun: StrudelExample = {
  id: 'summit-run',
  label: 'Summit Run (synthwave)',
  code: `// Summit Run: an original synthwave in C minor at 128 BPM
// Forty bars: intro 4, verse 8, chorus 8, guitar solo 8, chorus 8, ending 4.
// Instruments: bass gm_synth_bass_1, keys piano, guitar gm_distortion_guitar, lead sawtooth, drums default kit
setcpm(128/4)

const plan = (intro, verse, chorus, solo, reprise, ending) =>
  arrange([4, intro], [8, verse], [8, chorus], [8, solo], [8, reprise], [4, ending])
const verseChords = "<Cm Ab Eb Bb>"
const chorusChords = "<Fm Gm Ab Bb Fm Gm Ab G>"
const changes = plan(verseChords, verseChords, chorusChords, verseChords, chorusChords, "<Ab Bb Cm Cm>")
const riff = "<[c4 eb4 g4 c5] [c4 eb4 ab4 c5] [bb3 eb4 g4 bb4] [bb3 d4 f4 bb4]>"
const solo = "<[g5@3 eb5 c5@4] [ab5 g5 eb5 c5@5] [bb4 eb5 g5 bb5@5] [f5@2 d5@2 bb4@4] [c5 eb5 g5 c6@5] [ab5@3 c6 eb5@4] [g5 f5 eb5 bb4@5] [d5 f5 bb5@6]>"
const theme = "<[ab4 c5 f5@6] [bb4 d5 g5@6] [c5 eb5 ab5@6] [d5 f5 bb5@6] [c6@3 ab5 f5@4] [bb5@3 g5 d5@4] [ab5@4 eb5@2 c5@2] [b4@2 d5@2 g5@4]>"
const ending = "<[eb5 ab5 c6@6] [f5 bb5 d6@6] [c5 eb5 g5 c6@5] [c5@6 ~@2]>"
const strum = note(chorusChords.rootNotes(3)).struct("x x x x").add(note("0 7 12 7"))
const full = "<0!4 1!32 0!4>"

$: stack(
  s("bd").struct("x x x x").gain(0.45).mask(full),
  s("sd").struct("~ x ~ x").gain(0.22).mask(full),
  s("hh").struct("x x x x x x x x").gain(0.14),
  s("cr").struct("x").gain(0.18).mask("<0!4 1 0!7 1 0!7 1 0!7 1 0!10 1>")
)._punchcard()
$: note(changes.rootNotes(2)).struct("x x x x x x x x").add(note("0 0 12 0"))
  .s("gm_synth_bass_1").clip(.9).gain(0.8)._scope()
$: chord(changes).voicing().struct("x ~ ~ ~").s("piano").clip(.8).gain(0.32).room(.2)._pianoroll()
$: plan(note(riff), note(riff), strum, note(solo), strum, note(ending))
  .s("gm_distortion_guitar").clip(.9).gain(0.3).pan(.35)
$: note(plan(silence, silence, theme, silence, theme, ending))
  .s("sawtooth").lpf(2200).decay(.4).sustain(.5).clip(.9).gain(0.28).room(.25).pan(.65)._spectrum()`
}
