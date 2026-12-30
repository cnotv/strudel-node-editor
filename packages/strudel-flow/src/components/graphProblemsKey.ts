import type { ComputedRef, InjectionKey } from 'vue'
import type { StrudelFlowGraphProblems } from '../types'

/** The canvas hands every node and cable what is wrong with the patch at that spot. */
export const STRUDEL_FLOW_GRAPH_PROBLEMS: InjectionKey<ComputedRef<StrudelFlowGraphProblems>> =
  Symbol('strudelFlowGraphProblems')
