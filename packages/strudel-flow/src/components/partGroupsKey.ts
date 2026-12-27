import type { ComputedRef, InjectionKey } from 'vue'
import type { StrudelFlowPartGroup } from '../types'

/** The parts of every arrangement on the canvas, so an Arrange node can name its lanes. */
export const STRUDEL_FLOW_PART_GROUPS: InjectionKey<ComputedRef<StrudelFlowPartGroup[]>> =
  Symbol('strudelFlowPartGroups')
