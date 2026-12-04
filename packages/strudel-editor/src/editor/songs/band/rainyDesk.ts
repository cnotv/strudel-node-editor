import type { StrudelExample } from '../../types'

export const rainyDesk: StrudelExample = {
  id: 'rainy-desk',
  label: 'Rainy Desk (lo-fi hip-hop)',
  code: `// Rainy Desk: a lo-fi hip-hop loop that grows, in D major
// Thirty-two bars: intro 4, beat 8, riff 8, beat 8, tape stop ending 4.
// Instruments: drums AkaiMPC60, bass gm_electric_bass_finger, guitar gm_electric_guitar_clean, piano piano
setcpm(78/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32).postgain(.75))

const loop = "<G^9 F#m7 Em9 A13>"
const turn = "<Bm9 E9 G^9 A7sus>"
const chords = arrange([4, loop], [8, loop], [8, turn], [8, loop], [3, loop], [1, "D^9"])

const sub = "<[0@3 ~ ~ 0 7@2] [0@5 ~ 12 7]>"
const bassLine = arrange([4, silence], [8, sub], [8, "[0 ~ ~ 0 ~ 7 10 ~]"], [8, sub], [3, "0"], [1, "0"])

const riff = "<[~ 4 5 ~ 4 2 ~ ~] [~ 3 ~ 4 ~ ~ 2 1] [~ 5 6 ~ 5 4 ~ 2] [~ 4 ~ 3 2 ~ ~ ~]>"
const guitarLine = arrange([12, silence], [8, riff], [8, riff], [3, "<[~ 4 ~ 2] [~ 3 ~ 1] 2>"], [1, "4"])
const dusty = "<[x ~ ~ x ~ ~ ~ x] [~ x ~ ~ x ~ ~ ~]>"
const pianoStruct = arrange([28, dusty], [3, "x"], [1, "x"])

$: stack(
  s("bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ ~").gain(.8),
  s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ [~ sd]").gain(.45),
  s("hh*8").gain("[.3 .14]*4").swingBy(1/3, 4)
).bank("AkaiMPC60").lpf(4500).mask("<0!4 1!24 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").lpf(700).gain(.95)
$: n(guitarLine).chord(chords).voicing().s("gm_electric_guitar_clean").lpf(2400).gain(.35).room(.4).swingBy(1/3, 4)
$: chord(chords).voicing().struct(pianoStruct).s("piano").clip(1).release(.4).lpf(2200).gain(.55).room(.3)`
}
