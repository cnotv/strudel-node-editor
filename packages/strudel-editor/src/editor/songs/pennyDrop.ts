import type { StrudelExample } from '../types'

export const pennyDrop: StrudelExample = {
  id: 'penny-drop',
  label: 'Penny Drop (blues trance)',
  code: `// Penny Drop: blues rock on funky progressive trance
// original material; prog-trance 128 BPM slowed 20% = 102.4 BPM
setcpm(102.4/4)

const funk = x => x.swingBy(1/8, 8)

// 8-bar cycle: kick/bass stop on last beat of bar 4, snare roll in bar 8
const gaps = x => x.mask("<1!3 [1 1 1 0] 1!4>")

// D – C – G – D (mixolydian blues-rock), 2 bars each
const chords = "<[d3,fs3,a3,c4] [c3,e3,g3,c4] [b2,d3,g3,b3] [d3,fs3,a3,c4]>/2"
const roots  = "<0 -2 5 0>/2"

// ================= DRUMS =================
const kick = gaps(s("<[bd*4]!7 [bd bd bd [bd bd]]>"))

const clap = s("~ cp ~ cp").gain(.55).room(.3)

const hats = stack(
  s("[~ oh]*4").gain(.35),
  s("hh*16").gain(perlin.range(.1, .3)).sometimesBy(.1, x => x.ply(2))
).apply(funk)

const perc = s(\`<
  [~ ~ rim ~ ~ ~ ~ rim ~ ~ rim ~ ~ ~ ~ ~]
  [~ ~ rim ~ ~ rim ~ ~ ~ ~ rim ~ ~ ~ rim ~]
>\`).gain(.3).apply(funk)

const ride  = s("[~ rd]*4").gain(.2)
const crash = s("<cr ~!7>").gain(.45)

const fills = s(\`<
  ~!7
  [~ ~ ~ ~ ~ ~ ~ ~ sd sd sd sd [sd sd] [sd sd] [sd sd sd] [sd sd sd sd]]
>\`).gain(saw.range(.3, .85))

const drums     = stack(kick, clap, hats, perc).bank("RolandTR909")
const drumsDrop = stack(kick, clap, hats, perc, ride).bank("RolandTR909")
const extras    = stack(fills, crash).bank("RolandTR909").room(.25)

// ================= TRANCE BASE =================
// rolling offbeat prog bass, follows the chords
const bass = gaps(note("[~ d1 d2 d1]*4").transpose(roots)
  .sound("sawtooth").lpf(sine.range(250, 700).slow(16)).lpq(6)
  .decay(.1).sustain(.2).gain(.6))

const pad = note(chords).sound("gm_pad_warm")
  .lpf(sine.range(600, 3000).slow(16)).gain(.25).room(.6)

// plucky arp through dotted-8th delay
const arp = note(chords).arp("0 1 2 3 1 2 3 1 0 1 2 3 2 1 3 2")
  .add(note(12)).sound("sawtooth").decay(.12).sustain(0)
  .lpf(perlin.range(800, 3500).slow(4)).lpq(8)
  .delay(.4).delaytime(.44).delayfeedback(.45).room(.4).gain(.3)

// ================= FUNK =================
const clav = note(chords)
  .struct("~ x ~ x ~ ~ x ~ ~ x ~ ~ x ~ x ~")
  .sound("gm_clavinet").clip(.3).hpf(300).gain(.35).apply(funk)

const scratch = note("[d3,a3,d4]").struct("x*16")
  .velocity("[.3 .9 .3 .5]*4")
  .sound("gm_electric_guitar_muted").gain(.4).apply(funk)

// ================= RORY-STYLE GUITAR + HARP =================
// blues-rock riff: hammer-ons, double stops, gritty Strat tone
const lead = note(\`<
  [d4 ~ f4 fs4 a4 ~ c5 ~ d5 ~ c5 a4 ~ g4 f4 d4]
  [~ ~ [a4,d5] ~ [a4,d5] ~ [c5,e5] [c5,e5] [a4,d5] ~ ~ ~ ~ ~ ~ ~]
  [d5 ~ d5 c5 a4 ~ c5 a4 g4 ~ a4 g4 f4 ~ [f4 fs4] d4]
  [d4@8 ~ ~ ~ ~ ~ ~ ~ ~]
>\`).slow(2)
  .sound("gm_overdriven_guitar").shape(.3).lpf(4000)
  .room(.35).delay(.2).delaytime(.44).delayfeedback(.25)
  .gain(.55).apply(funk)

// harmonica answers
const harp = note(\`<
  [a4 ~ c5 ~ d5@4 ~ c5 a4 ~ g4@4]
  ~
  [d5 ~ c5 a4 ~ g4 ~ a4 c5@4 ~ ~ ~ ~]
  ~
>\`).slow(2)
  .sound("gm_harmonica").room(.5).gain(.5)

// ================= FORM =================
const intro = stack(kick.bank("RolandTR909"), pad.lpf(500))
const build = stack(drums, extras, bass, pad, arp.lpf(saw.range(300, 3000).slow(8)))
const drop  = stack(drumsDrop, extras, bass, pad, arp, clav, scratch, lead)
const brkdn = stack(pad, arp, harp, lead.room(.7).gain(.4))

arrange(
  [2, intro],
  [8, build],
  [16, drop],
  [8, brkdn],
  [16, drop],
)`
}
