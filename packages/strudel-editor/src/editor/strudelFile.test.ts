import { afterEach, describe, expect, it, vi } from 'vitest'
import { isStrudelFile, splitStrudelFiles, watchLaunchedFiles } from './strudelFile'

const fileNamed = (name: string, text = ''): File => new File([text], name)

describe('isStrudelFile', () => {
  it.each([
    ['song.strudel', true],
    ['SONG.STRUDEL', true],
    ['song.strudel.txt', false],
    ['song.mid', false],
    ['strudel', false]
  ])('%s is %s', (name, expected) => {
    // Arrange, Act
    const result = isStrudelFile(fileNamed(name))

    // Assert
    expect(result).toBe(expected)
  })
})

describe('splitStrudelFiles', () => {
  it('keeps code files apart from files to transcribe, in order', () => {
    // Arrange
    const files = [
      fileNamed('a.mp3'),
      fileNamed('b.strudel'),
      fileNamed('c.mid'),
      fileNamed('d.strudel')
    ]

    // Act
    const { strudelFiles, otherFiles } = splitStrudelFiles(files)

    // Assert
    expect(strudelFiles.map((file) => file.name)).toEqual(['b.strudel', 'd.strudel'])
    expect(otherFiles.map((file) => file.name)).toEqual(['a.mp3', 'c.mid'])
  })
})

describe('watchLaunchedFiles', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'launchQueue')
  })

  it('does nothing where the browser has no launch queue', () => {
    // Arrange
    const onFiles = vi.fn()

    // Act
    watchLaunchedFiles(onFiles)

    // Assert
    expect(onFiles).not.toHaveBeenCalled()
  })

  it('passes the files the app was launched with', async () => {
    // Arrange
    const launched = fileNamed('song.strudel', 's("bd")')
    const handle = { getFile: async () => launched }
    const setConsumer = vi.fn()
    Reflect.set(window, 'launchQueue', { setConsumer })
    const onFiles = vi.fn()

    // Act
    watchLaunchedFiles(onFiles)
    await setConsumer.mock.calls[0][0]({ files: [handle] })

    // Assert
    expect(onFiles).toHaveBeenCalledWith([launched])
  })

  it('ignores a launch with no files', async () => {
    // Arrange
    const setConsumer = vi.fn()
    Reflect.set(window, 'launchQueue', { setConsumer })
    const onFiles = vi.fn()

    // Act
    watchLaunchedFiles(onFiles)
    await setConsumer.mock.calls[0][0]({ files: [] })

    // Assert
    expect(onFiles).not.toHaveBeenCalled()
  })
})
