const STRUDEL_FILE_PATTERN = /\.strudel$/i

type LaunchParameters = { files: { getFile: () => Promise<File> }[] }
type LaunchQueue = { setConsumer: (consumer: (params: LaunchParameters) => void) => void }

const isLaunchQueue = (candidate: unknown): candidate is LaunchQueue =>
  typeof candidate === 'object' &&
  candidate !== null &&
  'setConsumer' in candidate &&
  typeof candidate.setConsumer === 'function'

/**
 * Tells a Strudel code file from the audio, MIDI and score images the import tab transcribes.
 * @param file - a file the player chose, dropped or opened the app with
 * @returns true for a `.strudel` file
 */
export const isStrudelFile = (file: { name: string }): boolean =>
  STRUDEL_FILE_PATTERN.test(file.name)

/**
 * Splits files into the Strudel code files, which load as they are, and the rest, which are transcribed.
 * @param files - every file the player chose or dropped
 * @returns the code files and the other files, each in the order given
 */
export const splitStrudelFiles = (files: File[]): { strudelFiles: File[]; otherFiles: File[] } => ({
  strudelFiles: files.filter(isStrudelFile),
  otherFiles: files.filter((file) => !isStrudelFile(file))
})

/**
 * Receives the files the installed app was opened with from the operating system (double click or
 * Open with), through the file handler the web manifest declares. Browsers without the launch
 * queue skip it, so the import tab remains the way in there.
 * @param onFiles - called with the opened files each time the app is launched with some
 */
export const watchLaunchedFiles = (onFiles: (files: File[]) => void): void => {
  const launchQueue: unknown = Reflect.get(window, 'launchQueue')
  if (!isLaunchQueue(launchQueue)) {
    return
  }
  launchQueue.setConsumer(async ({ files }) => {
    if (files.length > 0) {
      onFiles(await Promise.all(files.map((handle) => handle.getFile())))
    }
  })
}
