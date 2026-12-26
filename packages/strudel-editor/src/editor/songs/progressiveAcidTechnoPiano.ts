import type { StrudelExample } from '../types'

export const progressiveAcidTechnoPiano: StrudelExample = {
  id: 'progressive-acid-techno-piano',
  label: 'Progressive Acid Techno Piano',
  code: `// kick, clap, hats, snare: RolandTR909, acid and sub: sawtooth and sine, piano: gm_piano, synth: square, pad: gm_string_ensemble_1
setcpm(134/4)

const chords = "<Em C Am B7>"

// drums
const kick = s("bd*4").bank("RolandTR909").gain(.95)
const clap = s("~ cp ~ [cp ~ ~ cp]").bank("RolandTR909").gain(.4).room(.2)
const openhat = s("[~ oh]*4").bank("RolandTR909").gain(.28).clip(.5)
const ticks = s("hh*16").bank("RolandTR909").gain("[.25 .1 .15 .1]*4")

// acid line: one filter envelope per note, octave and fifth jumps
const acid = chords.rootNotes(2).note()
  .struct("x x x ~ x x ~ x x ~ x x x ~ x x")
  .add(note("0 0 12 0 0 7 0 12 0 0 0 12 7 0 12 0"))
  .s("sawtooth").lpq(14).lpenv(3.5).lpdecay(.09).lpsustain(0)
  .decay(.14).sustain(.25).release(.03).shape(.25).gain(.42)
const sub = chords.rootNotes(1).note().struct("[~ x]*4").s("sine").decay(.18).sustain(0).gain(.55)

const pad = chord(chords).voicing().s("gm_string_ensemble_1").attack(.4).release(.4).room(.6).gain(.22)

// the motif, shared by piano and synth
const hook = n("<[2 ~ 2 3 ~ 1 ~ 0] [2 ~ 2 4 ~ 3 ~ 1] [3 ~ 3 4 ~ 2 ~ 1] [4 ~ 3 ~ 2 1 ~ ~]>")
  .chord(chords).anchor("e5").voicing()
const piano = stack(
  hook.s("gm_piano").clip(1).room(.35).delay(.25).delaytime(.336).gain(.8),
  chord(chords).voicing().struct("x ~ ~ x ~ ~ x ~").s("gm_piano").clip(.5).room(.3).gain(.4)
)
const synth = hook.s("square").lpf(sine.range(900, 3800).slow(8)).lpq(7)
  .decay(.18).sustain(.2).release(.08).delay(.35).delaytime(.336).room(.25).gain(.28)

const roll = s("<~ ~ sd*8 sd*16>").bank("RolandTR909").gain(saw.range(.2, .5).slow(4))

// form: 40 bars
const intro = stack(
  kick,
  openhat.mask("<0!4 1!4>"),
  acid.lpf(saw.range(150, 700).slow(8))
)
const trade = stack(
  kick, clap, openhat, sub,
  acid.lpf(saw.range(500, 1100).slow(8)),
  piano.mask("<1 1 0 0>"),
  synth.mask("<0 0 1 1>")
)
const lift = stack(
  pad, piano, roll,
  acid.lpf(saw.range(200, 2000).slow(4)).gain(.3)
)
const peak = stack(
  kick, clap, openhat, ticks, sub,
  acid.lpf(sine.range(700, 2600).slow(8)),
  pad.gain(.16),
  piano.mask("<1 0>"),
  synth.mask("<0 1>")
)
const outro = stack(
  kick.mask("<1 1 1 0>"),
  acid.lpf(saw.range(900, 150).slow(4)).mask("<1 1 1 0>"),
  synth.mask("<1 1 0 0>"),
  note("<~ ~ ~ [e2,e3,b3,g4,b4,e5]>").s("gm_piano").clip(1).room(.7).gain(.7)
)

arrange(
  [8, intro],
  [8, trade],
  [4, lift],
  [16, peak],
  [4, outro]
)`
}
