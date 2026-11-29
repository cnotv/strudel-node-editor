import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBassMidi, listAudioInputs } from '@webgamekit/bass-midi'
import type { BassMidiOptions } from '@webgamekit/bass-midi'
import BassTab from './BassTab.vue'

vi.mock('@webgamekit/bass-midi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@webgamekit/bass-midi')>()
  return { ...actual, createBassMidi: vi.fn(), listAudioInputs: vi.fn() }
})

const stopBassMidi = vi.fn()

const findButton = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAll('button').find((button) => button.attributes('aria-label') === label)

describe('BassTab', () => {
  beforeEach(() => {
    vi.mocked(listAudioInputs).mockResolvedValue([])
    vi.mocked(createBassMidi).mockImplementation(async (options: BassMidiOptions = {}) => {
      options.onNoteOn?.({ midi: 28, time: 1, velocity: 0.7 })
      options.onLog?.('1.000s  E1 (28)  vel 0.70  dur 0.400s')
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
    expect(wrapper.find('.strudel-bass__heard').text()).toBe('E1')
    expect(wrapper.findAll('.strudel-fretboard__heard')).toHaveLength(1)
    expect(wrapper.find('.strudel-bass__log').text()).toContain('E1 (28)')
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
