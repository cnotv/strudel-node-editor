import type {
  StrudelShortcutAction,
  StrudelShortcutFocus,
  StrudelShortcutKeyEvent,
  StrudelShortcutRow
} from './types'

const FIRST_PANEL_NUMBER = 1
const LAST_PANEL_NUMBER = 9
const DIGIT_CODE_PREFIX = 'Digit'

/** What the shortcut sheet lists, in the order it lists it. */
export const STRUDEL_SHORTCUT_ROWS: StrudelShortcutRow[] = [
  { group: 'Playback', keys: 'Space', description: 'Play or pause' },
  {
    group: 'Playback',
    keys: '.',
    description: 'Stop and rewind (Ctrl+. works in a text field too)'
  },
  { group: 'Playback', keys: 'L', description: 'Turn Loop on or off' },
  { group: 'Song', keys: 'Mod+S', description: 'Save the song under its name' },
  { group: 'Song', keys: 'Mod+Z', description: 'Undo' },
  { group: 'Song', keys: 'Mod+Shift+Z', description: 'Redo' },
  { group: 'Panels', keys: 'Alt+1 to Alt+9', description: 'Open a rail panel, top to bottom' },
  { group: 'Panels', keys: 'Mod+K', description: 'Open the command palette' },
  { group: 'Help', keys: '?', description: 'Show or hide this list' }
]

const readPanelNumber = (event: StrudelShortcutKeyEvent): number | null => {
  const panelNumber = event.code.startsWith(DIGIT_CODE_PREFIX)
    ? Number(event.code.slice(DIGIT_CODE_PREFIX.length))
    : Number.NaN
  return panelNumber >= FIRST_PANEL_NUMBER && panelNumber <= LAST_PANEL_NUMBER ? panelNumber : null
}

const readModifiedAction = (event: StrudelShortcutKeyEvent): StrudelShortcutAction | null => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
    return { type: 'save' }
  }
  const panelNumber =
    event.altKey && !event.ctrlKey && !event.metaKey ? readPanelNumber(event) : null
  return panelNumber === null ? null : { type: 'openPanel', panelNumber }
}

const PLAIN_KEY_ACTIONS: Record<string, StrudelShortcutAction> = {
  '.': { type: 'stop' },
  l: { type: 'toggleLoop' },
  '?': { type: 'toggleShortcuts' }
}

/**
 * The editor action a key press asks for, if any. Letters and Space are commands only when focus
 * is not somewhere that already uses them: a text field, the node canvas, or a button.
 * @param event - the key press
 * @param focus - where focus was when it was pressed
 * @returns the action, or null when the press is not a shortcut here
 */
export const readShortcutAction = (
  event: StrudelShortcutKeyEvent,
  focus: StrudelShortcutFocus
): StrudelShortcutAction | null => {
  const modifiedAction = readModifiedAction(event)
  if (modifiedAction !== null) {
    return modifiedAction
  }
  if (event.ctrlKey || event.metaKey || event.altKey || focus.isTyping || focus.isOnCanvas) {
    return null
  }
  if (event.key === ' ') {
    return focus.isOnControl ? null : { type: 'playPause' }
  }
  return PLAIN_KEY_ACTIONS[event.key.toLowerCase()] ?? null
}

/**
 * A shortcut's keys as this computer names them, with Mod written as Cmd on a Mac and Ctrl elsewhere.
 * @param keys - the keys as listed, such as Mod+S
 * @param isMac - whether this is a Mac
 * @returns the keys to show
 */
export const formatShortcutKeys = (keys: string, isMac: boolean): string =>
  keys.replaceAll('Mod', isMac ? 'Cmd' : 'Ctrl')
