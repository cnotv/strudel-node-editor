import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Select } from '../../components/ui/select'
import {
  STRUDEL_AI_DEFAULT_COMPOSE_MODEL,
  STRUDEL_AI_DEFAULT_SOUND_MODEL,
  STRUDEL_AI_STORAGE_KEY_COMPOSE_MODEL
} from '../ai/config'
import { loadOpenRouterModels } from '../ai/openRouterModels'
import { useAiSettings } from '../ai/useAiSettings'
import { useRemoteDatabase } from '../useRemoteDatabase'
import SettingsTab from './SettingsTab.vue'
import type { OpenRouterModelOption } from '../ai/types'

vi.mock('../ai/openRouterModels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../ai/openRouterModels')>()
  return { ...actual, loadOpenRouterModels: vi.fn() }
})

const MODEL_OPTIONS: OpenRouterModelOption[] = [
  { value: STRUDEL_AI_DEFAULT_COMPOSE_MODEL, label: 'Claude Sonnet 5.5' },
  { value: STRUDEL_AI_DEFAULT_SOUND_MODEL, label: 'Claude Haiku 5.5' },
  { value: 'vendor/alpha', label: 'Alpha Model' },
  { value: 'vendor/beta', label: 'Beta Model' }
]

const mountSettings = (
  props: Partial<InstanceType<typeof SettingsTab>['$props']> = {}
): ReturnType<typeof mount> =>
  mount(SettingsTab, {
    props: {
      codeFontOffset: 0,
      isCodeWrapping: true,
      isHighlightingSteps: true,
      isReviewingEdits: true,
      ...props
    }
  })

const readSelectValues = (wrapper: ReturnType<typeof mountSettings>): string[] => {
  const options = wrapper.findAllComponents(Select)[0]?.props('options') ?? []
  return options.map((option: OpenRouterModelOption) => option.value)
}

describe('SettingsTab models', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.mocked(loadOpenRouterModels).mockResolvedValue(MODEL_OPTIONS)
  })

  it('offers every loaded model and filters them by name', async () => {
    // Arrange
    const wrapper = mountSettings()

    // Act
    await flushPromises()
    await wrapper.find('input[aria-label="Filter models"]').setValue('beta')
    await nextTick()

    // Assert
    expect(wrapper.text()).toContain('4 models available.')
    expect(readSelectValues(wrapper)).toContain('vendor/beta')
    expect(readSelectValues(wrapper)).not.toContain('vendor/alpha')
    wrapper.unmount()
  })

  it('replaces a stored model the loaded list no longer offers', async () => {
    // Arrange
    localStorage.setItem(STRUDEL_AI_STORAGE_KEY_COMPOSE_MODEL, 'vendor/removed')
    const wrapper = mountSettings()

    // Act
    await flushPromises()

    // Assert
    expect(useAiSettings().composeModel).toBe(STRUDEL_AI_DEFAULT_COMPOSE_MODEL)
    wrapper.unmount()
  })
})

describe('SettingsTab database', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.mocked(loadOpenRouterModels).mockResolvedValue(MODEL_OPTIONS)
  })

  const findButton = (wrapper: ReturnType<typeof mountSettings>, label: string) =>
    wrapper.findAll('button').find((button) => button.text() === label)

  it('lets IndexedDB connect without an address and hides the network fields', async () => {
    const wrapper = mountSettings()
    await flushPromises()

    expect(findButton(wrapper, 'Connect')?.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[aria-label="Database URL"]').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Database access token"]').exists()).toBe(false)
  })

  it('asks for an address before a network provider can connect', async () => {
    const wrapper = mountSettings()
    await flushPromises()

    const database = useRemoteDatabase()
    database.config = { provider: 'supabase', url: '', authToken: '', namespace: 'n' }
    await nextTick()

    expect(findButton(wrapper, 'Connect')?.attributes('disabled')).toBeDefined()
    expect(findButton(wrapper, 'Copy local to database')?.attributes('disabled')).toBeDefined()
    expect(wrapper.find('[aria-label="Database URL"]').exists()).toBe(true)
  })
})

