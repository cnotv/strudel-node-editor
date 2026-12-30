import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ComposeTab from './tabs/ComposeTab.vue'
import StrudelEditor from './StrudelEditor.vue'
import ExportTab from './tabs/ExportTab.vue'
import PatternLibrary from './tabs/PatternLibrary.vue'
import {
  STRUDEL_EXAMPLES,
  STRUDEL_SAVED_CODE_STORAGE_KEY,
  STRUDEL_SAVED_PATTERNS_STORAGE_KEY
} from './config'
import BassTab from './tabs/BassTab.vue'
import { ELECTRO_TUNES } from './songs'
import { usePaletteRegistry } from '@webgamekit/strudel-flow'
import type { StrudelCodeMirrorOptions } from './types'

const defaultSongCode = ELECTRO_TUNES.find(({ id }) => id === 'uptown-strut')?.code ?? ''

// Vue Flow needs a real layout engine; the browser tests mount it. This stand-in proves the
// view switches between the editor and the canvas while the graph state stays in the view.
vi.mock('@webgamekit/strudel-flow', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    StrudelFlowEditor: {
      name: 'StrudelFlowEditorStub',
      template: '<div class="strudel-flow-editor-stub" />'
    }
  }
})

const { mockPreviewSound, mockEvaluateCode } = vi.hoisted(() => ({
  mockPreviewSound: vi.fn(),
  mockEvaluateCode: vi.fn(async () => ({ success: true }))
}))

// The sound library fetches manifests over the network; the browser tests load the real one.
vi.mock('./strudelSoundLibrary', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./strudelSoundLibrary')>()
  return {
    ...actual,
    loadStrudelSoundLibrary: async () => ({ drumMachines: {} }),
    readStrudelSoundEntries: async () => [
      {
        name: 'bd',
        label: 'Bass drum',
        group: 'Dirt samples',
        type: 'sample',
        tag: '',
        sampleCount: 24
      },
      {
        name: 'casio',
        label: 'Casio',
        group: 'Dirt samples',
        type: 'sample',
        tag: '',
        sampleCount: 3
      },
      {
        name: 'rolandtr909_bd',
        label: 'Bass drum',
        group: 'Roland TR909',
        type: 'sample',
        tag: 'drum-machines',
        sampleCount: 4
      }
    ]
  }
})
vi.mock('./strudelPlayback', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./strudelPlayback')>()),
  previewStrudelSound: mockPreviewSound.mockResolvedValue(undefined),
  loadDefaultStrudelPlayback: async () => ({
    evaluateCode: mockEvaluateCode,
    stopPlayback: async () => undefined,
    readPosition: () => ({ cycle: 0, cyclesPerSecond: 0.5 }),
    seekToCycle: () => undefined,
    measureLoop: () => 1,
    measureLanes: () => [],
    setVolume: () => undefined
  })
}))

// CodeMirror and the Strudel engine only load in a real browser; the browser tests cover
// them. This stand-in keeps the code in a textarea so the view wiring can be checked.
vi.mock('./codeEditor/createStrudelCodeMirror', () => ({
  createStrudelCodeMirror: (options: StrudelCodeMirrorOptions) => {
    const codeField = document.createElement('textarea')
    codeField.className = 'fake-strudel-code'
    codeField.value = options.initialCode
    codeField.addEventListener('input', () => {
      options.onCodeChange(codeField.value)
      options.onDiagnosticsChange(
        codeField.value.includes('BROKEN')
          ? [{ from: 0, to: 6, line: 1, message: 'Syntax error: this code does not parse' }]
          : []
      )
    })
    options.parent.append(codeField)
    return {
      setCode: (patternCode: string) => {
        const changed = codeField.value !== patternCode
        codeField.value = patternCode
        return changed
      },
      applyEvaluation: () => undefined,
      highlight: () => undefined,
      clearHighlights: () => undefined,
      selectRange: (from: number, to: number) => codeField.setSelectionRange(from, to),
      destroy: () => codeField.remove()
    }
  }
}))

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }]
})

// A wrapper left mounted keeps reacting to the shared router, so a later test that opens flow
// mode would open it in every earlier wrapper too, each on a full song.
const mountedWrappers: { unmount: () => void }[] = []

const clearSavedState = async (): Promise<void> => {
  mountedWrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  await router.replace('/')
  localStorage.clear()
}

const readEditorCode = (wrapper: Awaited<ReturnType<typeof mountEditorView>>): string =>
  wrapper.find<HTMLTextAreaElement>('.fake-strudel-code').element.value

const mountEditorView = async () => {
  const wrapper = mount(StrudelEditor, { global: { plugins: [router] } })
  mountedWrappers.push(wrapper)
  // The editor module loads through a dynamic import, which outlasts a promise flush.
  await vi.waitFor(() => {
    expect(wrapper.find('.fake-strudel-code').exists()).toBe(true)
  })
  return wrapper
}

const openDrawer = async (
  wrapper: Awaited<ReturnType<typeof mountEditorView>>,
  label: string
): Promise<void> => {
  await wrapper.find(`button[aria-label="${label}"]`).trigger('click')
}

const clickMode = async (
  wrapper: Awaited<ReturnType<typeof mountEditorView>>,
  label: string
): Promise<void> => {
  const modeToggle = wrapper.get('button[aria-label="Flow editor"]')
  const isFlowMode = modeToggle.attributes('aria-pressed') === 'true'
  if (isFlowMode !== (label === 'Flow')) {
    await modeToggle.trigger('click')
  }
}

