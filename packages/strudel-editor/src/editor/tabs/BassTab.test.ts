import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBassMidi, listAudioInputs } from '@webgamekit/bass-midi'
import type { BassMidiOptions } from '@webgamekit/bass-midi'
import {
  BASS_ALL_FRETS_STORAGE_KEY,
  BASS_CALIBRATION_LISTEN_MS,
  BASS_MONITOR_VOLUME_STORAGE_KEY,
  BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY,
  BASS_SHOW_LOG_STORAGE_KEY,
  BASS_SHOW_MIDI_STORAGE_KEY,
  BASS_STRING_GUESS_MS_STORAGE_KEY,
  BASS_INSTRUMENT_STORAGE_KEY,
  BASS_SYNTH_VOLUME_STORAGE_KEY,
  STRUDEL_TAB_INSTRUMENTS
} from '../config'
import { startStrudelSoundNote } from '../strudelPlayback'
import Select from '../../components/ui/select/Select.vue'
import Slider from '../../components/ui/slider/Slider.vue'
import BassTab from './BassTab.vue'

vi.mock('@webgamekit/bass-midi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@webgamekit/bass-midi')>()
  return { ...actual, createBassMidi: vi.fn(), listAudioInputs: vi.fn() }
})

const stopBassMidi = vi.fn()
const setMonitorVolume = vi.fn()

const releaseSynthNote = vi.fn()

const closeDemo = vi.fn()

vi.mock('../demoInput', () => ({
  createDemoInput: vi.fn(() => ({ stream: 'demo stream', close: closeDemo }))
}))

vi.mock('../strudelPlayback', () => ({
  prepareStrudelSoundNotes: vi.fn().mockResolvedValue(undefined),
  startStrudelSoundNote: vi.fn()
}))

const findSlider = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAllComponents(Slider).find((slider) => slider.props('label') === label)

const findSelect = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAllComponents(Select).find((select) => select.vm.$attrs['aria-label'] === label)

const findTextButton = (wrapper: ReturnType<typeof mount>, text: string) =>
  wrapper.findAll('button').find((button) => button.text() === text)

const findButton = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAll('button').find((button) => button.attributes('aria-label') === label)

