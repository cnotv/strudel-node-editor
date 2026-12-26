import type { StrudelExample } from '../types'

export const tranceTechnoPiano: StrudelExample = {
  id: 'trance-techno-piano',
  label: 'Trance Techno Piano',
  code: `// kick, claps, hats, rim: RolandTR909, piano: gm_piano, synth arp and lead: sawtooth and square, bass: sawtooth and sine, pad: gm_pad_warm, riser: white noise
setcpm(128/4)

const chords = "<Am9 F^7 C^7 G>"

// drums
const kick = s("bd*4").bank("RolandTR909").gain(.95)
const clap = s("~ cp ~ [cp ~ ~ <~ cp>]").bank("RolandTR909").gain(.45).room(.25)
const hats = s("[~ oh]*4").bank("RolandTR909").gain(.3).clip(.8)
const shaker = s("hh*16").bank("RolandTR909").gain("[.12 .08 .22 .1]*4")
const rim = s("~ ~ ~ rim ~ ~ rim ~").bank("RolandTR909").gain(.22).delay(.3).delaytime(.352)
const crash = s("<cr ~!7>").bank("RolandTR909").gain(.3).room(.4)

// low end
const bass = chords.rootNotes(1).note().struct("[~ x x x]*4").s("sawtooth")
  .lpf(sine.range(250, 700).slow(16)).lpq(6).decay(.11).sustain(.1).release(.03).gain(.6)
const sub = chords.rootNotes(1).note().struct("[~ x]*4").s("sine").decay(.18).sustain(0).gain(.5)

// harmony
const pad = chord(chords).voicing().s("gm_pad_warm").attack(.4).release(.6).room(.6).gain(.3)

// piano: syncopated chord stabs and the motif
const stabs = chord(chords).voicing().struct("x ~ ~ x ~ ~ x ~").s("gm_piano")
  .clip(.8).room(.35).gain(.55)
const motif = n("<[4 ~ ~ 3 ~ ~ 2 ~ 3 ~ 4 ~ ~ ~ ~ ~] [4 ~ ~ 3 ~ ~ 2 ~ 1 ~ 2 ~ 0 ~ ~ ~]>")
  .chord(chords).anchor("c6").voicing().s("gm_piano")
  .clip(1).room(.45).delay(.3).delaytime(.352).delayfeedback(.4).gain(.75)

// synth: rolling arpeggio and lead answer
const arp = n("[0 1 2 3] [1 2 3 4] [2 3 4 3] [5 3 2 1]")
  .chord(chords).voicing().s("sawtooth")
  .decay(.12).sustain(0).lpq(10).delay(.35).delaytime(.352).delayfeedback(.45).gain(.35)
const lead = n("<[4@3 3 2@4] [~ 2 3 4 5@4] [4@3 3 2@2 1@2] [0@6 ~ ~]>")
  .chord(chords).anchor("c5").voicing().s("square")
  .lpf(1800).attack(.02).release(.2).room(.4).gain(.25)

// transitions
const riser = s("white*16").decay(.08).sustain(0).hpf(saw.range(500, 8000).slow(8)).gain(saw.range(.03, .3).slow(8))
const roll = s("<~!6 sd*8 sd*16>").bank("RolandTR909").gain(saw.range(.2, .55))

// form: 96 bars = 3:00
const intro = stack(kick, shaker.gain(.1), pad.lpf(saw.range(300, 1800).slow(8)), arp.lpf(400).gain(.2))

const groove = stack(kick, clap, hats, shaker, bass, pad.lpf(1500), arp.lpf(saw.range(400, 1800).slow(16)).gain(.25), crash)

const pianoPart = stack(kick, clap, hats, shaker, rim, bass, sub, stabs, motif, pad.lpf(1200).gain(.2), crash)

const synthPart = stack(kick, clap, hats, shaker, rim, bass, sub, arp.lpf(sine.range(600, 4000).slow(16)), lead, crash)

const breakdown = stack(
  pad,
  stabs.gain(.45),
  motif,
  arp.lpf(saw.range(300, 4000).slow(8)).gain(.22),
  riser,
  roll
)

const drop = stack(
  kick, clap, hats, shaker, rim, bass, sub, crash,
  pad.lpf(2000).gain(.2),
  stack(stabs, motif).mask("<1!4 0!4>"),
  stack(arp.lpf(sine.range(1200, 4500).slow(8)), lead).mask("<0!4 1!4>")
)

const outro = stack(
  stack(kick, shaker, bass.lpf(saw.range(700, 150).slow(8))).mask("<1!6 0!2>"),
  hats.mask("<1!4 0!4>"),
  motif.mask("<1!6 0!2>"),
  pad.lpf(saw.range(2000, 500).slow(8)).mask("<1!7 0>"),
  note("<~!7 [a1,a2,e3,c4,e4,b4]>").s("gm_piano").clip(1).room(.7).gain(.7)
)

arrange(
  [8, intro],
  [16, groove],
  [16, pianoPart],
  [16, synthPart],
  [8, breakdown],
  [24, drop],
  [8, outro]
)`
}
