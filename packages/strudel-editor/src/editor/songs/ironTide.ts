import type { StrudelExample } from '../types'

export const ironTide: StrudelExample = {
  id: 'iron-tide',
  label: 'Iron Tide (sludge techno)',
  code: `// Iron Tide: drop D sludge over industrial techno
setcpm(126/4)

const kick   = s("bd*4").bank("RolandTR909").shape(.6).lpf(3000).gain(1.1)
const rumble = s("bd*4").bank("RolandTR909").room(.9).size(.9).lpf(180).gain(.7)
const snare  = s("~ [sd,cp] ~ [sd,cp]").bank("RolandTR909").shape(.5).room(.4).gain(.7)
const hats   = s("hh*16").bank("RolandTR909").crush(5)
  .gain("[.35 .12 .25 .12]*4")

// rolling offbeat bass in D
const bass = note("[~ d1 d1 d1]*4").sound("sawtooth")
  .lpf(perlin.range(150, 400)).shape(.5).decay(.1).sustain(.2).gain(.7)

// tritone drone, slowly mutating filter
const drone = note("[d2,gs2,d3]").sound("sawtooth")
  .lpf(perlin.range(300, 1500).slow(8)).lpq(6).gain(.25).room(.6)

// slow, heavy power-chord riff sliding into the tritone
const riff = note(\`<
  [[d2,a2,d3]@3 [d2,a2,d3] ~ ~ [f2,c3,f3]@2]
  [[e2,b2,e3]@2 [ds2,as2,ds3]@2 [d2,gs2,d3]@4]
>\`).sound("gm_distortion_guitar").shape(.75).lpf(2800)
  .room(.45).gain(.7).slow(2)

const riser = s("white").lpf(saw.range(400, 9000).slow(8)).gain(.12)

const intro = stack(kick, rumble, hats)
const build = stack(kick, rumble, hats, bass, drone, riser)
const drop  = stack(kick, rumble, snare, hats, bass, riff)
const brk   = stack(riff.room(.9), drone)

arrange(
  [2, intro],
  [2, build],
  [8, drop],
  [2, brk],
  [8, drop, ],
)`
}
