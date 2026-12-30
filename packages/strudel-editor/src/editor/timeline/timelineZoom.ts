/**
 * The step one notch away from the current one, held at either end.
 * @param steps - the allowed values, smallest first
 * @param current - the value in use
 * @param direction - 1 for the next larger step, -1 for the next smaller
 * @returns the new value
 */
export const stepAlong = (steps: number[], current: number, direction: 1 | -1): number => {
  const currentIndex = Math.max(0, steps.indexOf(current))
  return steps[Math.min(steps.length - 1, Math.max(0, currentIndex + direction))]
}

/**
 * A stored step, which anyone could have edited.
 * @param steps - the allowed values
 * @param storedText - the stored text, or null
 * @param fallback - the value to use when the text is not one of the steps
 * @returns the stored step, or the fallback
 */
export const readStoredStep = (
  steps: number[],
  storedText: string | null,
  fallback: number
): number => steps.find((step) => String(step) === storedText) ?? fallback