describe('BassTab', () => {
  beforeEach(() => {
    localStorage.removeItem(BASS_ALL_FRETS_STORAGE_KEY)
    localStorage.removeItem(BASS_SHOW_MIDI_STORAGE_KEY)
    // Stored empty means uncalibrated; nothing stored means the default calibration.
    localStorage.setItem(STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey, '[]')
    localStorage.removeItem(BASS_STRING_GUESS_MS_STORAGE_KEY)
    localStorage.removeItem(BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY)
    localStorage.setItem(BASS_SHOW_LOG_STORAGE_KEY, 'true')
    localStorage.removeItem(BASS_MONITOR_VOLUME_STORAGE_KEY)
    localStorage.removeItem(BASS_SYNTH_VOLUME_STORAGE_KEY)
    localStorage.removeItem(STRUDEL_TAB_INSTRUMENTS.bass.synthSoundStorageKey)
    vi.mocked(startStrudelSoundNote).mockReset()
    vi.mocked(startStrudelSoundNote).mockResolvedValue({ release: releaseSynthNote })
    releaseSynthNote.mockClear()
    vi.mocked(listAudioInputs).mockResolvedValue([])
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      options.onNoteOn?.({ midi: 28, time: 1, velocity: 0.7 })
      options.onNoteOff?.({ midi: 28, time: 1, duration: 0.4, velocity: 0.7 })
      options.onNoteOn?.({ midi: 37, time: 1.5, velocity: 0.7 })
      options.onPitch?.(55)
      return {
        audioContext: {} as AudioContext,
        inputChannelCount: 2,
        setParams: vi.fn(),
        setMonitorVolume: setMonitorVolume,
        stop: stopBassMidi
      }
    })
  })

  it('starts listening on the chosen channel and logs the notes it hears', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await flushPromises()

    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(createBassMidi).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: undefined,
        inputChannel: 0,
        params: { gateDb: -45, stringGuessMs: 85 }
      })
    )
    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E9')
    expect(wrapper.findAll('.strudel-fretboard__heard')).toHaveLength(1)
    expect(wrapper.find('.strudel-bass__log').text()).toContain('E0  vel')
  })

  it('measures each note for the remembered string guess delay', async () => {
    localStorage.setItem(BASS_STRING_GUESS_MS_STORAGE_KEY, '200')
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(createBassMidi).toHaveBeenCalledWith(
      expect.objectContaining({ params: { gateDb: -45, stringGuessMs: 200 } })
    )
  })

  it.each([
    { stored: null, monitorVolume: 30 },
    { stored: '0', monitorVolume: 0 },
    { stored: '40', monitorVolume: 12 },
    { stored: '150', monitorVolume: 45 },
    { stored: '500', monitorVolume: 30 }
  ])(
    'passes the bass through at the remembered volume: $stored',
    async ({ stored, monitorVolume }) => {
      if (stored) localStorage.setItem(BASS_MONITOR_VOLUME_STORAGE_KEY, stored)
      const wrapper = mount(BassTab)
      await findButton(wrapper, 'Start listening')?.trigger('click')
      await flushPromises()

      expect(createBassMidi).toHaveBeenCalledWith(expect.objectContaining({ monitorVolume }))
    }
  )

  it('changes the monitor volume while listening, and remembers it', async () => {
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    findSlider(wrapper, 'Monitor volume in percent')?.vm.$emit('update:modelValue', [60])
    await flushPromises()

    expect(setMonitorVolume).toHaveBeenCalledWith(18)
    expect(localStorage.getItem(BASS_MONITOR_VOLUME_STORAGE_KEY)).toBe('60')
  })

  it('plays nothing on the synth while its volume is 0', async () => {
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(startStrudelSoundNote).not.toHaveBeenCalled()
  })

  it.each([
    { storedSound: null, soundName: 'gm_electric_bass_finger' },
    { storedSound: 'gm_slap_bass_1', soundName: 'gm_slap_bass_1' }
  ])(
    'plays each note heard on the remembered instrument: $soundName',
    async ({ storedSound, soundName }) => {
      localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, '50')
      if (storedSound)
        localStorage.setItem(STRUDEL_TAB_INSTRUMENTS.bass.synthSoundStorageKey, storedSound)
      const wrapper = mount(BassTab)
      await findButton(wrapper, 'Start listening')?.trigger('click')
      await flushPromises()

      expect(startStrudelSoundNote).toHaveBeenCalledWith(soundName, 28, 0.35)
      expect(startStrudelSoundNote).toHaveBeenCalledWith(soundName, 37, 0.35)
    }
  )

  it('ends each synth note with the note heard, so nothing rings on', async () => {
    localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, '50')
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(releaseSynthNote).toHaveBeenCalledTimes(1)
  })

  it('releases the sounding synth note when listening stops', async () => {
    localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, '50')
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    await findButton(wrapper, 'Stop listening')?.trigger('click')
    await flushPromises()

    expect(releaseSynthNote).toHaveBeenCalledTimes(2)
  })

  it.each([
    {
      label: 'Monitor volume in percent',
      stored: '180',
      storageKey: BASS_MONITOR_VOLUME_STORAGE_KEY
    },
    { label: 'Synth volume in percent', stored: '200', storageKey: BASS_SYNTH_VOLUME_STORAGE_KEY }
  ])('lets the $label go up to double', ({ label, stored, storageKey }) => {
    localStorage.setItem(storageKey, stored)
    const wrapper = mount(BassTab)

    expect(findSlider(wrapper, label)?.props('max')).toBe(200)
    expect(findSlider(wrapper, label)?.props('modelValue')).toEqual([Number(stored)])
  })

  it('remembers the instrument picked for the synth', async () => {
    const wrapper = mount(BassTab, {
      props: {
        voiceGroups: [
          { label: 'Bass', samples: [{ value: 'gm_fretless_bass', label: 'Fretless' }] }
        ]
      }
    })

    wrapper
      .findComponent({ name: 'StrudelFlowSamplePicker' })
      .vm.$emit('update:modelValue', 'gm_fretless_bass')
    await flushPromises()

    expect(localStorage.getItem(STRUDEL_TAB_INSTRUMENTS.bass.synthSoundStorageKey)).toBe(
      'gm_fretless_bass'
    )
  })

  it('marks every place the note can be played when asked, and remembers it', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    await wrapper.find('#strudel-bass-all-positions').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.strudel-fretboard__heard')).toHaveLength(2)
    expect(wrapper.findAll('.strudel-fretboard__heard--other')).toHaveLength(1)
    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E9, A4')
    expect(localStorage.getItem(BASS_ALL_FRETS_STORAGE_KEY)).toBe('true')
  })

  it('adds MIDI numbers when asked, and remembers it', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    await wrapper.find('#strudel-bass-show-midi').trigger('click')
    await flushPromises()

    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E9 · MIDI 37')
    expect(wrapper.find('.strudel-bass__log').text()).toContain('E0 · MIDI 28')
    expect(localStorage.getItem(BASS_SHOW_MIDI_STORAGE_KEY)).toBe('true')
  })

  it('copies the take as JSON timed from its first note', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await flushPromises()
    expect(findTextButton(wrapper, 'Copy JSON')?.attributes('disabled')).toBeDefined()

    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()
    await findTextButton(wrapper, 'Copy JSON')?.trigger('click')
    await flushPromises()

    expect(JSON.parse(writeText.mock.calls[0][0])).toEqual([
      { midi: 28, time: 0, duration: 0.4, velocity: 0.7 }
    ])
  })

  describe('string calibration', () => {
    const listeners: BassMidiOptions[] = []
    const pluck = (midi: number, inharmonicity: number) =>
      listeners[0].onNoteOff?.({ midi, time: 1, duration: 1, velocity: 0.7, inharmonicity })
    const storedCalibration = () =>
      JSON.parse(localStorage.getItem(STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey) ?? '[]')
    const mountCalibrating = async () => {
      listeners.length = 0
      vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
        listeners.push(options)
        return {
          audioContext: {} as AudioContext,
          inputChannelCount: 2,
          setParams: vi.fn(),
          setMonitorVolume: setMonitorVolume,
          stop: stopBassMidi
        }
      })
      return mount(BassTab, { props: { advanced: true } })
    }

    afterEach(() => {
      vi.useRealTimers()
    })

    // jsdom's Blob has no text(), which every browser's has.
    const readBlob = (blob: Blob) =>
      new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.addEventListener('load', () => resolve(String(reader.result)))
        reader.readAsText(blob)
      })
    const textFile = (content: string) =>
      Object.assign(new File([content], 'bass-calibration.json'), { text: async () => content })

    it('records only the note that was chosen, and remembers it', async () => {
      const wrapper = await mountCalibrating()
      await findTextButton(wrapper, 'A12')?.trigger('click')
      await flushPromises()
      expect(wrapper.find('.strudel-bass__calibration').text()).toContain('Pluck A12')

      pluck(28, 2.5e-4)
      pluck(45, 4e-4)
      await flushPromises()

      expect(storedCalibration()).toEqual([{ stringIndex: 1, fret: 12, inharmonicity: 4e-4 }])
      expect(wrapper.find('.strudel-bass__calibration').text()).not.toContain('Pluck')
    })

    it('recalibrates one note without touching the others', async () => {
      localStorage.setItem(
        STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey,
        JSON.stringify([
          { stringIndex: 0, fret: 0, inharmonicity: 2.5e-4 },
          { stringIndex: 1, fret: 0, inharmonicity: 1e-4 }
        ])
      )
      const wrapper = await mountCalibrating()
      await findTextButton(wrapper, 'E0 2.5e-4')?.trigger('click')
      await flushPromises()
      pluck(28, 3e-4)
      await flushPromises()

      expect(storedCalibration()).toEqual([
        { stringIndex: 1, fret: 0, inharmonicity: 1e-4 },
        { stringIndex: 0, fret: 0, inharmonicity: 3e-4 }
      ])
    })

    it('stops when the chosen note is clicked again', async () => {
      const wrapper = await mountCalibrating()
      await findTextButton(wrapper, 'D0')?.trigger('click')
      await flushPromises()
      await findTextButton(wrapper, 'D0')?.trigger('click')
      pluck(38, 4e-5)
      await flushPromises()

      expect(wrapper.find('.strudel-bass__calibration').text()).not.toContain('Pluck')
      expect(storedCalibration()).toEqual([])
    })

    it('exports the calibration with its delay as a JSON file', async () => {
      const calibration = [{ stringIndex: 0, fret: 0, inharmonicity: 2.5e-4 }]
      localStorage.setItem(
        STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey,
        JSON.stringify(calibration)
      )
      localStorage.setItem(BASS_STRING_GUESS_MS_STORAGE_KEY, '120')
      const createObjectURL = vi.fn((_blob: Blob) => 'blob:calibration')
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      const wrapper = await mountCalibrating()

      await findTextButton(wrapper, 'Export')?.trigger('click')

      const exported = JSON.parse(await readBlob(createObjectURL.mock.calls[0][0]))
      expect(exported).toEqual({
        instrument: 'bass',
        stringGuessMs: 120,
        measurements: calibration
      })
      expect(click).toHaveBeenCalled()
      click.mockRestore()
    })

    it('imports a calibration file and its delay', async () => {
      const wrapper = await mountCalibrating()
      const measurements = [0, 1, 2, 3].map((stringIndex) => ({
        stringIndex,
        fret: 0,
        inharmonicity: 1e-4
      }))
      const file = textFile(
        JSON.stringify({ stringGuessMs: 150, measurements: [...measurements, { fret: 'x' }] })
      )
      const fileInput = wrapper.find<HTMLInputElement>(
        '.strudel-bass__calibration input[type="file"]'
      )
      Object.defineProperty(fileInput.element, 'files', { value: [file] })
      await fileInput.trigger('change')
      await vi.waitFor(() => expect(storedCalibration()).toEqual(measurements))

      expect(localStorage.getItem(BASS_STRING_GUESS_MS_STORAGE_KEY)).toBe('150')
      expect(wrapper.find('.strudel-bass__calibration').text()).toContain('Calibration imported')
    })

    it('refuses a file with no calibration in it', async () => {
      const wrapper = await mountCalibrating()
      const fileInput = wrapper.find<HTMLInputElement>(
        '.strudel-bass__calibration input[type="file"]'
      )
      Object.defineProperty(fileInput.element, 'files', {
        value: [textFile('not json')]
      })
      await fileInput.trigger('change')

      await vi.waitFor(() =>
        expect(wrapper.find('.strudel-bass__calibration').text()).toContain('No calibration')
      )
      expect(storedCalibration()).toEqual([])
    })

    it('stops listening for the note after 3 seconds', async () => {
      vi.useFakeTimers()
      const wrapper = await mountCalibrating()
      await findTextButton(wrapper, 'G0')?.trigger('click')
      await flushPromises()
      vi.advanceTimersByTime(BASS_CALIBRATION_LISTEN_MS)
      await flushPromises()
      pluck(43, 1.6e-5)
      await flushPromises()

      expect(BASS_CALIBRATION_LISTEN_MS).toBe(3000)
      expect(wrapper.find('.strudel-bass__calibration').text()).toContain('No G0 heard')
      expect(storedCalibration()).toEqual([])
    })

    it('keeps export and import in a row of their own', async () => {
      const wrapper = await mountCalibrating()

      const row = wrapper.find('.strudel-bass__calibration-files')

      expect(row.findAll('button').map((button) => button.text())).toEqual(['Export', 'Import'])
    })

    it('collapses the calibration, and remembers it', async () => {
      const wrapper = await mountCalibrating()
      expect(findTextButton(wrapper, 'E0')).toBeDefined()

      await findTextButton(wrapper, 'Calibration')?.trigger('click')
      await flushPromises()

      expect(findTextButton(wrapper, 'E0')).toBeUndefined()
      expect(findTextButton(wrapper, 'Export')).toBeUndefined()
      expect(localStorage.getItem(BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY)).toBe('false')
      const remounted = mount(BassTab, { props: { advanced: true } })
      await flushPromises()
      expect(findTextButton(remounted, 'E0')).toBeUndefined()
    })
  })

  it.each([
    { stored: null, openAtStart: false, storedAfterClick: 'true' },
    { stored: 'false', openAtStart: false, storedAfterClick: 'true' },
    { stored: 'true', openAtStart: true, storedAfterClick: 'false' }
  ])(
    'opens the note log only if it was left open ($stored), and remembers a click',
    async ({ stored, openAtStart, storedAfterClick }) => {
      if (stored === null) localStorage.removeItem(BASS_SHOW_LOG_STORAGE_KEY)
      else localStorage.setItem(BASS_SHOW_LOG_STORAGE_KEY, stored)
      const wrapper = mount(BassTab, { props: { advanced: true } })
      await flushPromises()
      expect(findTextButton(wrapper, 'Download MIDI') !== undefined).toBe(openAtStart)

      await findTextButton(wrapper, 'Note log')?.trigger('click')
      await flushPromises()

      expect(findTextButton(wrapper, 'Download MIDI') !== undefined).toBe(!openAtStart)
      expect(localStorage.getItem(BASS_SHOW_LOG_STORAGE_KEY)).toBe(storedAfterClick)
    }
  )

  it('shows only the notes, the fretboard and an input dropdown when compact', async () => {
    localStorage.setItem(BASS_SHOW_CALIBRATION_NOTES_STORAGE_KEY, 'false')
    localStorage.setItem(BASS_SHOW_LOG_STORAGE_KEY, 'true')
    const wrapper = mount(BassTab)
    await flushPromises()

    expect(findTextButton(wrapper, 'E0')).toBeDefined()
    expect(findTextButton(wrapper, 'Calibration')).toBeUndefined()
    expect(findTextButton(wrapper, 'Export')).toBeUndefined()
    expect(findTextButton(wrapper, 'Import')).toBeUndefined()
    expect(findTextButton(wrapper, 'Input')).toBeUndefined()
    expect(findTextButton(wrapper, 'Note log')).toBeUndefined()
    expect(wrapper.find('.strudel-bass__calibration-status').exists()).toBe(false)
    expect(wrapper.find('.strudel-bass__option').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Audio input device"]').exists()).toBe(true)
    expect(wrapper.find('.strudel-fretboard').exists()).toBe(true)
  })

  describe('on a guitar', () => {
    beforeEach(() => {
      localStorage.removeItem(BASS_INSTRUMENT_STORAGE_KEY)
      // Stored empty means uncalibrated, as for the bass.
      localStorage.setItem(STRUDEL_TAB_INSTRUMENTS.guitar.calibrationStorageKey, '[]')
      localStorage.removeItem(STRUDEL_TAB_INSTRUMENTS.guitar.synthSoundStorageKey)
      vi.mocked(createBassMidi).mockClear()
    })

    it('listens, calibrates and plays for the instrument a host names', async () => {
      localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, '50')
      const wrapper = mount(BassTab, { props: { instrument: 'guitar' } })
      await findButton(wrapper, 'Start listening')?.trigger('click')
      await flushPromises()

      expect(createBassMidi).toHaveBeenCalledWith(expect.objectContaining({ instrument: 'guitar' }))
      expect(findTextButton(wrapper, 'e0')).toBeDefined()
      expect(startStrudelSoundNote).toHaveBeenCalledWith(
        STRUDEL_TAB_INSTRUMENTS.guitar.defaultSynthSound,
        28,
        0.35
      )
    })

    it('switches from the dropdown while listening, and remembers it', async () => {
      const wrapper = mount(BassTab)
      await findButton(wrapper, 'Start listening')?.trigger('click')
      await flushPromises()

      findSelect(wrapper, 'Instrument')?.vm.$emit('update:modelValue', 'guitar')
      await flushPromises()

      expect(stopBassMidi).toHaveBeenCalled()
      expect(createBassMidi).toHaveBeenLastCalledWith(
        expect.objectContaining({ instrument: 'guitar' })
      )
      expect(localStorage.getItem(BASS_INSTRUMENT_STORAGE_KEY)).toBe('guitar')
      expect(wrapper.emitted('update:instrument')).toEqual([['guitar']])
    })

    it('follows the instrument when the host changes it', async () => {
      const wrapper = mount(BassTab, { props: { instrument: 'bass' } })
      await wrapper.setProps({ instrument: 'guitar' })

      expect(findTextButton(wrapper, 'e0')).toBeDefined()
    })

    it('listens to the demo input unboosted, on the default calibration', async () => {
      const wrapper = mount(BassTab, { props: { instrument: 'guitar', demo: true } })
      await findButton(wrapper, 'Start listening')?.trigger('click')
      await flushPromises()

      expect(createBassMidi).toHaveBeenCalledWith(
        expect.objectContaining({ stream: 'demo stream', monitorVolume: 1 })
      )
      expect(wrapper.text()).toContain('Demo')
      expect(wrapper.text()).not.toContain('Calibrate before the first use')

      await findButton(wrapper, 'Stop listening')?.trigger('click')
      await flushPromises()
      expect(closeDemo).toHaveBeenCalled()
    })

    it('hides the dropdown when the host turns it off', () => {
      const wrapper = mount(BassTab, { props: { instrumentPicker: false } })

      expect(findSelect(wrapper, 'Instrument')).toBeUndefined()
    })

    it('refuses a calibration file of the other instrument', async () => {
      const wrapper = mount(BassTab, { props: { advanced: true, instrument: 'guitar' } })
      await flushPromises()
      const input = wrapper.find('input[type="file"]')
      const content = JSON.stringify({
        measurements: [{ stringIndex: 0, fret: 0, inharmonicity: 0.0001 }]
      })
      Object.defineProperty(input.element, 'files', {
        value: [Object.assign(new File([content], 'c.json'), { text: async () => content })]
      })
      await input.trigger('change')
      await flushPromises()

      expect(wrapper.text()).toContain('That file calibrates a bass')
      expect(localStorage.getItem(STRUDEL_TAB_INSTRUMENTS.guitar.calibrationStorageKey)).toBe('[]')
    })
  })

  it('draws the controls with the components a host gives it', async () => {
    const HostButton = defineComponent({
      inheritAttrs: false,
      setup:
        (_props, { slots, attrs }) =>
        () =>
          h('button', { ...attrs, class: 'host-button' }, slots.default?.())
    })
    const HostSelect = defineComponent({
      inheritAttrs: false,
      setup:
        (_props, { attrs }) =>
        () =>
          h('select', { ...attrs, class: 'host-select' })
    })
    const wrapper = mount(BassTab, { props: { ui: { Button: HostButton, Select: HostSelect } } })
    await flushPromises()

    expect(wrapper.findAll('.host-button')).toHaveLength(8)
    expect(wrapper.findAll('.host-select')).toHaveLength(2)
    expect(findTextButton(wrapper, 'E0')?.classes()).toContain('host-button')
  })

  it('draws the synth instrument picker with the one a host gives it', async () => {
    const HostSoundPicker = defineComponent({
      props: { label: String, modelValue: String, groups: Array },
      setup: (props) => () =>
        h(
          'div',
          { class: 'host-sound-picker', 'data-groups': String(props.groups?.length) },
          props.modelValue
        )
    })
    const voiceGroups = [
      { label: 'Bass', samples: [{ value: 'gm_fretless_bass', label: 'Fretless' }] }
    ]
    const wrapper = mount(BassTab, { props: { voiceGroups, ui: { SoundPicker: HostSoundPicker } } })
    await flushPromises()

    const picker = wrapper.find('.host-sound-picker')
    expect(picker.text()).toBe('gm_electric_bass_finger')
    expect(picker.attributes('data-groups')).toBe('1')
    expect(wrapper.findComponent({ name: 'StrudelFlowSamplePicker' }).exists()).toBe(false)
  })

  it('leaves the monitor out when the host turns it off', async () => {
    const wrapper = mount(BassTab, { props: { monitor: false } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(findSlider(wrapper, 'Monitor volume in percent')).toBeUndefined()
    expect(createBassMidi).toHaveBeenCalledWith(expect.objectContaining({ monitorVolume: 0 }))
  })

  it('leaves the synth out when the host turns it off', async () => {
    localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, '50')
    const wrapper = mount(BassTab, { props: { synth: false } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(findSlider(wrapper, 'Synth volume in percent')).toBeUndefined()
    expect(wrapper.findComponent({ name: 'StrudelFlowSamplePicker' }).exists()).toBe(false)
    expect(startStrudelSoundNote).not.toHaveBeenCalled()
  })

  it('plays the sound the host sets, with the picker hidden', async () => {
    localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, '50')
    localStorage.setItem(STRUDEL_TAB_INSTRUMENTS.bass.synthSoundStorageKey, 'gm_slap_bass_1')
    const wrapper = mount(BassTab, { props: { soundPicker: false, synthSound: 'gm_piano' } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(findSlider(wrapper, 'Synth volume in percent')).toBeDefined()
    expect(wrapper.findComponent({ name: 'StrudelFlowSamplePicker' }).exists()).toBe(false)
    expect(startStrudelSoundNote).toHaveBeenCalledWith('gm_piano', 28, 0.35)
  })

  it.each([
    { stored: null, monitorVolume: 0, synthLevel: 0.7 },
    { stored: ['40', '20'], monitorVolume: 12, synthLevel: 0.14 }
  ])(
    'starts at the volumes the host sets until the player changes them: $stored',
    async ({ stored, monitorVolume, synthLevel }) => {
      if (stored) {
        localStorage.setItem(BASS_MONITOR_VOLUME_STORAGE_KEY, stored[0])
        localStorage.setItem(BASS_SYNTH_VOLUME_STORAGE_KEY, stored[1])
      }
      const wrapper = mount(BassTab, {
        props: { defaultMonitorPercent: 0, defaultSynthPercent: 100 }
      })
      await findButton(wrapper, 'Start listening')?.trigger('click')
      await flushPromises()

      expect(createBassMidi).toHaveBeenCalledWith(expect.objectContaining({ monitorVolume }))
      expect(vi.mocked(startStrudelSoundNote).mock.calls[0][2]).toBeCloseTo(synthLevel)
    }
  )

  it('starts listening by itself when asked', async () => {
    vi.mocked(createBassMidi).mockClear()
    mount(BassTab, { props: { autoStart: true } })
    await flushPromises()

    expect(createBassMidi).toHaveBeenCalledTimes(1)
  })

  it('keeps start, tune and the input together when compact', async () => {
    const wrapper = mount(BassTab)
    await flushPromises()

    const listenRow = wrapper.find('.strudel-bass__listen')
    expect(listenRow.find('[aria-label="Start listening"]').exists()).toBe(true)
    expect(listenRow.find('[aria-label="Tune the bass"]').exists()).toBe(true)
    expect(listenRow.find('[aria-label="Audio input device"]').exists()).toBe(true)
  })

  it('draws stop as a filled square', async () => {
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(findButton(wrapper, 'Stop listening')?.find('svg').attributes('fill')).toBe(
      'currentColor'
    )
  })

  it('asks for a calibration while none is stored', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await flushPromises()

    expect(wrapper.find('.strudel-bass__calibration-hint').text()).toContain('Calibrate before')
  })

  it('starts calibrated with the default calibration until the player measures their own', async () => {
    localStorage.removeItem(STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey)

    const wrapper = mount(BassTab, { props: { advanced: true } })
    await flushPromises()

    expect(wrapper.find('.strudel-bass__calibration-status').text()).toBe('Calibrated')
    expect(wrapper.find('.strudel-bass__calibration-hint').exists()).toBe(false)
  })

  it('keeps the calibration in a collapsible of its own, with the files inside', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await flushPromises()

    expect(wrapper.find('#strudel-bass-show-calibration').exists()).toBe(false)
    expect(findTextButton(wrapper, 'Calibration')).toBeDefined()
    expect(findTextButton(wrapper, 'Export')).toBeDefined()
    expect(findTextButton(wrapper, 'Import')).toBeDefined()
  })

  it('shows the guessed string live, once the note has been measured', async () => {
    localStorage.setItem(
      STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey,
      JSON.stringify(
        [0, 1, 2, 3].map((stringIndex) => ({
          stringIndex,
          fret: 0,
          inharmonicity: 2.5e-4 * 0.4 ** stringIndex
        }))
      )
    )
    localStorage.setItem(BASS_ALL_FRETS_STORAGE_KEY, 'true')
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      options.onNoteOn?.({ midi: 45, time: 1, velocity: 0.7 })
      options.onInharmonicity?.({ midi: 45, time: 1.2, inharmonicity: 4e-4 })
      return {
        audioContext: {} as AudioContext,
        inputChannelCount: 2,
        setParams: vi.fn(),
        setMonitorVolume: setMonitorVolume,
        stop: stopBassMidi
      }
    })
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E17, A12, D7, G2')
    expect(wrapper.find('.strudel-fretboard').attributes('aria-label')).toContain('played at A12')
    expect(wrapper.findAll('.strudel-fretboard__heard--other')).toHaveLength(3)
  })

  it('shows no note from a calibrated bass until its string has been guessed', async () => {
    localStorage.setItem(
      STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey,
      JSON.stringify(
        [0, 1, 2, 3].map((stringIndex) => ({ stringIndex, fret: 0, inharmonicity: 1e-4 }))
      )
    )
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      options.onNoteOn?.({ midi: 45, time: 1, velocity: 0.7 })
      return {
        audioContext: {} as AudioContext,
        inputChannelCount: 2,
        setParams: vi.fn(),
        setMonitorVolume: setMonitorVolume,
        stop: stopBassMidi
      }
    })
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.strudel-bass__heard').text()).toBe('-')
    expect(wrapper.findAll('.strudel-fretboard__heard')).toHaveLength(0)
  })

  it('logs the string a calibrated bass guesses from the sound', async () => {
    const calibration = [28, 33, 38, 43].flatMap((_midi, stringIndex) =>
      [0, 12].map((fret) => ({
        stringIndex,
        fret,
        inharmonicity: 2.5e-4 * 0.4 ** stringIndex * 2 ** (fret / 6)
      }))
    )
    localStorage.setItem(
      STRUDEL_TAB_INSTRUMENTS.bass.calibrationStorageKey,
      JSON.stringify(calibration)
    )
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      options.onNoteOff?.({ midi: 45, time: 1, duration: 1, velocity: 0.7, inharmonicity: 4e-4 })
      return {
        audioContext: {} as AudioContext,
        inputChannelCount: 2,
        setParams: vi.fn(),
        setMonitorVolume: setMonitorVolume,
        stop: stopBassMidi
      }
    })
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.strudel-bass__log').text()).toContain('A12  vel')
  })

  it('starts listening and shows the nearest string when tuning', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Tune the bass')?.trigger('click')
    await flushPromises()

    expect(createBassMidi).toHaveBeenCalled()
    expect(wrapper.find('.strudel-bass__tuner').text()).toContain('A1 in tune')
  })

  it('stops the detector when stopped', async () => {
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    await findButton(wrapper, 'Stop listening')?.trigger('click')
    await flushPromises()

    expect(stopBassMidi).toHaveBeenCalled()
    expect(findButton(wrapper, 'Start listening')).toBeDefined()
  })

  it('shows why listening failed', async () => {
    vi.mocked(createBassMidi).mockRejectedValueOnce(new Error('Permission denied'))
    const wrapper = mount(BassTab, { props: { advanced: true } })
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('Permission denied')
  })
})
