import type { StrudelExample } from '../types'

export const warehouseGrease: StrudelExample = {
  id: 'warehouse-grease',
  label: 'Warehouse Grease (funk techno)',
  code: `// Warehouse Grease: dominant funk over 4/4 techno
setcpm(124/4)

const kick = s("bd*4").bank("RolandTR909").gain(1.1)
const clap = s("~ cp ~ cp").bank("RolandTR909").gain(.7).room(.2)
const hats = stack(
  s("[~ oh]*4").gain(.45),
  s("hh*16").gain("[.4 .15 .25 .15]*4")
).bank("RolandTR909").swingBy(1/12, 8)
const perc = s("~ ~ rim ~ ~ rim ~ ~ ~ ~ rim ~ ~ ~ rim ~")
  .bank("RolandTR909").gain(.4)

// funky 16th bassline, filter breathing over 16 bars
const bass = note(\`<
  [e1 ~ e2 e1 ~ e1 g1 gs1 ~ e1 ~ e2 b1 ~ d2 ds2]
  [e1 ~ e2 e1 ~ e1 a1 ~ cs2 ~ e1 ~ g1 ~ gs1 ~]
>\`).sound("sawtooth").lpf(sine.range(300, 1400).slow(16)).lpq(8)
  .decay(.15).sustain(.3).gain(.6).swingBy(1/12, 8)

// E7#9 / E9 / A13 stabs with dotted-8th delay
const stabs = note("<[gs3,d4,g4] [gs3,d4,fs4] [g3,cs4,fs4] [gs3,d4,g4]>")
  .struct("~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ x ~ x")
  .sound("sawtooth").decay(.12).sustain(0).lpf(2200)
  .delay(.4).delaytime(.363).delayfeedback(.45).room(.3).gain(.5)

// bluesy chromatic guitar lick
const lick = note(\`<
  [e4 ~ g4 gs4 b4 ~ d5 ~ e5 ~ d5 b4 ~ a4 g4 ~]
  [~ ~ ~ ~ bb4 b4 ~ d5 ~ ~ e5 g5 e5 d5 b4 ~]
  [a4 ~ c5 cs5 e5 ~ g5 ~ fs5 ~ e5 cs5 ~ c5 b4 ~]
  [e5 ~ ~ ds5 d5 ~ b4 ~ bb4 a4 g4 ~ e4 ~ ~ ~]
>\`).sound("gm_electric_guitar_jazz").shape(.35)
  .delay(.3).delaytime(.363).delayfeedback(.3).room(.3).gain(.6)

const intro = stack(kick, hats)
const build = stack(kick, hats, perc, bass.lpf(saw.range(200, 1400).slow(8)))
const drop  = stack(kick, clap, hats, perc, bass, stabs, lick)
const brk   = stack(stabs, lick, hats.gain(.5))

arrange(
  [2, intro],
  [2, build],
  [8, drop],
  [4, brk],
  [8, drop],
)`
}