describe('StrudelEditor view', () => {
  // The flow pickers list the instrument presets from their store.
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(clearSavedState)

  it('renders the code with no top play button, and keeps the license note in the drawer', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const playButtonsBefore = wrapper.findAll('.strudel-editor__play')
    const drawerBefore = wrapper.find('.strudel-editor__drawer').exists()
    await openDrawer(wrapper, 'Settings')

    // Assert
    expect(wrapper.find('.fake-strudel-code').exists()).toBe(true)
    expect(playButtonsBefore).toHaveLength(0)
    expect(drawerBefore).toBe(false)
    expect(wrapper.find('.strudel-editor__license').text()).toContain('AGPL-3.0')
    expect(wrapper.find('.strudel-editor__license a').attributes('href')).toBe(
      'https://codeberg.org/uzu/strudel'
    )
  })

  it.each([
    ['an example menu over the code', '.strudel-editor__code > [role="combobox"]'],
    ['a status line', '.strudel-editor__status'],
    ['an error while nothing has failed', '.strudel-editor__error']
  ])('shows no %s', async (_part, selector) => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const part = wrapper.find(selector)

    // Assert
    expect(part.exists()).toBe(false)
  })

  it('starts with the default example code in the editor', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const codeField = wrapper.find<HTMLTextAreaElement>('.fake-strudel-code')

    // Assert
    expect(codeField.element.value).toBe(defaultSongCode)
  })

  it('updates the code as the player types', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    const codeField = wrapper.find('.fake-strudel-code')

    // Act
    await codeField.setValue('s("hh*8")')

    // Assert
    expect((codeField.element as HTMLTextAreaElement).value).toBe('s("hh*8")')
  })

  it('puts the tools in the toolbar as icons, with the help button for hints', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const toolLabels = wrapper
      .findAll('.strudel-editor__toolbar button')
      .map((button) => button.attributes('aria-label'))

    // Assert
    expect(toolLabels).toEqual([
      'Songs',
      'MIDI',
      'Instrument',
      'Synth',
      'Compose',
      'Sets',
      'Functions',
      'Outline',
      'Hints',
      'Console',
      'Settings'
    ])
  })

  it('hides the timeline when collapsed and brings it back when expanded', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    const timeline = () => wrapper.get('.strudel-timeline').element as HTMLElement

    // Act
    await wrapper.get('button[aria-label="Collapse timeline"]').trigger('click')
    const hiddenWhenCollapsed = timeline().style.display === 'none'
    await wrapper.get('button[aria-label="Expand timeline"]').trigger('click')

    // Assert
    expect(hiddenWhenCollapsed).toBe(true)
    expect(timeline().style.display).not.toBe('none')
  })

  it('puts the transport in the top bar and opens the export from its button', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const transportInTopBar = wrapper.find('.strudel-editor__top-bar [aria-label="Transport"]')
    await wrapper.get('.strudel-editor__top-bar button[aria-label="Export"]').trigger('click')

    // Assert
    expect(transportInTopBar.exists()).toBe(true)
    expect(wrapper.find('.strudel-editor__export').exists()).toBe(true)
  })

  it('names the loaded song in the top bar and flags it once the code changes', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    const songName = () => wrapper.find('.song-title__name').text()
    const songStatus = () => wrapper.find('.song-title__status')

    // Act
    const nameOnLoad = songName()
    await wrapper.find('.fake-strudel-code').setValue('s("cp*3")')
    const nameAfterEdit = songName()

    // Assert
    expect(nameOnLoad).toBe('Uptown Strut (funk)')
    expect(songStatus().exists() && songStatus().text()).toBe('Edited')
    expect(nameAfterEdit).toBe('Uptown Strut (funk)')
  })

  it('saves the edited song under its own name and shows when', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await wrapper.find('.fake-strudel-code').setValue('s("cp*3")')

    // Act
    await wrapper.find('.song-title__save').trigger('click')
    await nextTick()

    // Assert
    const stored = JSON.parse(localStorage.getItem(STRUDEL_SAVED_PATTERNS_STORAGE_KEY) ?? '[]')
    expect(stored[0]).toEqual({ name: 'Uptown Strut (funk)', code: 's("cp*3")' })
    expect(wrapper.find('.song-title__status').text()).toMatch(/^Saved \d/)
    expect(wrapper.find('.song-title__save').exists()).toBe(false)
  })

  it('toasts a new save and takes it back from Undo', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await wrapper.find('.fake-strudel-code').setValue('s("cp*3")')

    // Act
    await wrapper.find('.song-title__save').trigger('click')
    await nextTick()
    const toastText = wrapper.find('.toast-stack').text()
    await wrapper.find('.toast-stack button').trigger('click')
    await nextTick()

    // Assert
    expect(toastText).toContain('Saved Uptown Strut (funk)')
    expect(JSON.parse(localStorage.getItem(STRUDEL_SAVED_PATTERNS_STORAGE_KEY) ?? '[]')).toEqual([])
  })

  describe('keyboard shortcuts', () => {
    const pressKey = async (
      init: ConstructorParameters<typeof KeyboardEvent>[1]
    ): Promise<void> => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
      )
      await nextTick()
    }

    it('turns Loop off and on with L', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const loopLabel = (): string | undefined =>
        wrapper.find('.transport__loop').attributes('aria-label')

      // Act
      await pressKey({ key: 'l', code: 'KeyL' })
      const afterFirst = loopLabel()
      await pressKey({ key: 'l', code: 'KeyL' })

      // Assert
      expect(afterFirst).toBe('Loop off')
      expect(loopLabel()).toBe('Loop on')
    })

    it('opens the rail panels with Alt and a number', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await pressKey({ key: '2', code: 'Digit2', altKey: true })

      // Assert
      expect(wrapper.find('button[aria-label="MIDI"]').attributes('aria-pressed')).toBe('true')
    })

    it('shows the shortcut list on ? and hides it on Escape', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await pressKey({ key: '?', code: 'Slash', shiftKey: true })
      const wasOpen = wrapper.find('[role="dialog"][aria-label="Keyboard shortcuts"]').exists()
      await wrapper.get('[role="dialog"]').trigger('keydown.esc')

      // Assert
      expect(wasOpen).toBe(true)
      expect(wrapper.find('[role="dialog"][aria-label="Keyboard shortcuts"]').exists()).toBe(false)
    })

    it('leaves letters alone while the shortcut list is open', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await pressKey({ key: '?', code: 'Slash', shiftKey: true })

      // Act
      await pressKey({ key: 'l', code: 'KeyL' })

      // Assert
      expect(wrapper.find('.transport__loop').attributes('aria-label')).toBe('Loop on')
    })

    it('does not take letters typed into a text field', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await wrapper.find('.song-title__name').trigger('click')
      const field = wrapper.get<HTMLInputElement>('input[aria-label="Song name"]')

      // Act
      field.element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'l', code: 'KeyL', bubbles: true, cancelable: true })
      )
      await nextTick()

      // Assert
      expect(wrapper.find('.transport__loop').attributes('aria-label')).toBe('Loop on')
    })

    it('saves the song on Cmd or Ctrl plus S', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await wrapper.find('.fake-strudel-code').setValue('s("cp*3")')

      // Act
      await pressKey({ key: 's', code: 'KeyS', ctrlKey: true })

      // Assert
      const stored = JSON.parse(localStorage.getItem(STRUDEL_SAVED_PATTERNS_STORAGE_KEY) ?? '[]')
      expect(stored[0]).toEqual({ name: 'Uptown Strut (funk)', code: 's("cp*3")' })
    })
  })

  describe('problem bar', () => {
    const breakTheCode = async (wrapper: Awaited<ReturnType<typeof mountEditorView>>) => {
      const codeField = wrapper.get<HTMLTextAreaElement>('.fake-strudel-code')
      await codeField.setValue('BROKEN code')
    }

    it('names the line when the code stops parsing and clears once it parses again', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      const before = wrapper.find('.strudel-diagnostics').exists()
      await breakTheCode(wrapper)
      const whileBroken = wrapper.find('.strudel-diagnostics').text()
      await wrapper.get('.fake-strudel-code').setValue('s("bd")')

      // Assert
      expect(before).toBe(false)
      expect(whileBroken).toContain('Line 1: Syntax error')
      expect(wrapper.find('.strudel-diagnostics').exists()).toBe(false)
    })

    it('selects the problem from Go to line', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await breakTheCode(wrapper)

      // Act
      await wrapper.get('.strudel-diagnostics button').trigger('click')

      // Assert
      const codeField = wrapper.get<HTMLTextAreaElement>('.fake-strudel-code').element
      expect([codeField.selectionStart, codeField.selectionEnd]).toEqual([0, 6])
    })

    it('opens the Compose tab from Fix with AI', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await breakTheCode(wrapper)
      const fixButton = wrapper
        .findAll('.strudel-diagnostics button')
        .find((button) => button.text().includes('Fix with AI'))

      // Act
      await fixButton?.trigger('click')

      // Assert
      expect(wrapper.get('button[aria-label="Compose"]').attributes('aria-pressed')).toBe('true')
    })
  })

  describe('section markers', () => {
    it('names a section on the timeline, keeps it for the song and removes it', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await wrapper.get('button[aria-label="Name a section"]').trigger('click')

      // Act
      await wrapper.get('input[aria-label^="Name for the section"]').setValue('Drop')
      await wrapper.get('.strudel-timeline__section-form').trigger('submit')
      const afterAdd = wrapper.find('button[aria-label^="Jump to Drop"]').exists()
      await wrapper.get('button[aria-label="Remove section Drop"]').trigger('click')

      // Assert
      expect(afterAdd).toBe(true)
      expect(wrapper.find('button[aria-label^="Jump to Drop"]').exists()).toBe(false)
    })
  })

  describe('settings', () => {
    it('shares the text size between the toolbar and Settings', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await openDrawer(wrapper, 'Settings')

      // Act
      await wrapper.get('button[aria-label="Larger text"]').trigger('click')
      await flushPromises()

      // Assert
      expect(wrapper.find('.strudel-settings').text()).toContain('+1 px')
    })
  })

  describe('song switcher', () => {
    const readSongName = (wrapper: Awaited<ReturnType<typeof mountEditorView>>): string =>
      wrapper.get('.song-title__name').text()

    it('steps to the next and the previous song and back', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const first = readSongName(wrapper)

      // Act
      await wrapper.get('button[aria-label="Next song"]').trigger('click')
      await flushPromises()
      const second = readSongName(wrapper)
      await wrapper.get('button[aria-label="Previous song"]').trigger('click')
      await flushPromises()

      // Assert
      expect(second).not.toBe(first)
      expect(readSongName(wrapper)).toBe(first)
    })

    it('remembers the songs loaded, for the recent list', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await wrapper.get('button[aria-label="Next song"]').trigger('click')
      await flushPromises()

      // Assert
      expect(JSON.parse(localStorage.getItem('strudel-editor-recent-songs') ?? '[]').length).toBe(2)
    })
  })

  describe('loop region', () => {
    it('loops a section picked on the timeline until it is cleared', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await wrapper.get('button[aria-label="Loop a section"]').trigger('click')

      // Act
      const picker = wrapper.get('[data-testid="loop-picker"]')
      await picker.trigger('pointerdown', { clientX: 0, pointerId: 1 })
      await picker.trigger('pointerup', { clientX: 0, pointerId: 1 })
      const chip = wrapper.find('button[aria-label="Looping Bar 1, clear"]')
      await chip.trigger('click')

      // Assert
      expect(chip.exists()).toBe(true)
      expect(wrapper.find('.strudel-timeline__region-chip').exists()).toBe(false)
    })
  })

  describe('rail badges', () => {
    it('counts the hints on the Hints button, matching what the tab lists', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const badge = wrapper.get('button[aria-label="Hints"] .strudel-editor__tool-badge')
      await openDrawer(wrapper, 'Hints')

      // Act
      const hintRows = wrapper.findAll('.strudel-hints li').length

      // Assert
      expect(badge.text()).toBe(String(hintRows))
      expect(wrapper.get('#tool-badge-hints').text()).toContain(`${hintRows} hint`)
    })

    it('has no badge on the Console button while it holds no errors', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Assert
      expect(
        wrapper.find('button[aria-label="Console"] .strudel-editor__tool-badge').exists()
      ).toBe(false)
    })
  })

  describe('outline', () => {
    it('lists the patterns of the song and jumps to one in the code', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const codeField = wrapper.get<HTMLTextAreaElement>('.fake-strudel-code')
      await codeField.setValue('setcpm(120)\n$: s("bd*4")\n$: note("c3")')
      await openDrawer(wrapper, 'Outline')

      // Act
      await wrapper.get('button[aria-label="Go to note(\\"c3\\"), line 3"]').trigger('click')

      // Assert
      expect(wrapper.findAll('.strudel-outline__item')).toHaveLength(2)
      expect(codeField.element.selectionStart).toBe(codeField.element.value.indexOf('$: note'))
    })

    it('mutes a pattern by editing its line and unmutes it again', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const codeField = wrapper.get<HTMLTextAreaElement>('.fake-strudel-code')
      await codeField.setValue('$: s("bd*4")\n$: s("hh*8")')
      await openDrawer(wrapper, 'Outline')

      // Act
      await wrapper.get('button[aria-label="Mute s(\\"hh*8\\")"]').trigger('click')
      const muted = codeField.element.value
      await wrapper.get('button[aria-label="Unmute s(\\"hh*8\\")"]').trigger('click')

      // Assert
      expect(muted).toBe('$: s("bd*4")\n_$: s("hh*8")')
      expect(codeField.element.value).toBe('$: s("bd*4")\n$: s("hh*8")')
    })
  })

  describe('reviewing an edit before it lands', () => {
    const startFromBareKick = '$: s("bd*4")'

    const openHintsWithKick = async () => {
      const wrapper = await mountEditorView()
      const codeField = wrapper.get<HTMLTextAreaElement>('.fake-strudel-code')
      await codeField.setValue(startFromBareKick)
      await openDrawer(wrapper, 'Hints')
      return { wrapper, codeField }
    }

    const pressFirstHint = async (wrapper: Awaited<ReturnType<typeof mountEditorView>>) => {
      const hintButton = wrapper
        .findAll('.strudel-hints button')
        .find((button) => ['Add', 'Mute', 'Remove'].includes(button.text()))
      await hintButton?.trigger('click')
    }

    beforeEach(() => localStorage.clear())

    it('shows a hint as a diff and leaves the code alone until Apply', async () => {
      // Arrange
      const { wrapper, codeField } = await openHintsWithKick()

      // Act
      await pressFirstHint(wrapper)
      const codeWhileReviewing = codeField.element.value
      const dialogShown = wrapper.find('[role="dialog"][aria-label^="Review"]').exists()
      await wrapper
        .findAll('.review-change button')
        .find((button) => button.text() === 'Apply')
        ?.trigger('click')

      // Assert
      expect(dialogShown).toBe(true)
      expect(codeWhileReviewing).toBe(startFromBareKick)
      expect(codeField.element.value).not.toBe(startFromBareKick)
      expect(wrapper.find('.review-change').exists()).toBe(false)
    })

    it('keeps the code as it was after Discard', async () => {
      // Arrange
      const { wrapper, codeField } = await openHintsWithKick()
      await pressFirstHint(wrapper)

      // Act
      await wrapper
        .findAll('.review-change button')
        .find((button) => button.text() === 'Discard')
        ?.trigger('click')

      // Assert
      expect(codeField.element.value).toBe(startFromBareKick)
      expect(wrapper.find('.review-change').exists()).toBe(false)
    })

    it('shows what Compose wrote as a diff before it replaces the code', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const codeField = wrapper.get<HTMLTextAreaElement>('.fake-strudel-code')
      await codeField.setValue(startFromBareKick)
      await openDrawer(wrapper, 'Compose')

      // Act
      wrapper.findComponent(ComposeTab).vm.$emit('apply', '$: s("bd*4")\n$: s("hh*8")')
      await nextTick()

      // Assert
      expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe(
        'Review Edit from Compose'
      )
      expect(wrapper.get('[role="status"]').text()).toBe('1 added, 0 removed')
      expect(codeField.element.value).toBe(startFromBareKick)
    })

    it('applies a hint at once once review is switched off in Settings', async () => {
      // Arrange
      localStorage.setItem('strudel-editor-review-edits', 'off')
      const { wrapper, codeField } = await openHintsWithKick()

      // Act
      await pressFirstHint(wrapper)

      // Assert
      expect(wrapper.find('.review-change').exists()).toBe(false)
      expect(codeField.element.value).not.toBe(startFromBareKick)
    })
  })

  describe('phone sheet', () => {
    it('has a grabber on the open panel that swaps between half and full height', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await openDrawer(wrapper, 'Hints')
      const drawer = () => wrapper.get('.strudel-editor__drawer').attributes('style') ?? ''

      // Act
      const halfStyle = drawer()
      await wrapper.get('button[aria-label="Make the panel full height"]').trigger('click')
      const fullStyle = drawer()

      // Assert
      expect(halfStyle).toContain('--strudel-sheet-height: 50dvh')
      expect(fullStyle).toContain('--strudel-sheet-height: 90dvh')
      expect(wrapper.find('button[aria-label="Make the panel half height"]').exists()).toBe(true)
    })

    it('closes the panel when the grabber is swiped down', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await openDrawer(wrapper, 'Hints')
      const grabber = wrapper.get('.strudel-editor__sheet-grabber')
      const finger = (type: string, clientY: number): Event =>
        Object.assign(new Event(type, { bubbles: true }), { pointerId: 3, clientY })

      // Act
      grabber.element.dispatchEvent(finger('pointerdown', 300))
      grabber.element.dispatchEvent(finger('pointermove', 900))
      grabber.element.dispatchEvent(finger('pointerup', 900))
      await nextTick()

      // Assert
      expect(wrapper.find('.strudel-editor__drawer').exists()).toBe(false)
    })
  })

  describe('code appearance', () => {
    beforeEach(() => localStorage.clear())

    it('grows the code text from the toolbar', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await wrapper.get('button[aria-label="Larger text"]').trigger('click')

      // Assert
      expect(wrapper.get('.strudel-editor__code-editor').attributes('style')).toContain(
        'calc(var(--font-size-md) + 1px)'
      )
    })

    it('stops wrapping long lines from the toolbar', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await wrapper.get('button[aria-label="Stop wrapping long lines"]').trigger('click')

      // Assert
      expect(wrapper.get('.strudel-editor__code-editor').attributes('style')).toContain(
        '--strudel-code-white-space: pre'
      )
      expect(wrapper.find('button[aria-label="Wrap long lines"]').attributes('aria-pressed')).toBe(
        'false'
      )
    })

    it('turns the playing-step boxes off from the toolbar and remembers it', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await wrapper.get('button[aria-label="Stop boxing playing steps"]').trigger('click')

      // Assert
      expect(wrapper.get('button[aria-label="Box playing steps"]').attributes('aria-pressed')).toBe(
        'false'
      )
      expect(localStorage.getItem('strudel-editor-step-highlight')).toBe('off')
    })

    it('starts with the boxes off when they were left off', async () => {
      // Arrange
      localStorage.setItem('strudel-editor-step-highlight', 'off')

      // Act
      const wrapper = await mountEditorView()

      // Assert
      expect(wrapper.find('button[aria-label="Box playing steps"]').exists()).toBe(true)
    })

    it('changes the size with Ctrl plus = only while the code has focus', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      const press = (target: Element): void => {
        target.dispatchEvent(
          new KeyboardEvent('keydown', { key: '=', ctrlKey: true, bubbles: true, cancelable: true })
        )
      }

      // Act
      press(document.body)
      await nextTick()
      const sizeAfterOutside = wrapper.get('.strudel-editor__code-editor').attributes('style')
      const insideEditor = document.createElement('div')
      insideEditor.className = 'cm-editor'
      document.body.append(insideEditor)
      press(insideEditor)
      await nextTick()
      insideEditor.remove()

      // Assert
      expect(sizeAfterOutside).not.toContain('+ 1px')
      expect(wrapper.get('.strudel-editor__code-editor').attributes('style')).toContain('+ 1px')
    })
  })

  describe('command palette', () => {
    // The palette is one shared state for the app, so a test starts it closed.
    beforeEach(() => usePaletteRegistry().close())

    const openPalette = async (): Promise<void> => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'k',
          code: 'KeyK',
          ctrlKey: true,
          bubbles: true,
          cancelable: true
        })
      )
      await nextTick()
    }

    it('opens with Ctrl+K in code mode and lists panels, songs and actions', async () => {
      // Arrange
      const wrapper = await mountEditorView()

      // Act
      await openPalette()

      // Assert
      const titles = wrapper.findAll('.strudel-flow-palette__title').map((title) => title.text())
      expect(wrapper.find('[role="dialog"][aria-label="Command palette"]').exists()).toBe(true)
      expect(titles).toEqual(
        expect.arrayContaining([
          'Open Songs',
          'Open Console',
          'Save the song',
          'Play Uptown Strut (funk)'
        ])
      )
    })

    it('runs the command that is picked', async () => {
      // Arrange
      const wrapper = await mountEditorView()
      await openPalette()

      // Act
      await wrapper.get('input[aria-label="Search commands"]').setValue('Open Console')
      await wrapper.get('.strudel-flow-palette__item').trigger('click')

      // Assert
      expect(wrapper.find('button[aria-label="Console"]').attributes('aria-pressed')).toBe('true')
    })
  })

  it('saves under a new name when the song is renamed in the top bar', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await wrapper.find('.song-title__name').trigger('click')

    // Act
    await wrapper.find('input[aria-label="Song name"]').setValue('My take')
    await wrapper.find('input[aria-label="Song name"]').trigger('keydown.enter')
    await nextTick()

    // Assert
    const stored = JSON.parse(localStorage.getItem(STRUDEL_SAVED_PATTERNS_STORAGE_KEY) ?? '[]')
    expect(stored[0].name).toBe('My take')
    expect(wrapper.find('.song-title__name').text()).toBe('My take')
  })

  it('shows the tempo in the top bar', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const tempo = wrapper.get('.strudel-editor__top-bar .strudel-editor__tempo').text()

    // Assert
    expect(tempo).toMatch(/^\d+ BPM$/)
  })

  it('resizes the side panel from its handle with the arrow keys', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await openDrawer(wrapper, 'Songs')

    // Act
    await wrapper.get('[role="separator"][aria-label="Resize panel"]').trigger('keydown', {
      key: 'ArrowLeft'
    })

    // Assert
    expect(wrapper.get('.strudel-editor').attributes('style')).toContain(
      '--strudel-drawer-width: 288px'
    )
  })

  it('docks the console under the side panel and undocks it again', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await openDrawer(wrapper, 'Console')

    // Act
    await wrapper.get('button[aria-label="Dock console"]').trigger('click')
    const dockedWithoutPanel =
      wrapper.find('.strudel-editor__console-dock').exists() &&
      !wrapper.find('.strudel-editor__drawer-title').exists()
    await openDrawer(wrapper, 'Songs')
    const dockedBesidePanel =
      wrapper.find('.strudel-editor__console-dock').exists() &&
      wrapper.find('.strudel-editor__drawer-title').exists()
    await wrapper.get('button[aria-label="Undock console"]').trigger('click')

    // Assert
    expect(dockedWithoutPanel).toBe(true)
    expect(dockedBesidePanel).toBe(true)
    expect(wrapper.find('.strudel-editor__console-dock').exists()).toBe(false)
  })

  it('labels the toolbar groups so each tool says what it is for', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const groupLabels = wrapper.findAll('.strudel-editor__tool-group').map((label) => label.text())

    // Assert
    expect(groupLabels).toEqual(['Create', 'Shape', 'System'])
  })

  it('opens the hints in a drawer from the help button and closes it again', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const hintsBefore = wrapper.find('.strudel-hints').exists()
    await openDrawer(wrapper, 'Hints')
    const hintsOpen = wrapper.find('.strudel-hints').exists()
    await openDrawer(wrapper, 'Hints')

    // Assert
    expect(hintsBefore).toBe(false)
    expect(hintsOpen).toBe(true)
    expect(wrapper.find('.strudel-editor__drawer').exists()).toBe(false)
  })

  it('splits the songs drawer into music and import sub-tabs', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    await openDrawer(wrapper, 'Songs')
    const subTabLabels = wrapper
      .findAll('.strudel-editor__drawer-tabs button')
      .map((button) => button.attributes('aria-label'))
    const musicGroups = wrapper
      .findAll('.strudel-patterns__group-title')
      .map((title) => title.text())
    const musicLinks = wrapper.findAll('.strudel-patterns__link')
    await wrapper.find('.strudel-editor__drawer-tabs button[aria-label="Import"]').trigger('click')

    // Assert
    expect(subTabLabels).toEqual(['Music', 'Import'])
    expect(musicGroups).toEqual([`Samples (${ELECTRO_TUNES.length})`])
    expect(musicLinks.map((link) => [link.text(), link.attributes('href')])).toEqual(
      ELECTRO_TUNES.map((song) => [song.label, `/?pattern=${song.id}`])
    )
    expect(wrapper.find('.strudel-import').exists()).toBe(true)
  })

  it('lists the songs', () => {
    // Arrange / Act
    const labels = ELECTRO_TUNES.map((song) => song.label)

    // Assert
    expect(labels).toEqual([
      'Dust and Diesel (stoner rock)',
      'Sun Bleached (stoner rock)',
      'Rust and Rain (grunge)',
      'Paper Skies (grunge)',
      'Uptown Strut (funk)',
      'Acid Doom (psytrance doom)',
      'Late Fusion (jazz funk)',
      'Psy Funk Jazz (psytrance funk jazz)',
      'Doom Thrash Psy (psytrance doom thrash)',
      'Black Neon (drum and bass synthwave)',
      'Amber Fog (acid techno)',
      'Basement Tape (boom bap)',
      'Desert Pilgrim (psy trance)',
      'Penny Drop (blues trance)',
      'Steel Current (liquid DnB)',
      'Grease Break (breakbeat funk)',
      'Grease Head (funk)',
      'Warehouse Grease (funk techno)',
      'Iron Tide (sludge techno)',
      'Progressive Acid Techno Piano',
      'Trance Techno Piano'
    ])
  })

  it('saves the code under the export name, lists it first in music, and deletes it', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await wrapper.find('.fake-strudel-code').setValue('s("cp*3")')
    await openDrawer(wrapper, 'Songs')
    const saveButton = wrapper.find('button[aria-label="Save pattern"]')
    const disabledWithoutName = saveButton.attributes('disabled') !== undefined

    // Act
    await wrapper.find('.strudel-export input').setValue('My beat')
    await wrapper.find('.strudel-export form').trigger('submit')
    const savedLink = wrapper.find('.strudel-patterns__link')
    const savedIcon = wrapper.find('.strudel-patterns__saved-icon')
    await wrapper.find('button[aria-label="Delete My beat"]').trigger('click')

    // Assert
    expect(disabledWithoutName).toBe(true)
    expect(savedIcon.exists()).toBe(true)
    expect([savedLink.text(), savedLink.attributes('href')]).toEqual([
      'My beat',
      '/?pattern=saved-my-beat'
    ])
    expect(wrapper.find('button[aria-label="Delete My beat"]').exists()).toBe(false)
  })

  it.each([
    ['an example', STRUDEL_EXAMPLES.at(-1)],
    ['an electro tune', ELECTRO_TUNES[0]]
  ])('loads %s when the address moves to it', async (_kind, pattern) => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    await router.push({ query: { pattern: pattern?.id } })

    // Assert
    await vi.waitFor(() => {
      expect(readEditorCode(wrapper)).toBe(pattern?.code)
    })
  })

  it('opens the Instrument tab on the instrument the address names, and writes the pick back', async () => {
    // Arrange
    // jsdom has no audio inputs, which the tab lists as soon as it is shown.
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { enumerateDevices: async () => [] }
    })
    await router.push({ query: { tab: 'instrument', instrument: 'guitar' } })
    const wrapper = await mountEditorView()
    const bassTab = wrapper.findComponent(BassTab)

    // Act
    const addressed = bassTab.props('instrument')
    bassTab.vm.$emit('update:instrument', 'bass')

    // Assert
    expect(addressed).toBe('guitar')
    await vi.waitFor(() => {
      expect(router.currentRoute.value.query.instrument).toBe('bass')
    })
    Reflect.deleteProperty(navigator, 'mediaDevices')
  })

  it('plays a song as soon as it is clicked', async () => {
    // Arrange
    mockEvaluateCode.mockClear()
    const wrapper = await mountEditorView()
    await openDrawer(wrapper, 'Songs')
    const songLink = wrapper
      .findAll('.strudel-patterns__link')
      .find((link) => link.attributes('href') === `/?pattern=${ELECTRO_TUNES[1].id}`)

    // Act
    await songLink?.trigger('click')

    // Assert
    await vi.waitFor(() => {
      expect(mockEvaluateCode).toHaveBeenCalledWith(ELECTRO_TUNES[1].code)
    })
    expect(readEditorCode(wrapper)).toBe(ELECTRO_TUNES[1].code)
  })

  it('stays silent when the address opens a pattern', async () => {
    // Arrange
    mockEvaluateCode.mockClear()
    const wrapper = await mountEditorView()

    // Act
    await router.push({ query: { pattern: ELECTRO_TUNES[1].id } })
    await vi.waitFor(() => {
      expect(readEditorCode(wrapper)).toBe(ELECTRO_TUNES[1].code)
    })
    await flushPromises()

    // Assert
    expect(mockEvaluateCode).not.toHaveBeenCalled()
  })

  it('opens on the pattern its address names', async () => {
    // Arrange
    await router.replace({ query: { pattern: ELECTRO_TUNES[0].id } })

    // Act
    const wrapper = await mountEditorView()

    // Assert
    expect(readEditorCode(wrapper)).toBe(ELECTRO_TUNES[0].code)
  })

  it.each([
    ['the code saved on the last visit', '', 's("cp*3")'],
    [
      'the pattern its address names, over saved code',
      `/?pattern=${ELECTRO_TUNES[0].id}`,
      ELECTRO_TUNES[0].code
    ]
  ])('opens on %s', async (_case, address, expectedCode) => {
    // Arrange
    localStorage.setItem(STRUDEL_SAVED_CODE_STORAGE_KEY, 's("cp*3")')
    await router.replace(address || '/')

    // Act
    const wrapper = await mountEditorView()

    // Assert
    expect(readEditorCode(wrapper)).toBe(expectedCode)
  })

  it('keeps the default example for an address that names no pattern', async () => {
    // Arrange
    await router.replace({ query: { pattern: 'no-such-pattern' } })

    // Act
    const wrapper = await mountEditorView()

    // Assert
    expect(readEditorCode(wrapper)).toBe(defaultSongCode)
  })

  it.each([
    ['a tab', '/?tab=midi', 'MIDI', defaultSongCode, { tab: 'midi' }],
    [
      'a tab and a pattern',
      `/?tab=export&pattern=${ELECTRO_TUNES[0].id}`,
      'Songs',
      ELECTRO_TUNES[0].code,
      { tab: 'songs', pattern: ELECTRO_TUNES[0].id }
    ],
    ['an old tab anchor', '/#export', 'Songs', defaultSongCode, { tab: 'songs' }],
    [
      'an old pattern anchor',
      `/#${ELECTRO_TUNES[0].id}`,
      null,
      ELECTRO_TUNES[0].code,
      { pattern: ELECTRO_TUNES[0].id }
    ]
  ])(
    'opens on %s named by the address',
    async (_case, address, drawerTitle, expectedCode, expectedQuery) => {
      // Arrange
      await router.replace(address)

      // Act
      const wrapper = await mountEditorView()

      // Assert
      await vi.waitFor(() => {
        expect(router.currentRoute.value.query).toEqual(expectedQuery)
        expect(router.currentRoute.value.hash).toBe('')
        expect(readEditorCode(wrapper)).toBe(expectedCode)
      })
      const drawerHeading = wrapper.find('.strudel-editor__drawer-title')
      expect(drawerHeading.exists() ? drawerHeading.text() : null).toBe(drawerTitle)
    }
  )

  it('writes the drawer it opens into the address, beside the pattern, and clears it on close', async () => {
    // Arrange
    await router.replace({ query: { pattern: ELECTRO_TUNES[0].id } })
    const wrapper = await mountEditorView()

    // Act
    await openDrawer(wrapper, 'Songs')
    await flushPromises()
    const openedQuery = router.currentRoute.value.query
    await openDrawer(wrapper, 'Songs')
    await flushPromises()

    // Assert
    expect(openedQuery).toEqual({ pattern: ELECTRO_TUNES[0].id, tab: 'songs' })
    expect(router.currentRoute.value.query).toEqual({ pattern: ELECTRO_TUNES[0].id })
  })

  it('opens in flow mode when the address names it, and drops the key on a switch to code', async () => {
    // Arrange
    await router.replace({ query: { mode: 'flow' } })
    const wrapper = await mountEditorView()
    await flushPromises()
    const openedInFlow = wrapper.find('.strudel-editor__flow').exists()

    // Act
    await router.replace({ query: {} })
    await flushPromises()

    // Assert
    expect(openedInFlow).toBe(true)
    expect(wrapper.find('.strudel-editor__flow').exists()).toBe(false)
    expect(router.currentRoute.value.query).toEqual({})
  })

  it('writes the flow mode into the address when it opens', async () => {
    // Arrange
    await router.replace({ query: { pattern: ELECTRO_TUNES[0].id } })
    const wrapper = await mountEditorView()

    // Act
    await router.replace({ query: { pattern: ELECTRO_TUNES[0].id, mode: 'flow' } })
    await flushPromises()

    // Assert
    expect(wrapper.find('.strudel-editor__flow').exists()).toBe(true)
    expect(router.currentRoute.value.query).toEqual({ pattern: ELECTRO_TUNES[0].id, mode: 'flow' })
  })

  it('opens the Songs tab from the link in the MIDI tab', async () => {
    // Arrange
    await router.replace({ query: { tab: 'midi' } })
    const wrapper = await mountEditorView()

    // Act
    await wrapper.find('.strudel-midi__link').trigger('click')

    // Assert
    await vi.waitFor(() => {
      expect(wrapper.find('.strudel-editor__drawer-title').text()).toBe('Songs')
    })
    expect(router.currentRoute.value.query).toEqual({ tab: 'songs' })
  })

  it('keeps edits made since a pattern was picked when only the tab in the address changes', async () => {
    // Arrange
    await router.replace({ query: { pattern: ELECTRO_TUNES[0].id } })
    const wrapper = await mountEditorView()
    await wrapper.find('.fake-strudel-code').setValue('s("cp*3")')

    // Act
    await router.push({ query: { pattern: ELECTRO_TUNES[0].id, tab: 'midi' } })
    await flushPromises()

    // Assert
    expect(wrapper.find('.strudel-editor__drawer-title').text()).toBe('MIDI')
    expect(readEditorCode(wrapper)).toBe('s("cp*3")')
  })

  it('opens the console drawer', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    await openDrawer(wrapper, 'Console')

    // Assert
    expect(wrapper.find('.strudel-console').exists()).toBe(true)
  })

  it('opens flow mode on the code as it is and writes the code once the patch changes', async () => {
    // Arrange
    localStorage.setItem(STRUDEL_SAVED_CODE_STORAGE_KEY, STRUDEL_EXAMPLES[0].code)
    const wrapper = await mountEditorView()
    const originalCode = readEditorCode(wrapper)

    // Act
    await clickMode(wrapper, 'Flow')
    await vi.waitFor(() => {
      expect(wrapper.find('.strudel-flow-editor-stub').exists()).toBe(true)
    })
    await openDrawer(wrapper, 'Functions')
    const codeOnOpen = readEditorCode(wrapper)
    // The palette renders with the flow tab, which can land a tick after the canvas on a slow run.
    await vi.waitFor(() => {
      expect(wrapper.find('button[aria-label="Add note function"]').exists()).toBe(true)
    })
    await wrapper.find('button[aria-label="Add note function"]').trigger('click')
    await flushPromises()
    const codeAfterAdd = readEditorCode(wrapper)
    await clickMode(wrapper, 'Code')

    // Assert
    expect(codeOnOpen).toBe(originalCode)
    expect(codeAfterAdd).toContain('$: s("bd sd, hh*8")')
    expect(codeAfterAdd).toContain('$: note(')
    expect(wrapper.find('.strudel-flow-editor-stub').exists()).toBe(false)
    expect(readEditorCode(wrapper)).toBe(codeAfterAdd)
  })

  it('rebuilds the graph from code and keeps the same code when flow mode opens', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    const code = ['setcpm(100/4)', '$: n("[0 2] [4]").scale("D4:minor").sound("sine")'].join('\n')

    // Act
    await wrapper.find('.fake-strudel-code').setValue(code)
    await clickMode(wrapper, 'Flow')
    await vi.waitFor(() => {
      expect(wrapper.find('.strudel-flow-editor-stub').exists()).toBe(true)
    })
    await clickMode(wrapper, 'Code')

    // Assert
    expect(readEditorCode(wrapper)).toBe(code)
  })

  it('shows a flow error in the main editor area instead of the side panel', async () => {
    // Arrange
    localStorage.setItem(STRUDEL_SAVED_CODE_STORAGE_KEY, '')
    const wrapper = await mountEditorView()

    // Act
    await clickMode(wrapper, 'Flow')
    await vi.waitFor(() => {
      expect(wrapper.find('.strudel-editor__error').exists()).toBe(true)
    })

    // Assert
    expect(wrapper.find('.strudel-editor__error').text()).toContain('instrument')
    expect(wrapper.find('.strudel-flow-tab [role="alert"]').exists()).toBe(false)
  })

  it('previews an instrument preset from a flow picker before its sounds are registered', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await clickMode(wrapper, 'Flow')
    await vi.waitFor(() => {
      expect(wrapper.find('.strudel-flow-editor-stub').exists()).toBe(true)
    })
    const flowEditor = wrapper.findComponent({ name: 'StrudelFlowEditorStub' })
    const previewSound = flowEditor.vm.$attrs['preview-sound']

    // Act
    if (typeof previewSound === 'function') {
      previewSound('chainsaw_chord')
    }

    // Assert
    expect(mockPreviewSound).toHaveBeenCalledWith('chainsaw_chord', 'sample')
  })

  it('returns to code mode when a listed pattern is picked from flow mode', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await clickMode(wrapper, 'Flow')
    await vi.waitFor(() => {
      expect(wrapper.find('.strudel-flow-editor-stub').exists()).toBe(true)
    })

    // Act
    await openDrawer(wrapper, 'Songs')
    const flowStayedOpen = wrapper.find('.strudel-flow-editor-stub').exists()
    await wrapper.find('.strudel-patterns__link').trigger('click')

    // Assert
    expect(flowStayedOpen).toBe(true)
    expect(wrapper.find('.strudel-flow-editor-stub').exists()).toBe(false)
    expect(readEditorCode(wrapper)).toBe(ELECTRO_TUNES[0].code)
  })

  it('opens the settings drawer', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    await openDrawer(wrapper, 'Settings')

    // Assert
    expect(wrapper.find('.strudel-settings').exists()).toBe(true)
  })

  it('shows the Functions tool in code mode and in flow mode', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    const inCodeMode = wrapper.find('button[aria-label="Functions"]').exists()
    await clickMode(wrapper, 'Flow')
    const inFlowMode = wrapper.find('button[aria-label="Functions"]').exists()

    // Assert
    expect(inCodeMode).toBe(true)
    expect(inFlowMode).toBe(true)
  })
})

