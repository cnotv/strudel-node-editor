import type { StrudelExample } from '../../types'

export const velvetHours: StrudelExample = {
  id: 'velvet-hours',
  label: 'Velvet Hours (neo-soul)',
  code: `// Velvet Hours: neo-soul in F minor, laid back
// Thirty-two bars: intro 4, verse 8, chorus 8, verse 8, ending 4.
// Instruments: drums RolandTR808, bass gm_electric_bass_finger, guitar gm_electric_guitar_jazz, piano gm_epiano1
setcpm(86/4)
// sections shorter than their phrase would drift on the next pass, so the song loops as a whole
all(x => x.ribbon(0, 32))

const verse = "<Fm9 Bb13 Eb^9 C7b9>"
const chorus = "<Db^9 C7b9 Fm9 Eb^9>"
const chords = arrange([4, verse], [8, verse], [8, chorus], [8, verse], [3, chorus], [1, "Fm9"])

const walk = "<[0 ~ ~ 0 ~ 7 ~ ~ ~ ~ 12 ~ 9 ~ 7 ~] [0 ~ ~ ~ ~ 0 7 ~ 9 ~ ~ 7 ~ 5 ~ 4]>"
const lift = "<[0 ~ 12 ~ ~ 7 ~ 0 ~ ~ 7 ~ 9 ~ 12 ~] [0 ~ ~ 12 ~ ~ 9 ~ 7 ~ 5 ~ 4 ~ 2 ~]>"
const bassLine = arrange([4, "0 ~"], [8, walk], [8, lift], [8, walk], [3, lift], [1, "0"])

const lick = "<[~ ~ 4 3 ~ 2 ~ ~] [~ ~ ~ ~ 5 ~ 4 2] [~ 6 ~ 4 3 ~ ~ ~] [~ ~ 2 3 4 ~ 3 ~]>"
const guitarLine = arrange([4, silence], [8, lick], [8, "[~ 2 ~ 4]*2"], [8, lick], [3, lick], [1, "4"])
const keys = arrange([20, "[x ~ ~ x ~ ~ ~ ~]"], [8, "[x ~ ~ x ~ ~ x ~]"], [3, "[x ~ ~ x ~ ~ ~ ~]"], [1, "x"])

$: stack(
  s("bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~").gain(.8),
  s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").gain(.45).lpf(4000).room(.2).late(.01),
  s("hh*8").gain("[.35 .15]*4").swingBy(1/4, 4)
).bank("RolandTR808").mask("<0!2 1!29 0>")
$: note(bassLine).add(chords.rootNotes(2).note()).s("gm_electric_bass_finger").gain(.9).swingBy(1/6, 4)
$: n(guitarLine).chord(chords).voicing().s("gm_electric_guitar_jazz").gain(.4).room(.35)
$: chord(chords).voicing().struct(keys).s("gm_epiano1").gain(.35).room(.4)`
}
