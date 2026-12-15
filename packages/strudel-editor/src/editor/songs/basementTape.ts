import type { StrudelExample } from '../types'

export const basementTape: StrudelExample = {
  id: 'basement-tape',
  label: 'Basement Tape (boom bap)',
  code: `// Basement Tape: mid-90s jazz-rap boom bap, funky jazz flavour
samples('github:tidalcycles/dirt-samples')
setcpm(90/4)

const swing = x => x.swingBy(1/6, 8)

// 8-bar cycle: beat drops out for the last beat of bar 4 (classic hip hop stop)
const gaps = x => x.mask("<1!3 [1 1 1 0] 1!4>")

// Fm9 – Bb13, 2 bars each
const chords = "<[ab3,c4,eb4,g4] [ab3,d4,g4,c5]>/2"
const roots  = "<0 5>/2"

// ================= DRUMS =================
const kick = s(\`<
  [bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~]!2
  [bd ~ ~ bd ~ ~ ~ ~ ~ bd bd ~ ~ ~ ~ ~]
  [bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ ~ bd ~]
>\`)

const snare = s(\`<
  [~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~]!3
  [~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ sd]
>\`)

const ghosts = s("~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ sd ~")
  .degradeBy(.4).gain(.15)

const hats = s("hh*8").gain("[.35 .2]*4")
  .sometimesBy(.1, x => x.ply(2))

const drums = gaps(stack(kick, snare, ghosts, hats))
  .bank("RolandTR808").lpf(5000).room(.1).apply(swing)

// dusty chopped break layered under the kit
const brk = gaps(s("breaks125").splice(8, \`<
  [0 1 2 3 4 5 6 7]
  [0 1 2 3 4 5 [6 6] 7]
>\`)).lpf(3500).hpf(150).gain(.5).apply(swing)

// ================= BASS / KEYS =================
// upright bass, follows the changes
const bass = gaps(note(\`<
  [f1 ~ ~ f1 ~ ~ ab1 ~ c2 ~ ~ ~ eb1 ~ e1 ~]
  [f1 ~ ~ f1 ~ ab1 ~ bb1 ~ c2 ~ ~ eb2 ~ c2 ~]
>\`).transpose(roots)
  .sound("gm_acoustic_bass").gain(1.1).lpf(1500)).apply(swing)

const rhodes = note(chords)
  .struct("x ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~")
  .sound("gm_epiano1").gain(.5).room(.4).lpf(3000).apply(swing)

const vibes = n("<[0 ~ 4 ~ 6 ~ 4 ~] [7 ~ 6 ~ 4 ~ 2 ~]>")
  .scale("F4:dorian").sound("gm_vibraphone")
  .gain(.3).room(.5).apply(swing)

// ================= HORNS (hook) =================
const trumpet = note(\`<
  [c5 ~ ~ eb5 ~ f5 ~ ~ ab5 ~ g5 ~ f5 ~ ~ ~]
  [~ ~ ~ ~ eb5 ~ f5 ~ c5 ~ ~ ~ ~ ~ ~ ~]
  [c5 ~ ~ eb5 ~ f5 ~ ~ bb5 ~ ab5 ~ g5 ~ f5 ~]
  [eb5 ~ c5 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]
>\`).sound("gm_muted_trumpet").gain(.5).room(.35).apply(swing)

const sax = note(\`<
  ~
  [~ ~ ~ ~ ~ ~ ~ ~ ab4 ~ bb4 ~ c5 ~ eb5 ~]
  ~
  [~ ~ ~ ~ f4 ~ ab4 ~ g4 ~ f4 ~ eb4 ~ f4 ~]
>\`).sound("gm_tenor_sax").gain(.4).room(.35).apply(swing)

// ================= FORM =================
const intro = stack(rhodes, vibes)
const verse = stack(drums, brk, bass, rhodes)
const hook  = stack(drums, brk, bass, rhodes, vibes, trumpet, sax)

arrange(
  [2, intro],
  [16, verse],
  [8, hook],
  [16, verse],
  [8, hook]
)`
}
