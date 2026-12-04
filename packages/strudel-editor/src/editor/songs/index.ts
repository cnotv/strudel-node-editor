import type { StrudelExample } from '../types'
import { dustAndDiesel } from './dustAndDiesel'
import { sunBleached } from './sunBleached'
import { rustAndRain } from './rustAndRain'
import { paperSkies } from './paperSkies'
import { uptownStrut } from './uptownStrut'
import { acidDoom } from './acidDoom'
import { lateFusion } from './lateFusion'
import { psyFunkJazz } from './psyFunkJazz'
import { doomThrashPsy } from './doomThrashPsy'
import { blackNeon } from './blackNeon'
import { BAND_SONGS } from './band'

export const ELECTRO_TUNES: StrudelExample[] = [
  dustAndDiesel,
  sunBleached,
  rustAndRain,
  paperSkies,
  uptownStrut,
  acidDoom,
  lateFusion,
  psyFunkJazz,
  doomThrashPsy,
  blackNeon,
  ...BAND_SONGS
]
