import { describe, expect, it, vi } from 'vitest'
import { buildEditorPaletteCommands } from './editorPaletteCommands'

const buildSource = (
  overrides: Partial<Parameters<typeof buildEditorPaletteCommands>[0]> = {}
) => ({
  panels: [
    { id: 'songs' as const, label: 'Songs' },
    { id: 'console' as const, label: 'Console' }
  ],
  songs: [
    { id: 'late-fusion', label: 'Late Fusion', code: '' },
    { id: 'saved-my-take', label: 'My take', code: '' }
  ],
  isPlaying: false,
  isLoopOn: true,
  openPanel: vi.fn(),
  playSong: vi.fn(),
  playOrPause: vi.fn(),
  stop: vi.fn(),
  toggleLoop: vi.fn(),
  saveSong: vi.fn(),
  openExport: vi.fn(),
  showShortcuts: vi.fn(),
  ...overrides
})

const findCommand = (commands: ReturnType<typeof buildEditorPaletteCommands>, id: string) =>
  commands.find((command) => command.id === id)

describe('buildEditorPaletteCommands', () => {
  it('offers one command for every panel and every song', () => {
    // Act
    const commands = buildEditorPaletteCommands(buildSource())

    // Assert
    expect(commands.filter(({ group }) => group === 'Panels').map(({ title }) => title)).toEqual([
      'Open Songs',
      'Open Console'
    ])
    expect(commands.filter(({ group }) => group === 'Songs').map(({ title }) => title)).toEqual([
      'Play Late Fusion',
      'Play My take'
    ])
  })

  it('opens the panel and plays the song that was picked', () => {
    // Arrange
    const source = buildSource()
    const commands = buildEditorPaletteCommands(source)

    // Act
    findCommand(commands, 'panel:console')?.run()
    findCommand(commands, 'song:saved-my-take')?.run()

    // Assert
    expect(source.openPanel).toHaveBeenCalledWith('console')
    expect(source.playSong).toHaveBeenCalledWith('saved-my-take')
  })

  it.each([
    [false, 'Play'],
    [true, 'Pause']
  ])('names the play command by what it does now: playing is %s', (isPlaying, expectedTitle) => {
    // Act
    const commands = buildEditorPaletteCommands(buildSource({ isPlaying }))

    // Assert
    expect(findCommand(commands, 'playback:play-pause')?.title).toBe(expectedTitle)
  })

  it.each([
    [true, 'Turn Loop off'],
    [false, 'Turn Loop on']
  ])('names the loop command by what it does now: loop is %s', (isLoopOn, expectedTitle) => {
    // Act
    const commands = buildEditorPaletteCommands(buildSource({ isLoopOn }))

    // Assert
    expect(findCommand(commands, 'playback:loop')?.title).toBe(expectedTitle)
  })

  it('runs the playback, save, export and shortcut actions', () => {
    // Arrange
    const source = buildSource()
    const commands = buildEditorPaletteCommands(source)

    // Act
    ;[
      'playback:play-pause',
      'playback:stop',
      'playback:loop',
      'song:save',
      'export:open',
      'help:shortcuts'
    ].forEach((id) => findCommand(commands, id)?.run())

    // Assert
    expect(source.playOrPause).toHaveBeenCalledTimes(1)
    expect(source.stop).toHaveBeenCalledTimes(1)
    expect(source.toggleLoop).toHaveBeenCalledTimes(1)
    expect(source.saveSong).toHaveBeenCalledTimes(1)
    expect(source.openExport).toHaveBeenCalledTimes(1)
    expect(source.showShortcuts).toHaveBeenCalledTimes(1)
  })
})
