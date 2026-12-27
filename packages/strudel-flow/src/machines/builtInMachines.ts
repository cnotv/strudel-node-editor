import { EFFECT_MACHINES } from './effectMachines'
import { INSTRUMENT_MACHINES } from './instrumentMachines'
import type { MachineDefinition } from './types'

export const BUILT_IN_MACHINES: MachineDefinition[] = [...EFFECT_MACHINES, ...INSTRUMENT_MACHINES]
