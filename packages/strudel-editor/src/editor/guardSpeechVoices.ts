/**
 * Keeps a browser's broken voice list from stopping Strudel from loading. Strudel reads the speech
 * voices as soon as it is imported, and Brave on iPhone throws there while the list is still empty,
 * which left the editor blank and a host's song silent.
 * @param synthesis - The browser's speech synthesis, none where it has no speech
 */
export const guardSpeechVoices = (synthesis: { getVoices: () => unknown[] } | undefined): void => {
  if (synthesis === undefined) return
  const readVoices = synthesis.getVoices
  Reflect.set(synthesis, 'getVoices', (): unknown[] => {
    try {
      return readVoices.call(synthesis)
    } catch {
      return []
    }
  })
}
