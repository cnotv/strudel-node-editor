import type { InjectionKey } from 'vue'

/** Asks the canvas to pick a node for the middle of a cable, given the cable's id. */
export const STRUDEL_FLOW_INSERT_INTO_CABLE: InjectionKey<(edgeId: string) => void> = Symbol(
  'strudelFlowInsertIntoCable'
)
