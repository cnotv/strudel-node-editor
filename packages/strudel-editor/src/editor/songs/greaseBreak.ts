import type { StrudelExample } from '../types'

export const greaseBreak: StrudelExample = {
  id: 'grease-break',
  label: 'Grease Break (breakbeat funk)',
  code: `// Grease Break: dominant funk over chopped breaks
samples('github:tidalcycles/dirt-samples')
setcpm(112/4)

const swing = x => x.swingBy(1/8, 8)

// chopped break, rearranged every bar
const brk = s("breaks125").splice(8, \`<
  [0 1 2 3 4 5 6 7]
  [0 1 2 3 0 1 6 7]
  [0 1 2 2 4 5 [6 6] 7]
  [0 0 2 3 4 [5 5] 6 [7 3]]
>\`).gain(.9)

// programmed kick/snare to glue the break
const glue = stack(
  s("bd ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ ~ ~"),
  s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~"),
  s("~ ~ ~ sd ~ ~ sd ~ ~ sd ~ ~ ~ ~ sd ~").gain(.2)
).bank("RolandTR909").gain(.7)

const hats = s("hh*16").bank("RolandTR909")
  .gain("[.35 .12 .22 .12]*4").apply(swing)

const bass = note(\`<
  [e1 ~ e2 ~ ~ e1 g1 gs1 a1 ~ ~ a1 b1 ~ d2 ds2]
  [e1 ~ e2 d2 ~ b1 ~ e1 a1 ~ cs2 ~ e2 ~ g1 gs1]
>\`).sound("gm_electric_bass_finger").lpf(1400).gain(1.1).apply(swing)

// E7#9 / E9 / A13 chicken-scratch stabs
const stabs = note("<[gs3,d4,g4] [gs3,d4,fs4] [g3,cs4,fs4] [gs3,d4,g4]>")
  .struct("~ x ~ x ~ ~ x ~ ~ x ~ ~ x ~ x ~")
  .sound("gm_electric_guitar_muted").gain(.8).room(.2).apply(swing)

const organ = note("<[e3,b3,d4,gs4] [e3,b3,d4,g4] [a3,cs4,g4,b4] [e3,b3,d4,g4]>")
  .sound("gm_drawbar_organ").lpf(2000).gain(.22)

const lick = note(\`<
  [e4 ~ g4 gs4 b4 ~ d5 ~ e5 ~ d5 b4 ~ a4 g4 ~]
  [~ ~ ~ ~ bb4 b4 ~ d5 ~ ~ e5 g5 e5 d5 b4 ~]
  [a4 ~ c5 cs5 e5 ~ g5 ~ fs5 ~ e5 cs5 ~ c5 b4 ~]
  [e5 ~ ~ ds5 d5 ~ b4 ~ bb4 a4 g4 ~ e4 ~ ~ ~]
>\`).sound("gm_electric_guitar_jazz").shape(.35)
  .delay(.25).delaytime(.4).delayfeedback(.3).room(.3).gain(.65).apply(swing)

const intro = stack(brk.lpf(saw.range(300, 8000).slow(2)), organ)
const groove = stack(brk, glue, hats, bass, stabs, organ)
const solo   = stack(brk, glue, hats, bass, stabs, organ, lick)
const drop   = stack(stabs, organ, lick.room(.6))

arrange(
  [2, intro],
  [8, groove],
  [16, solo],
  [4, drop],
  [16, solo],
)`
}
