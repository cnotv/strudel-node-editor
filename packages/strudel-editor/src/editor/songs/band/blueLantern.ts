import type { StrudelExample } from '../../types'

export const blueLantern: StrudelExample = {
  id: 'blue-lantern',
  label: 'Blue Lantern (cool jazz ballad)',
  code: `// Blue Lantern: a cool jazz ballad in D minor, swung
// Twenty-eight bars: intro 4, A 8, bridge 8, A 4, coda 4.
// Instruments: drums AlesisHR16, bass gm_acoustic_bass, guitar gm_electric_guitar_jazz, piano piano
setcpm(66/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 28))

const a = "<Dm9 Eh7 A7b9 Dm9 Gm9 C13 F^9 A7b9>"
const b = "<Bb^7 Eb9 Am7 D7b9 Gm7 C9 Eh7 A7b9>"
const chords = arrange([4, "<Dm9 Bb^7 Eh7 A7b9>"], [8, a], [8, b], [4, a], [3, "<Gm9 Eh7 A7b9>"], [1, "Dm6"])

const two = "<[0@2 12@2] [0@3 12] [0@2 ~ 12] [0@2 12 0]>"
const walking = "<[0 4 7 5] [0 4 7 5] [0 3 7 4] [0 4 7 6] [0 3 7 6] [0 4 7 5] [0 3 6 4] [0 4 7 4]>"
const bassLine = arrange([4, two], [8, two], [8, walking], [4, two], [3, two], [1, "0"])

const comp = "<[~ x ~ ~] [~ ~ ~ [~ x]] [x ~ ~ ~] [~ ~ x ~]>"
const guitarStruct = arrange([4, "x"], [8, comp], [8, comp], [4, comp], [3, comp], [1, "x"])
const theme = "<[a4@3 f4] [g4@2 bb4 d5] [c#5@3 bb4] [a4@4] [bb4@2 d5 f5] [e5@2 a4@2] [a4 c5 e5@2] [c#5@4]>"
const solo = "<[d5 ~ f5 [e5 d5]] [bb4 [c5 db5] ~ g4] [c5 e5 g5 e5] [f#5 [eb5 c5] a4 ~] [bb4 d5 f5 [g5 f5]] [e5 d5 ~ bb4] [g4 bb4 d5 e5] [c#5@2 a4@2]>"
const pianoLine = arrange([4, silence], [8, theme], [8, solo], [4, theme], [3, "<[bb4@2 d5@2] [g4@2 bb4@2] [c#5@2 e5@2]>"], [1, "[d4,f4,a4,e5]"])

$: stack(
  s("hh*4").gain("[.15 .3]*2"),
  s("~ rim ~ ~").gain(.2),
  s("bd ~ bd ~").gain(.25)
).bank("AlesisHR16").swingBy(1/3, 4).mask("<0!4 1!20 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_acoustic_bass").gain(.9).swingBy(1/3, 4)
$: chord(chords).voicing().struct(guitarStruct).s("gm_electric_guitar_jazz").gain(.28).room(.4).swingBy(1/3, 4)
$: note(pianoLine).s("piano").clip(1).release(.5).gain(.6).room(.45).swingBy(1/3, 4)`
}
