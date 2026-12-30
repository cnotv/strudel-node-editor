import type { PaletteCommand } from '@webgamekit/strudel-flow'
import type { StrudelExample, StrudelTabId } from './types'

const PANELS_GROUP = 'Panels'
const SONGS_GROUP = 'Songs'
const PLAYBACK_GROUP = 'Playback'
const SONG_GROUP = 'Song'
const EXPORT_GROUP = 'Export'

type EditorPaletteSource = {
  panels: { id: StrudelTabId; label: string }[]
  songs: StrudelExample[]
  isPlaying: boolean
  isLoopOn: boolean
  openPanel: (panelId: StrudelTabId) => void
  playSong: (songId: string) => void
  playOrPause: () => void
  stop: () => void
  toggleLoop: () => void
  saveSong: () => void
  openExport: () => void
  showShortcuts: () => void
}

const buildPanelCommands = ({ panels, openPanel }: EditorPaletteSource): PaletteCommand[] =>
  panels.map(({ id, label }) => ({
    id: `panel:${id}`,
    title: `Open ${label}`,
    group: PANELS_GROUP,
    keywords: ['panel', 'tab', label],
    run: () => openPanel(id)
  }))

const buildSongCommands = ({ songs, playSong }: EditorPaletteSource): PaletteCommand[] =>
  songs.map(({ id, label }) => ({
    id: `song:${id}`,
    title: `Play ${label}`,
    group: SONGS_GROUP,
    keywords: ['song', 'load', 'open'],
    run: () => playSong(id)
  }))

const buildActionCommands = (source: EditorPaletteSource): PaletteCommand[] => [
  {
    id: 'playback:play-pause',
    title: source.isPlaying ? 'Pause' : 'Play',
    group: PLAYBACK_GROUP,
    keywords: ['start', 'stop'],
    run: source.playOrPause
  },
  { id: 'playback:stop', title: 'Stop and rewind', group: PLAYBACK_GROUP, run: source.stop },
  {
    id: 'playback:loop',
    title: source.isLoopOn ? 'Turn Loop off' : 'Turn Loop on',
    group: PLAYBACK_GROUP,
    keywords: ['repeat'],
    run: source.toggleLoop
  },
  {
    id: 'song:save',
    title: 'Save the song',
    group: SONG_GROUP,
    keywords: ['store', 'keep'],
    run: source.saveSong
  },
  {
    id: 'export:open',
    title: 'Export as WAV, MIDI or MP3',
    group: EXPORT_GROUP,
    keywords: ['download', 'render', 'wav', 'midi', 'mp3'],
    run: source.openExport
  },
  {
    id: 'help:shortcuts',
    title: 'Show keyboard shortcuts',
    group: SONG_GROUP,
    keywords: ['keys', 'help'],
    run: source.showShortcuts
  }
]

/**
 * What the shared command palette offers from the editor itself: its panels, every song, the
 * playback controls, saving and exporting.
 * @param source - the editor's panels, songs and state, and the actions each command runs
 * @returns the commands, grouped for the palette
 */
export const buildEditorPaletteCommands = (source: EditorPaletteSource): PaletteCommand[] => [
  ...buildActionCommands(source),
  ...buildPanelCommands(source),
  ...buildSongCommands(source)
]
