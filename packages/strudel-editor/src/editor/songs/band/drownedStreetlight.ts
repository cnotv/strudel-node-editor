import type { StrudelExample } from '../../types'

export const drownedStreetlight: StrudelExample = {
  id: 'drowned-streetlight',
  label: 'Drowned Streetlight (trip-hop)',
  code: `// Drowned Streetlight: dark downtempo trip-hop in B minor
// Twenty-eight bars: intro 4, verse 8, swell 8, verse 4, fade 4.
// Instruments: drums RolandTR808, bass gm_electric_bass_pick, guitar gm_electric_guitar_clean, piano piano
setcpm(74/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 28))

const verse = "<Bm Bm G^7 F#7b9>"
const swell = "<Em9 Bm G^7 F#7b9>"
const chords = arrange([4, verse], [8, verse], [8, swell], [4, verse], [3, swell], [1, "Bm"])

const crawl = "<[0 ~ ~ 0 ~ ~ 12 ~] [0 ~ ~ ~ 10 ~ 7 ~] [0 ~ ~ 0 ~ ~ 4 ~] [0 ~ 1 ~ 0 ~ -2 ~]>"
const bassLine = arrange([4, "0"], [8, crawl], [8, crawl], [4, crawl], [3, "0 ~"], [1, "0"])

const motif = "<[f#5 ~ ~ d5 ~ c#5 ~ ~] [~ ~ b4 ~ ~ ~ ~ ~] [f#5 ~ ~ d5 ~ b4 ~ ~] [a#4 ~ ~ g4 ~ ~ f#4 ~]>"
const pianoLine = arrange([4, motif], [8, motif], [8, "<[g5 f#5 d5 b4] [f#5 d5 c#5 b4] [d5 b4 a4 g4] [e5 c#5 a#4 g4]>"], [4, motif], [3, motif], [1, "b4"])
const twang = "<[b2@3 f#3] [~ d3 c#3 ~] [g2@3 d3] [f#3@2 a#2@2]>"
const guitarLine = arrange([4, silence], [8, twang], [8, "<[e3 b3 g4 b3] [b2 f#3 d4 f#3] [g2 d3 b3 d3] [f#2 c#3 a#3 e3]>"], [4, twang], [3, twang], [1, "b2"])

$: stack(
  s("bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~").gain(.9).lpf(2000),
  s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").gain(.5).room(.7),
  s("hh*8").gain("[.2 .1]*4").hpf(4000)
).bank("RolandTR808").mask("<0!4 1!20 0!4>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_pick").lpf(600).gain(.95)
$: note(guitarLine).s("gm_electric_guitar_clean").gain(.4).room(.8).delay(.35).delaytime(.608).delayfeedback(.35)
$: note(pianoLine).s("piano").clip(1).release(.8).gain(.55).room(.6)`
}
