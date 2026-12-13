import type { StrudelExample } from '../types'

export const desertPilgrim: StrudelExample = {
  id: 'desert-pilgrim',
  label: 'Desert Pilgrim (psy trance)',
  code: `// Desert Pilgrim: stoner groove, acoustic and funky, on psy trance
setcpm(145/4)

const funk = x => x.swingBy(1/10, 8)

// 8-bar cycle: kick/bass stop on last beat of bar 4, fill in bar 8
const gaps = x => x.mask("<1!3 [1 1 1 0] 1!4>")

// E5 E5 G5 A5 — stoner rock power-chord changes, 1 bar each
const chords = "<[e3,b3,e4]!2 [g3,d4,g4] [a3,e4,a4]>"
const roots  = "<0!6 3 5>"

// ================= PSY DRUMS =================
// smoothed kick: 909 punch, top click softened, gentler level
const kick = gaps(s("<[bd*4]!7 [bd bd bd [~ bd]]>"))
  .bank("RolandTR909").lpf(2500).gain(.95)

const clap = s("~ cp ~ cp").gain(.5).room(.3)

const hats = stack(
  s("[~ oh]*4").gain(.35),
  s("hh*16").gain(perlin.range(.1, .3)).sometimesBy(.1, x => x.ply(2))
).apply(funk)

const perc = s(\`<
  [~ ~ rim ~ ~ rim ~ ~ ~ ~ rim ~ ~ ~ ~ rim]
  [~ rim ~ ~ ~ rim ~ ~ ~ ~ rim ~ rim ~ ~ ~]
>\`).gain(.28).apply(funk)

const crash = s("<cr ~!7>").gain(.45)
const fills = s(\`<
  ~!7
  [~ ~ ~ ~ ~ ~ ~ ~ ht ht mt mt [lt lt] [lt lt] [sd sd sd] [sd sd sd sd]]
>\`).gain(saw.range(.3, .85))

const drums  = stack(kick, stack(clap, hats, perc).bank("RolandTR909"))
const extras = stack(fills, crash).bank("RolandTR909").room(.25)

// ================= PSY BASE =================
// classic kick-bass-bass-bass rolling psy bass
const roll = gaps(note("[~ e1 e1 e1]*4").transpose(roots)
  .sound("sawtooth").lpf(sine.range(250, 600).slow(16)).lpq(5)
  .decay(.07).sustain(0).gain(.75))

// acid squelch, E Phrygian
const acid = note(\`<
  [e3 e3 f3 e3 g3 e3 b3 a3 e3 c4 b3 g3 f3 e3 d4 e3]
  [e3 e4 f3 e3 g3 e3 as3 a3 e3 c4 b3 as3 a3 g3 f3 e3]
>\`).sound("sawtooth").lpf(sine.range(400, 3500).slow(8)).lpq(15)
  .decay(.1).sustain(0).delay(.3).delaytime(.31).delayfeedback(.5)
  .room(.3).gain(.4)

// ================= ACOUSTIC / BEGGARS SIDE =================
// groovy stoner riff on steel-string, with the blue note (as2)
const riff = note(\`<
  [e2 ~ e2 g2 ~ e2 a2 ~ as2 a2 ~ g2 e2 ~ d2 e2]
  [e2 ~ e2 g2 ~ e2 a2 ~ [g2,d3] ~ ~ [a2,e3] ~ ~ [as2,f3] [a2,e3]]
>\`).sound("gm_acoustic_guitar_steel").clip(.4)
  .velocity("[1 .6 .8 .6]*4").gain(.85).room(.25).apply(funk)

// funky 16th scratch strums
const scratch = note(chords).struct("x*16")
  .velocity("[.3 .9 .3 .6]*4")
  .sound("gm_acoustic_guitar_steel").clip(.15).gain(.35).apply(funk)

// sitar answers, Phrygian
const sitar = n(\`<
  [0 ~ 1 ~ 0 ~ ~ ~ 4 ~ 3 1 0 ~ ~ ~]
  ~
  [7 ~ 6 ~ 4 ~ 3 ~ 4 ~ 1 ~ 0 ~ ~ ~]
  ~
>\`).scale("E4:phrygian")
  .sound("gm_sitar").room(.5).gain(.5)
  .delay(.3).delaytime(.31).delayfeedback(.4)

// Hammond-style organ swells
const organ = note(chords).sound("gm_drawbar_organ")
  .lpf(sine.range(800, 3000).slow(8)).gain(.22).room(.4)

const taiko = note("<~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ c2 c2 c2 c2 [c2 c2] [c2 c2] c2 c2]>")
  .sound("gm_taiko_drum").gain(.65).room(.3)

// ================= FORM =================
const intro = stack(kick, organ.lpf(500))
const build = stack(drums, extras, roll, organ, acid.lpf(saw.range(300, 2500).slow(8)))
const drop  = stack(drums, extras, roll, acid, riff, scratch, sitar, taiko)

arrange(
  [2, intro],
  [8, build],
  [32, drop],
)`
}
