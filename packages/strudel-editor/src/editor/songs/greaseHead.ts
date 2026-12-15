import type { StrudelExample } from '../types'

export const greaseHead: StrudelExample = {
  id: 'grease-head',
  label: 'Grease Head (funk)',
  code: `// Grease Head: greasy dominant funk

setcpm(92/4) // 92 BPM, 1 cycle = 1 bar

// ================= FUNK SIDE (key: E7) =================
const swing = x => x.swingBy(1/6, 8)

const funkDrums = stack(
  s("bd ~ ~ bd ~ ~ bd ~ ~ ~ bd ~ ~ bd ~ ~"),
  s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~"),
  s("~ ~ ~ sd ~ ~ sd ~ ~ sd ~ ~ ~ ~ sd ~").gain(.22),   // ghost notes
  s("hh*16").gain("[.55 .22 .4 .22]*4"),
  s("~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ oh ~").gain(.4)
).bank("RolandTR909").apply(swing)

const funkBass = note(\`<
  [e1 ~ e2 ~ ~ e1 g1 gs1 a1 ~ ~ a1 b1 ~ d2 ds2]
  [e1 ~ e2 d2 ~ b1 ~ e1 a1 ~ cs2 ~ e2 ~ g1 gs1]
>\`).sound("gm_electric_bass_finger").lpf(1400).gain(1.1).apply(swing)

// E9 / E7#9 / A13 shells, chicken-scratch on the offbeats
const stabs = note("<[gs3,d4,fs4] [gs3,d4,g4] [g3,cs4,fs4] [gs3,d4,g4]>")
  .struct("~ x ~ x ~ ~ x ~ ~ x ~ ~ x ~ x ~")
  .sound("gm_electric_guitar_muted").gain(.8).room(.2).apply(swing)

const organ = note("<[e3,b3,d4,gs4] [e3,b3,d4,g4] [a3,cs4,g4,b4] [e3,b3,d4,g4]>")
  .sound("gm_drawbar_organ").lpf(2000).gain(.25)

// chromatic, bluesy head — written lick
const scoLine = note(\`<
  [e4 ~ g4 gs4 b4 ~ d5 ~ e5 ~ d5 b4 ~ a4 g4 ~]
  [~ ~ ~ ~ bb4 b4 ~ d5 ~ ~ e5 g5 e5 d5 b4 ~]
  [a4 ~ c5 cs5 e5 ~ g5 ~ fs5 ~ e5 cs5 ~ c5 b4 ~]
  [e5 ~ ~ ds5 d5 ~ b4 ~ bb4 a4 g4 ~ e4 ~ ~ ~]
>\`).sound("gm_electric_guitar_jazz")
  .shape(.35).delay(.25).delaytime(.49).delayfeedback(.35)
  .room(.3).gain(.7).apply(swing)

// Scofield-ish blues lead screaming over the sludge
const scoOverSludge = n(irand(8).segment(8)).scale("D4:blues")
  .degradeBy(.35).sound("gm_overdriven_guitar")
  .shape(.4).delay(.3).delaytime(.49).delayfeedback(.4).gain(.6)

const funkHats = s("hh*16").bank("RolandTR909")
  .gain("[.35 .12 .25 .12]*4").apply(swing)

// ================= FORM =================
const intro  = stack(funkDrums, funkBass, stabs, organ)
const head   = stack(funkDrums, funkBass, stabs, organ, scoLine)

arrange(
  [4, intro],
  [8, head],
  [8, head],
)`
}
