/**
 * Offers text as a file download, the way the editor saves a set.
 * @param fileName - the name the browser suggests
 * @param text - the file's contents
 */
export const downloadTextFile = (fileName: string, text: string): void => {
  const address = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = address
  link.download = fileName
  link.click()
  URL.revokeObjectURL(address)
}

/**
 * Reads a file the user picked as text.
 * @param file - the picked file
 * @returns the file's text
 */
export const readTextFile = (file: File): Promise<string> =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(String(reader.result)))
    reader.addEventListener('error', () => resolve(''))
    reader.readAsText(file)
  })
