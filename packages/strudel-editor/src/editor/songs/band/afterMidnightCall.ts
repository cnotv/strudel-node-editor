import type { StrudelExample } from '../../types'

export const afterMidnightCall: StrudelExample = {
  id: 'after-midnight-call',
  label: 'After Midnight Call (quiet storm)',
  code: `// After Midnight Call: a quiet storm ballad in Eb major
// Twenty-eight bars: intro 4, verse 8, chorus 8, verse 4, ending 4.
// Instruments: drums LinnDrum, bass gm_fretless_bass, guitar gm_electric_guitar_clean, piano piano
setcpm(70/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 28))

const verse = "<Eb^9 Cm9 Ab^9 Bb7sus>"
const chorus = "<Ab^9 Gm7 Fm9 Bb7sus>"
const chords = arrange([4, verse], [8, verse], [8, chorus], [4, verse], [3, chorus], [1, "Eb^9"])

const sing = "<[0@3 ~ 7@2 12@2] [0@3 7 10@2 7@2] [0@3 ~ 7@2 12 7] [0@4 ~ 7 5 2]>"
const bassLine = arrange([4, "0"], [8, sing], [8, "[0 ~ 7 12 ~ 7 10 7]"], [4, sing], [3, sing], [1, "0"])

const fill = "<[~ ~ ~ [4 5]] [~ ~ 6@2] [~ ~ ~ [5 4 3 2]@1] [~ 4 3 ~]>"
const guitarLine = arrange([4, silence], [8, fill], [8, "<[~ 5 ~ 6] [~ 4 ~ 3]>"], [4, fill], [3, fill], [1, "[2 3 4 6]"])
const rolls = "[0 1 2 3 4 3 2 1]"
const pianoLine = arrange([4, rolls], [8, rolls], [8, "[0,2,3] ~ [1,3,4] ~"], [4, rolls], [3, rolls], [1, "[0,1,2,3,4]"])

$: stack(
  s("bd ~ ~ ~ ~ ~ ~ bd bd ~ ~ ~ ~ ~ ~ ~").gain(.65),
  s("~ rim ~ rim").gain(.4).room(.5),
  s("hh*8").gain("[.25 .12]*4")
).bank("LinnDrum").mask("<0!4 1!23 0>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_fretless_bass").gain(.85)
$: n(guitarLine).chord(chords).voicing().s("gm_electric_guitar_clean").gain(.38).room(.6).delay(.2)
$: n(pianoLine).chord(chords).voicing().s("piano").clip(1).release(.6).gain(.5).room(.4)`
}
