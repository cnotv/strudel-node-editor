import type { StrudelExample } from '../types'

export const steelCurrent: StrudelExample = {
  id: 'steel-current',
  label: 'Steel Current (liquid DnB)',
  code: `// Steel Current: acoustic metal grooves on a liquid funk drum and bass base
samples('github:tidalcycles/dirt-samples')
setcpm(174/4)

// ================= DRUMS =================
// 16-bar cycle: stop on beat 4 of bar 4, half-bar stop in bar 12
const gaps = x => x.mask("<1!3 [1 1 1 0] 1!7 [1 0] 1!4>")

// 8-bar kick rotation: A A B A A C A D
const kick = s(\`<
  [bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~]!2
  [bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~]
  [bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~]!2
  [bd ~ bd ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~]
  [bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~]
  [bd ~ ~ ~ ~ ~ ~ bd ~ ~ bd ~ ~ ~ ~ bd]
>\`)

const snare = s(\`<
  [~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~]!3
  [~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ [sd sd] sd]
>\`)

const ghosts = s("~ ~ ~ ~ ~ ~ ~ sd ~ sd ~ ~ ~ sd ~ sd")
  .degradeBy(.35).gain(perlin.range(.1, .25))

const hats = s("<[hh*8]!3 [hh*16]>")
  .gain(perlin.range(.15, .4))
  .sometimesBy(.12, x => x.ply(2))

const openhat = s("<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ oh ~] ~>").gain(.3)
const rim     = s("<~ [~ ~ rim ~ ~ ~ ~ rim ~ ~ ~ ~ ~ rim ~ ~]>").gain(.35)
const ride    = s("[~ rd]*4").gain(.22)
const crash   = s("<cr ~!3 cr ~!7 cr ~!3>").gain(.5)

// snare roll in bar 8, tom fill in bar 16
const fills = s(\`<
  ~!7
  [~ ~ ~ ~ ~ ~ ~ ~ sd sd sd sd [sd sd] [sd sd] [sd sd sd] [sd sd sd]]
  ~!7
  [~ ~ ~ ~ ~ ~ ~ ~ ht ht mt mt [lt lt] [lt lt] [lt lt lt] [lt lt lt]]
>\`).gain(saw.range(.35, .9))

const drums = gaps(stack(kick, snare, ghosts, hats, openhat, rim))
  .bank("RolandTR909").room(.15)
const drumsDrop = gaps(stack(kick, snare, ghosts, hats, openhat, rim, ride))
  .bank("RolandTR909").room(.15)
const extras = stack(fills, crash).bank("RolandTR909").room(.2)

// chopped break, also varies and stops with the kit
const brk = gaps(s("breaks165").splice(8, \`<
  [0 1 2 3 4 5 6 7]
  [0 1 2 3 4 5 [6 7] 7]
  [0 1 2 3 0 1 6 7]
  [0 1 2 [3 3] 4 5 [6 6] [7 7]]
>\`)).hpf(400).gain(.45)

// ================= LIQUID HARMONY =================
// Em9 – Cmaj9 – Am9 – Fmaj7#11 (Phrygian nod), 2 bars each
const chords = "<[e3,g3,b3,d4,fs4] [c3,e3,g3,b3,d4] [a2,c3,e3,g3,b3] [f3,a3,b3,e4]>"

const rhodes = note(chords).slow(2)
  .struct("x ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~")
  .sound("gm_epiano1").gain(.55).room(.4)

const pad = note(chords).slow(2)
  .sound("gm_pad_warm").gain(.25).room(.6)

const sub = gaps(note("<e1 c1 a0 f1>").slow(2)
  .struct("x@6 ~ ~ ~ x@3 ~ x@2 ~")
  .sound("sine").gain(.9).lpf(200))

// ================= ACOUSTIC / GRIP SIDE =================
const swing = x => x.swingBy(1/10, 8)

const chug = note(\`<
  [e2 ~ ~ e2 [e2,b2] ~ e2 ~ ~ f2 ~ e2 [gs2,ds3] ~ e2 ~]
  [e2 ~ ~ e2 [e2,b2] ~ e2 ~ c3 ~ b2 ~ [f2,c3] ~ ~ ~]
>\`).sound("gm_acoustic_guitar_nylon").clip(.35)
  .velocity("[.9 .5 .5 .7]*4").gain(.55).room(.25).apply(swing)

const taiko = note("<~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ c2 c2 c2 c2 [c2 c2] [c2 c2] c2 c2]>")
  .sound("gm_taiko_drum").gain(.7).room(.3)

const melody = n(\`<
  [0 ~ 2 4 ~ 6 4 ~ 2 ~ 1 0 ~ ~ ~ ~]
  [4 ~ 6 7 ~ 9 7 6 4 ~ 2 4 ~ ~ ~ ~]
>\`).scale("E4:phrygian").slow(2)
  .sound("gm_acoustic_guitar_nylon").gain(.5).room(.5)
  .delay(.3).delaytime(.26).delayfeedback(.35)

// half-speed slap bass: each line spans 2 bars
const slap = note(\`<
  [e1 ~ e2 ~ ~ e1 ~ d2 ~ e1 g1 ~ a1 ~ b1 ~]
  [e1 ~ e2 e1 ~ ~ f1 ~ f2 ~ e1 ~ c2 b1 ~ g1]
>\`).sound("gm_slap_bass_1").gain(.9)
  .slow(2).swingBy(1/10, 4)

const agogo = note("~ c5 ~ [c5 g4] ~ c5 g4 ~")
  .sound("gm_agogo").gain(.3).apply(swing)

// ================= FORM =================
const intro = stack(pad, rhodes)
const build = stack(pad, rhodes, sub, brk, drums.gain(.6), extras, taiko)
const drop  = stack(pad, rhodes, sub, drumsDrop, extras, brk, chug, melody, taiko)
const funk  = stack(rhodes, drums, extras, slap, chug, agogo, taiko)

arrange(
  [2, intro],
  [8, build],
  [16, drop],
  [8, funk],
  [16, drop],
)`
}
