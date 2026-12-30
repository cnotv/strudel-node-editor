const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A']

/**
 * Whether a key press landed on a field or a control, where letters and Space already mean
 * something, so a canvas shortcut must leave it alone.
 * @param target - the element the key press reached
 * @returns true for a form field, a button, a link or editable text
 */
export const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (TYPING_TAGS.includes(target.tagName) || target.isContentEditable)