describe('host events', () => {
  it('emits the code it starts with, then each change', async () => {
    // Arrange
    const wrapper = await mountEditorView()

    // Act
    wrapper.find<HTMLTextAreaElement>('.fake-strudel-code').setValue('s("sd")')
    await nextTick()

    // Assert
    expect(wrapper.emitted('update:code')?.[0]).toEqual([defaultSongCode])
    expect(wrapper.emitted('update:code')?.at(-1)).toEqual(['s("sd")'])
  })

  it('shows the code a host passes in v-model:code', async () => {
    // Arrange
    const wrapper = mount(StrudelEditor, {
      props: { code: 's("hh")' },
      global: { plugins: [router] }
    })
    mountedWrappers.push(wrapper)
    await vi.waitFor(() => {
      expect(wrapper.find('.fake-strudel-code').exists()).toBe(true)
    })

    // Act
    await wrapper.setProps({ code: 's("cp")' })

    // Assert
    expect(readEditorCode(wrapper)).toBe('s("cp")')
  })

  it('emits the saved songs after a save', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await router.replace('/?tab=export')
    await vi.waitFor(() => {
      expect(wrapper.findComponent(ExportTab).exists()).toBe(true)
    })

    // Act
    wrapper.findComponent(ExportTab).vm.$emit('save', 'Night Drive')

    // Assert
    expect(wrapper.emitted('saved')?.[0]).toEqual([
      [{ id: 'saved-night-drive', label: 'Night Drive', code: readEditorCode(wrapper) }]
    ])
  })

  it('emits the saved songs after a delete', async () => {
    // Arrange
    localStorage.setItem(
      STRUDEL_SAVED_PATTERNS_STORAGE_KEY,
      JSON.stringify([{ name: 'Night Drive', code: 's("bd")' }])
    )
    const wrapper = await mountEditorView()
    await router.replace('/?tab=import')
    await vi.waitFor(() => {
      expect(wrapper.findComponent(PatternLibrary).exists()).toBe(true)
    })

    // Act
    wrapper.findComponent(PatternLibrary).vm.$emit('delete', 'saved-night-drive')

    // Assert
    expect(wrapper.emitted('saved')?.[0]).toEqual([[]])
  })

  it('queues a song on shift+click and leaves the code on screen alone', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await router.replace('/?tab=import')
    await vi.waitFor(() => {
      expect(wrapper.findComponent(PatternLibrary).exists()).toBe(true)
    })
    const codeBefore = readEditorCode(wrapper)
    const songLink = wrapper
      .findAll('.strudel-patterns__link')
      .find((link) => link.text() === ELECTRO_TUNES[0].label)

    // Act
    await songLink?.trigger('click', { button: 0, shiftKey: true })

    // Assert
    const queue = wrapper.find('[aria-label="Queue"]')
    expect(queue.text()).toContain(ELECTRO_TUNES[0].label)
    expect(readEditorCode(wrapper)).toBe(codeBefore)
    await queue.find('button[aria-label^="Remove"]').trigger('click')
    expect(wrapper.find('[aria-label="Queue"]').exists()).toBe(false)
  })

  it('queues a song from its queue button, for screens without a Shift key', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await router.replace('/?tab=import')
    await vi.waitFor(() => {
      expect(wrapper.findComponent(PatternLibrary).exists()).toBe(true)
    })

    // Act
    await wrapper.find(`[aria-label="Queue ${ELECTRO_TUNES[0].label}"]`).trigger('click')

    // Assert
    expect(wrapper.find('[aria-label="Queue"]').text()).toContain(ELECTRO_TUNES[0].label)
  })

  it('plays a queued song when its entry is clicked', async () => {
    // Arrange
    const wrapper = await mountEditorView()
    await router.replace('/?tab=import')
    await vi.waitFor(() => {
      expect(wrapper.findComponent(PatternLibrary).exists()).toBe(true)
    })
    await wrapper.find(`[aria-label="Queue ${ELECTRO_TUNES[0].label}"]`).trigger('click')

    // Act
    await wrapper.find('[aria-label="Queue"] .strudel-patterns__link').trigger('click')

    // Assert
    await vi.waitFor(() => expect(readEditorCode(wrapper)).toBe(ELECTRO_TUNES[0].code))
  })
})
