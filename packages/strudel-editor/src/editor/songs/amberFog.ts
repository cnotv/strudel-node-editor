import type { StrudelExample } from '../types'

export const amberFog: StrudelExample = {
  id: 'amber-fog',
  label: 'Amber Fog (acid techno)',
  code: `// Amber Fog: fuzz psych and jazz keys on acid techno
setcpm(136/4)

const swing = x => x.swingBy(1/10, 8)

// 8-bar cycle: kick/acid stop on last beat of bar 4, fill in bar 8
const gaps = x => x.mask("<1!3 [1 1 1 0] 1!4>")

// Dm9 – G13 dorian vamp, 2 bars each
const chords = "<[f3,a3,c4,e4] [f3,b3,e4,a4]>/2"

// ================= ACID TECHNO DRUMS =================
const kick = gaps(s("<[bd*4]!7 [bd bd bd [~ bd]]>"))
  .shape(.3).lpf(4000).gain(.95)

const clap = s("~ cp ~ cp").gain(.5).room(.3)

const hats = stack(
  s("[~ oh]*4").gain(.35),
  s("hh*16").gain(perlin.range(.1, .3)).sometimesBy(.1, x => x.ply(2))
).apply(swing)

const rim = s(\`<
  [~ ~ rim ~ ~ rim ~ ~ ~ ~ rim ~ ~ ~ ~ rim]
  [~ rim ~ ~ ~ rim ~ ~ ~ ~ rim ~ rim ~ ~ ~]
>\`).gain(.28).apply(swing)

const crash = s("<cr ~!7>").gain(.45)
const fills = s(\`<
  ~!7
  [~ ~ ~ ~ ~ ~ ~ ~ sd sd sd sd [sd sd] [sd sd] [sd sd sd] [sd sd sd sd]]
>\`).gain(saw.range(.3, .85))

const drums  = stack(kick, clap, hats, rim).bank("RolandTR909")
const extras = stack(fills, crash).bank("RolandTR909").room(.25)

// ================= ACID LINE =================
// 303-style squelch, D dorian, accents via gain
const acid = gaps(note(\`<
  [d2 d2 d3 d2 f2 d2 c3 d2 d2 a2 d2 g2 d2 f2 c3 d3]
  [d2 d2 d3 d2 f2 d2 e3 d2 d2 a2 c3 a2 g2 f2 e2 d2]
>\`)).sound("square")
  .lpf(sine.range(300, 2800).slow(8)).lpq(18).shape(.3)
  .gain("[.55 .35 .5 .35]*4").decay(.12).sustain(0)
  .delay(.2).delaytime(.33).delayfeedback(.3)

// ================= FUNKY JAZZ KEYS =================
const rhodes = note(chords)
  .struct("~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~")
  .sound("gm_epiano1").gain(.45).room(.4).apply(swing)

const pad = note(chords).sound("gm_pad_warm")
  .lpf(sine.range(600, 2500).slow(16)).gain(.2).room(.6)

// ================= COLOUR HAZE-STYLE FUZZ =================
// modal riff with open-string D drone
const riff = gaps(note(\`<
  [d3 ~ a2 d3 ~ f3 g3 ~ a3 ~ c4 a3 ~ g3 f3 d3]
  [d3 ~ a2 d3 ~ f3 g3 ~ [a3,d4] ~ ~ [g3,c4] ~ ~ [f3,a3] ~]
>\`)).sound("gm_overdriven_guitar").shape(.5).lpf(3000)
  .gain(.45).room(.35).apply(swing)

// long psych lead, heavy delay
const lead = n(\`<
  [7 ~ ~ ~ 9 ~ 10 ~ 9 ~ ~ ~ 7 ~ ~ ~]
  [~ ~ 11 ~ 10 ~ 9 ~ 7 ~ 5 ~ 7 ~ ~ ~]
  [4 ~ 5 ~ 7 ~ ~ ~ 9 ~ 7 ~ 5 ~ 4 ~]
  [2 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]
>\`).scale("D4:dorian").slow(2)
  .sound("gm_overdriven_guitar").shape(.45).lpf(3500)
  .delay(.45).delaytime(.33).delayfeedback(.55).room(.6).gain(.45)

// ================= FORM =================
const intro = stack(kick.bank("RolandTR909"), pad)
const build = stack(drums, extras, acid.lpf(saw.range(200, 1500).slow(8)), pad)
const drop  = stack(drums, extras, acid, rhodes, riff, pad)
const jam   = stack(hats.bank("RolandTR909"), rhodes, pad, lead, acid.gain(.3))

arrange(
  [2, intro],
  [8, build],
  [16, drop],
  [8, jam],
  [16, drop]
)`
}
