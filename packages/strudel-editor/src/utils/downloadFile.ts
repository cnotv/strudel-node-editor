/**
 * Hands content to the browser as a file download.
 * @param fileContent The file's bytes or text.
 * @param fileName Name with its extension.
 * @param mimeType Media type of the content.
 */
export const downloadFile = (
  fileContent: ArrayBuffer | Uint8Array<ArrayBuffer> | string,
  fileName: string,
  mimeType: string
): void => {
  const url = URL.createObjectURL(new Blob([fileContent], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
