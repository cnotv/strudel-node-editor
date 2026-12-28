import type { StrudelCodeCheck } from '../types'

const isKnownSound = (
  soundValue: Record<string, unknown>,
  knownSoundNames: Set<string>
): boolean => {
  const soundName = String(soundValue.s).toLowerCase()
  // Superdough looks a sample up as <bank>_<sound>, so a bank turns "hh" into "rolandtr909_hh".
  const bankedName =
    typeof soundValue.bank === 'string' ? `${soundValue.bank}_${soundName}`.toLowerCase() : ''
  return knownSoundNames.has(soundName) || (bankedName !== '' && knownSoundNames.has(bankedName))
}

/**
 * Turns what a silent run found into the message sent back to the model.
 * @param check - the evaluation error, the sounds the first cycles ask for and the registered ones
 * @returns empty when the code runs and every sound exists, otherwise what is wrong
 */
export const describeCodeProblem = ({
  errorMessage,
  soundValues,
  knownSoundNames
}: StrudelCodeCheck): string => {
  if (errorMessage.length > 0) {
    return errorMessage
  }
  const known = new Set(knownSoundNames.map((name) => name.toLowerCase()))
  const unknownNames = [
    ...new Set(soundValues.filter((value) => !isKnownSound(value, known)).map(({ s }) => String(s)))
  ]
  return unknownNames.length === 0
    ? ''
    : `Unknown sound: ${unknownNames.join(', ')}. Use only sounds from the list or a designed instrument.`
}
