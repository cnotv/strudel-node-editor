const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A']

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (TYPING_TAGS.includes(target.tagName) || target.isContentEditable)

/**
 * Whether a key press on the canvas should open the add-node picker. Space is left alone while
 * the user types in a field or presses a button, where it already has a meaning.
 * @param event - the key press
 * @returns true for a bare Space on something that is not a field or a control
 */
export const shouldOpenAddNodePicker = (event: KeyboardEvent): boolean =>
  event.key === ' ' &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !event.repeat &&
  !isTypingTarget(event.target)
