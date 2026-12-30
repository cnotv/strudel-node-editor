import { computed, ref, watch } from 'vue'
import { readStorage, writeStorage } from './storage'
import { compileStrudelFlow } from './compileStrudelFlow'
import { STRUDEL_FLOW_PATCH_STORAGE_KEY } from './config'
import { canConnectStrudelFlowNodes } from './connections'
import { createDefaultStrudelFlowPatch } from './defaultPatch'
import { findStrudelFlowNodePosition } from './layout'
import { createStrudelFlowNodeData } from './nodeDefaults'
import { parseStrudelFlowPatch } from './patchStorage'
import { appendRack } from './sets/rack'
import { parseStrudelFlowCode } from './parseStrudelFlowCode'
import { normalizeStrudelFlowBeatsPerCycle, normalizeStrudelFlowBeatsPerMinute } from './tempo'
import type {
  StrudelFlowCompilation,
  StrudelFlowEdge,
  StrudelFlowNode,
  StrudelFlowNodeData,
  StrudelFlowNodeKind,
  StrudelFlowPatch,
  StrudelFlowState
} from './types'
import type { StrudelFlowRack } from './sets/types'

const readInitialPatch = (): StrudelFlowPatch =>
  parseStrudelFlowPatch(readStorage(STRUDEL_FLOW_PATCH_STORAGE_KEY)) ??
  createDefaultStrudelFlowPatch()

const createEdge = (source: string, target: string): StrudelFlowEdge => ({
  id: `${source}-${target}`,
  source,
  target
})

const createNode = (
  kind: StrudelFlowNodeKind,
  nodes: StrudelFlowNode[],
  data?: StrudelFlowNodeData
): StrudelFlowNode => ({
  id: nextNodeId(kind, nodes, 1),
  type: 'strudel',
  position: findStrudelFlowNodePosition(nodes, kind),
  data: data ?? createStrudelFlowNodeData(kind)
})

const nextNodeId = (kind: StrudelFlowNodeKind, nodes: StrudelFlowNode[], index: number): string =>
  nodes.some((node) => node.id === `${kind}-${index}`)
    ? nextNodeId(kind, nodes, index + 1)
    : `${kind}-${index}`

// The canvas adds layout details to the nodes and edges it is given. Only the patch itself is
// worth storing, so a saved graph stays small and free of canvas internals.
const toStoredPatch = (patch: StrudelFlowPatch): StrudelFlowPatch => ({
  ...patch,
  nodes: patch.nodes.map((node) => ({
    id: node.id,
    type: node.type,
    position: { x: node.position.x, y: node.position.y },
    data: node.data
  })),
  edges: patch.edges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target }))
})

/**
 * The node canvas state: the patch, its tempo, the code it compiles to, and the edits a
 * palette or canvas makes. Every change is written to local storage, and an invalid cable is
 * refused here as well as on the canvas.
 * @returns the patch, its compilation, and the actions that change it
 */
export const useStrudelFlow = (): StrudelFlowState => {
  const initialPatch = readInitialPatch()
  const nodes = ref<StrudelFlowNode[]>(initialPatch.nodes)
  const edges = ref<StrudelFlowEdge[]>(initialPatch.edges)
  const beatsPerMinute = ref(initialPatch.beatsPerMinute)
  const beatsPerCycle = ref(initialPatch.beatsPerCycle)
  const setup = ref(initialPatch.setup)

  const currentPatch = (): StrudelFlowPatch => ({
    nodes: nodes.value,
    edges: edges.value,
    beatsPerMinute: beatsPerMinute.value,
    beatsPerCycle: beatsPerCycle.value,
    setup: setup.value
  })

  const applyPatch = (patch: StrudelFlowPatch): void => {
    nodes.value = patch.nodes
    edges.value = patch.edges
    beatsPerMinute.value = patch.beatsPerMinute
    beatsPerCycle.value = patch.beatsPerCycle
    setup.value = patch.setup
  }

  const compilation = computed<StrudelFlowCompilation>(() => compileStrudelFlow(currentPatch()))

  const addNode = (kind: StrudelFlowNodeKind, data?: StrudelFlowNodeData): void => {
    nodes.value = [...nodes.value, createNode(kind, nodes.value, data)]
  }

  const addRack = (rack: StrudelFlowRack): void => {
    const added = appendRack(nodes.value, edges.value, rack)
    nodes.value = added.nodes
    edges.value = added.edges
  }

  const updateNodeData = (nodeId: string, data: StrudelFlowNodeData): void => {
    nodes.value = nodes.value.map((node) => (node.id === nodeId ? { ...node, data } : node))
  }

  const removeNode = (nodeId: string): void => {
    nodes.value = nodes.value.filter((node) => node.id !== nodeId)
    edges.value = edges.value.filter((edge) => edge.source !== nodeId && edge.target !== nodeId)
  }

  const connectNodes = (sourceNodeId: string, targetNodeId: string): boolean => {
    if (!canConnectStrudelFlowNodes(sourceNodeId, targetNodeId, nodes.value, edges.value)) {
      return false
    }
    edges.value = [...edges.value, createEdge(sourceNodeId, targetNodeId)]
    return true
  }

  const addNodeAfter = (
    sourceNodeId: string,
    kind: StrudelFlowNodeKind,
    data?: StrudelFlowNodeData
  ): void => {
    const node = createNode(kind, nodes.value, data)
    nodes.value = [...nodes.value, node]
    connectNodes(sourceNodeId, node.id)
  }

  const setBeatsPerMinute = (nextBeatsPerMinute: number): void => {
    beatsPerMinute.value = normalizeStrudelFlowBeatsPerMinute(nextBeatsPerMinute)
  }

  const setBeatsPerCycle = (nextBeatsPerCycle: number): void => {
    beatsPerCycle.value = normalizeStrudelFlowBeatsPerCycle(nextBeatsPerCycle)
  }

  const resetPatch = (): void => {
    applyPatch({ ...createDefaultStrudelFlowPatch(), nodes: [], edges: [] })
  }

  const loadCode = (code: string): boolean => {
    const patch = parseStrudelFlowCode(code, nodes.value)
    if (patch === null) {
      return false
    }
    applyPatch(patch)
    return true
  }

  watch(
    [nodes, edges, beatsPerMinute, beatsPerCycle, setup],
    () => {
      writeStorage(STRUDEL_FLOW_PATCH_STORAGE_KEY, JSON.stringify(toStoredPatch(currentPatch())))
    },
    { deep: true }
  )

  return {
    nodes,
    edges,
    beatsPerMinute,
    beatsPerCycle,
    compilation,
    addNode,
    addNodeAfter,
    addRack,
    updateNodeData,
    removeNode,
    connectNodes,
    setBeatsPerMinute,
    setBeatsPerCycle,
    resetPatch,
    loadCode
  }
}
