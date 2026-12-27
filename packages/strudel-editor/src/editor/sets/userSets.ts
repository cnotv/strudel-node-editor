import { createUserSets } from '@webgamekit/strudel-flow'
import { STRUDEL_API_ENTRIES } from '../strudelApiCatalog'

/** The machines and racks this browser's user made, shared by the Sets panel, the builder and the canvas. */
export const userSets = createUserSets(new Set(STRUDEL_API_ENTRIES.map((entry) => entry.name)))