describe('SettingsTab search and theme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    setActivePinia(createPinia())
    vi.mocked(loadOpenRouterModels).mockResolvedValue(MODEL_OPTIONS)
  })

  const visibleSectionNames = (wrapper: ReturnType<typeof mountSettings>): string[] =>
    wrapper
      .findAll('section.strudel-settings__field')
      .filter((section) => !(section.attributes('style') ?? '').includes('display: none'))
      .map((section) => section.attributes('aria-label') ?? '')

  it('shows every section until something is typed', async () => {
    // Act
    const wrapper = mountSettings()

    // Assert
    expect(visibleSectionNames(wrapper)).toEqual([
      'AI',
      'Database',
      'Appearance',
      'Editor',
      'Audio'
    ])
  })

  it('narrows to the sections that match, and says when none does', async () => {
    // Arrange
    const wrapper = mountSettings()
    const search = wrapper.get('input[aria-label="Search settings"]')

    // Act
    await search.setValue('wrap')
    const whileWrap = visibleSectionNames(wrapper)
    await search.setValue('zebra')

    // Assert
    expect(whileWrap).toEqual(['Editor'])
    expect(visibleSectionNames(wrapper)).toEqual([])
    expect(wrapper.text()).toContain('No setting matches "zebra".')
  })

  it('keeps what was typed into a section while it is filtered out', async () => {
    // Arrange
    const wrapper = mountSettings()
    const keyField = wrapper.get('input[aria-label="OpenRouter key"]')
    await keyField.setValue('secret')

    // Act
    await wrapper.get('input[aria-label="Search settings"]').setValue('theme')
    await wrapper.get('input[aria-label="Search settings"]').setValue('')

    // Assert
    expect(
      (wrapper.get('input[aria-label="OpenRouter key"]').element as HTMLInputElement).value
    ).toBe('secret')
  })

  it('applies and remembers the theme that is picked, and clears it for System', async () => {
    // Arrange
    const wrapper = mountSettings()
    const pickTheme = async (label: string): Promise<void> => {
      await wrapper
        .findAll('.strudel-settings__option')
        .find((option) => option.text() === label)
        ?.trigger('click')
    }

    // Act
    await pickTheme('Dark')
    const whileDark = document.documentElement.dataset.theme
    const storedWhileDark = localStorage.getItem('strudel-editor-theme')
    await pickTheme('System')

    // Assert
    expect(whileDark).toBe('dark')
    expect(storedWhileDark).toBe('dark')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('starts on the stored theme', () => {
    // Arrange
    localStorage.setItem('strudel-editor-theme', 'light')

    // Act
    const wrapper = mountSettings()

    // Assert
    const pressed = wrapper
      .findAll('.strudel-settings__option')
      .filter((option) => option.attributes('aria-pressed') === 'true')
      .map((option) => option.text())
    expect(pressed).toEqual(['Light'])
  })

  it('hands the editor text size and wrap choices to the editor', async () => {
    // Arrange
    const wrapper = mountSettings({ codeFontOffset: 2 })

    // Act
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Larger text')
      ?.trigger('click')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Reset')
      ?.trigger('click')
    await wrapper.get('input[type="checkbox"]').trigger('change')

    // Assert
    expect(wrapper.text()).toContain('+2 px')
    expect(wrapper.emitted('changeFont')).toEqual([['larger'], ['reset']])
    expect(wrapper.emitted('toggleWrap')).toHaveLength(1)
  })

  it('flips the playing-step boxes from the Editor section', async () => {
    // Arrange
    const wrapper = mountSettings({ isHighlightingSteps: false })

    // Act
    const checkbox = wrapper.findAll('input[type="checkbox"]')[1]
    await checkbox.trigger('change')

    // Assert
    expect((checkbox.element as HTMLInputElement).checked).toBe(false)
    expect(wrapper.emitted('toggleStepHighlight')).toHaveLength(1)
  })

  it('finds the playing-step setting by searching for highlight', async () => {
    // Arrange
    const wrapper = mountSettings()

    // Act
    await wrapper.get('input[aria-label="Search settings"]').setValue('highlight')

    // Assert
    expect(wrapper.get('section[aria-label="Editor"]').attributes('style') ?? '').not.toContain(
      'display: none'
    )
    expect(wrapper.get('section[aria-label="Audio"]').attributes('style')).toContain(
      'display: none'
    )
  })

  it('flips the review of edits from the Editor section', async () => {
    // Arrange
    const wrapper = mountSettings({ isReviewingEdits: false })

    // Act
    const checkbox = wrapper.findAll('input[type="checkbox"]')[2]
    await checkbox.trigger('change')

    // Assert
    expect((checkbox.element as HTMLInputElement).checked).toBe(false)
    expect(wrapper.emitted('toggleReviewEdits')).toHaveLength(1)
  })
})
