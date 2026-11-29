import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBassMidi, listAudioInputs } from '@webgamekit/bass-midi'
import type { BassMidiOptions } from '@webgamekit/bass-midi'
import {
  BASS_ALL_FRETS_STORAGE_KEY,
  BASS_GUESS_STRING_STORAGE_KEY,
  BASS_SHOW_MIDI_STORAGE_KEY,
  BASS_STRING_CALIBRATION_STORAGE_KEY
} from '../config'
import BassTab from './BassTab.vue'

vi.mock('@webgamekit/bass-midi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@webgamekit/bass-midi')>()
  return { ...actual, createBassMidi: vi.fn(), listAudioInputs: vi.fn() }
})

const stopBassMidi = vi.fn()

const findTextButton = (wrapper: ReturnType<typeof mount>, text: string) =>
  wrapper.findAll('button').find((button) => button.text() === text)

const findButton = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAll('button').find((button) => button.attributes('aria-label') === label)

describe('BassTab', () => {
  beforeEach(() => {
    localStorage.removeItem(BASS_ALL_FRETS_STORAGE_KEY)
    localStorage.removeItem(BASS_SHOW_MIDI_STORAGE_KEY)
    localStorage.removeItem(BASS_GUESS_STRING_STORAGE_KEY)
    localStorage.removeItem(BASS_STRING_CALIBRATION_STORAGE_KEY)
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
        stop: stopBassMidi
      }
    })
  })

  it('starts listening on the chosen channel and logs the notes it hears', async () => {
    const wrapper = mount(BassTab)
    await flushPromises()

    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(createBassMidi).toHaveBeenCalledWith(
      expect.objectContaining({ deviceId: undefined, inputChannel: 0, params: { gateDb: -45 } })
    )
    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E9')
    expect(wrapper.findAll('.strudel-fretboard__heard')).toHaveLength(1)
    expect(wrapper.find('.strudel-bass__log').text()).toContain('E0  vel')
  })

  it('marks every place the note can be played when asked, and remembers it', async () => {
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    await wrapper.find('#strudel-bass-all-positions').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.strudel-fretboard__heard')).toHaveLength(2)
    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E9, A4')
    expect(localStorage.getItem(BASS_ALL_FRETS_STORAGE_KEY)).toBe('true')
  })

  it('adds MIDI numbers when asked, and remembers it', async () => {
    const wrapper = mount(BassTab)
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
    const wrapper = mount(BassTab)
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

  it('calibrates string guessing from each open string and its 12th fret', async () => {
    const listeners: BassMidiOptions[] = []
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      listeners.push(options)
      return {
        audioContext: {} as AudioContext,
        inputChannelCount: 2,
        setParams: vi.fn(),
        stop: stopBassMidi
      }
    })
    const wrapper = mount(BassTab)
    await wrapper.find('#strudel-bass-guess-string').trigger('click')
    await findTextButton(wrapper, 'Calibrate strings')?.trigger('click')
    await flushPromises()
    expect(wrapper.find('.strudel-bass__calibration').text()).toContain('Pluck E0')

    const openStringMidi = [28, 33, 38, 43]
    openStringMidi.forEach((midi, stringIndex) =>
      [0, 12].forEach((fret) =>
        listeners[0].onNoteOff?.({
          midi: midi + fret,
          time: 1,
          duration: 1,
          velocity: 0.7,
          inharmonicity: 1e-4 * 2 ** (fret / 6 - stringIndex)
        })
      )
    )
    await flushPromises()

    expect(wrapper.find('.strudel-bass__calibration').text()).toContain('Calibrated')
    expect(
      JSON.parse(localStorage.getItem(BASS_STRING_CALIBRATION_STORAGE_KEY) ?? '[]')
    ).toHaveLength(8)
    expect(localStorage.getItem(BASS_GUESS_STRING_STORAGE_KEY)).toBe('true')
  })

  it('logs the string a calibrated bass guesses from the sound', async () => {
    const calibration = [28, 33, 38, 43].flatMap((_midi, stringIndex) =>
      [0, 12].map((fret) => ({
        stringIndex,
        fret,
        inharmonicity: 2.5e-4 * 0.4 ** stringIndex * 2 ** (fret / 6)
      }))
    )
    localStorage.setItem(BASS_STRING_CALIBRATION_STORAGE_KEY, JSON.stringify(calibration))
    localStorage.setItem(BASS_GUESS_STRING_STORAGE_KEY, 'true')
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      options.onNoteOff?.({ midi: 45, time: 1, duration: 1, velocity: 0.7, inharmonicity: 4e-4 })
      return {
        audioContext: {} as AudioContext,
        inputChannelCount: 2,
        setParams: vi.fn(),
        stop: stopBassMidi
      }
    })
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(wrapper.find('.strudel-bass__log').text()).toMatch(/A12 \(string \d+%\)/)
  })

  it('starts listening and shows the nearest string when tuning', async () => {
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Tune the bass')?.trigger('click')
    await flushPromises()

    expect(createBassMidi).toHaveBeenCalled()
    expect(wrapper.find('.strudel-bass__tuner').text()).toContain('A1 in tune')
  })

  it('stops the detector when stopped', async () => {
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    await findButton(wrapper, 'Stop listening')?.trigger('click')
    await flushPromises()

    expect(stopBassMidi).toHaveBeenCalled()
    expect(findButton(wrapper, 'Start listening')).toBeDefined()
  })

  it('shows why listening failed', async () => {
    vi.mocked(createBassMidi).mockRejectedValueOnce(new Error('Permission denied'))
    const wrapper = mount(BassTab)
    await findButton(wrapper, 'Start listening')?.trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('Permission denied')
  })
})
