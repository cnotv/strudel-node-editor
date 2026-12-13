import { STRUDEL_DOCUMENTATION_URL } from '../config'
import type { StrudelGenrePreset } from '../types'
import techno from './techno.strudel?raw'
import acidTechno from './acid-techno.strudel?raw'
import breakbeat from './breakbeat.strudel?raw'
import drumAndBass from './drum-and-bass.strudel?raw'
import liquidFunk from './liquid-funk.strudel?raw'
import synthwave from './synthwave.strudel?raw'
import goa from './goa.strudel?raw'
import psytrance from './psytrance.strudel?raw'
import techTrance from './tech-trance.strudel?raw'
import progressiveTrance from './progressive-trance.strudel?raw'

const TUTORIAL_URL = `${STRUDEL_DOCUMENTATION_URL}guides/electronic-genres-tutorial`

/** A starter pattern, a few tips and a docs section for each genre of the tutorial. */
export const STRUDEL_GENRE_PRESETS: StrudelGenrePreset[] = [
  {
    id: 'techno',
    label: 'Techno',
    styleId: 'techno',
    code: techno,
    documentationUrl: `${TUTORIAL_URL}#1-techno`,
    tips: [
      'Kick on every beat, hats between, clap on two and four.',
      'Keep one or two notes for bars at a time.',
      'Change the filter and layers, not the chords.'
    ]
  },
  {
    id: 'acid-techno',
    label: 'Acid techno',
    styleId: 'techno',
    code: acidTechno,
    documentationUrl: `${TUTORIAL_URL}#2-acid-techno`,
    tips: [
      'One squelching line is the whole show.',
      'High resonance and a filter envelope make the squelch.',
      'Sweep the cutoff slowly, then add distortion.'
    ]
  },
  {
    id: 'breakbeat',
    label: 'Breakbeat',
    styleId: 'breakbeat',
    code: breakbeat,
    documentationUrl: `${TUTORIAL_URL}#3-breakbeat`,
    tips: [
      'A sliced drum break, never a kick on every beat.',
      'Reorder the slices differently every other bar.',
      'Let the bass leave holes for the drums.'
    ]
  },
  {
    id: 'drum-and-bass',
    label: 'Drum and bass',
    styleId: 'drum-and-bass',
    code: drumAndBass,
    documentationUrl: `${TUTORIAL_URL}#4-drum-and-bass`,
    tips: [
      'Snare on two and four makes the fast tempo feel half as fast.',
      'A sine sub carries the weight.',
      'Two detuned saws above it make the Reese bass.'
    ]
  },
  {
    id: 'liquid-funk',
    label: 'Liquid funk',
    styleId: 'drum-and-bass',
    code: liquidFunk,
    documentationUrl: `${TUTORIAL_URL}#5-liquid-funk`,
    tips: [
      'Drum and bass drums, played gently.',
      'Seventh and ninth chords, one a bar.',
      'Let the bass walk and the lead sing.'
    ]
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    styleId: 'synthwave',
    code: synthwave,
    documentationUrl: `${TUTORIAL_URL}#6-synthwave`,
    tips: [
      'Big gated clap, pulsing bass, wide pad.',
      'A four chord minor loop with arpeggios.',
      'Write a slow lead you can hum.'
    ]
  },
  {
    id: 'goa',
    label: 'Goa trance',
    styleId: 'trance',
    code: goa,
    documentationUrl: `${TUTORIAL_URL}#7-goa-trance`,
    tips: [
      'Long winding lines in phrygian dominant.',
      'Stack arpeggios and bring them in one by one.',
      'Rolling sixteenth bass on one root.'
    ]
  },
  {
    id: 'psytrance',
    label: 'Psytrance',
    styleId: 'trance',
    code: psytrance,
    documentationUrl: `${TUTORIAL_URL}#8-psytrance`,
    tips: [
      'Kick, then exactly three short bass notes.',
      'Kick and bass never overlap.',
      'Short effects instead of long tunes.'
    ]
  },
  {
    id: 'tech-trance',
    label: 'Tech trance',
    styleId: 'trance',
    code: techTrance,
    documentationUrl: `${TUTORIAL_URL}#9-tech-trance`,
    tips: [
      'Techno drums with a trance build.',
      'One tough supersaw stab, syncopated.',
      'Raise a noise riser before the stab returns.'
    ]
  },
  {
    id: 'progressive-trance',
    label: 'Progressive trance',
    styleId: 'trance',
    code: progressiveTrance,
    documentationUrl: `${TUTORIAL_URL}#10-progressive-trance`,
    tips: [
      'Bring layers in one at a time.',
      'Open filters over many bars, with no sudden drop.',
      'Duck the other layers with the kick for the pump.'
    ]
  }
]
