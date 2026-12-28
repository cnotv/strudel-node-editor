import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { readStored, writeStored } from '../instruments/storage'
import { useInstruments } from '../instruments/useInstruments'
import {
  STRUDEL_AI_ERRORS,
  STRUDEL_AI_MAX_REPAIR_ATTEMPTS,
  STRUDEL_AI_STORAGE_KEY_AUTO_APPLY,
  STRUDEL_AI_STORAGE_KEY_DESIGN_INSTRUMENTS,
  STRUDEL_COMPOSER_CHECK_LABELS
} from './config'
import { ensureOpenRouterModels } from './openRouterModels'
import { askStrudelComposer } from './strudelComposer'
import { useAiSettings } from './useAiSettings'
import type {
  StrudelComposerAction,
  StrudelComposerAnswer,
  StrudelComposerEditor,
  StrudelComposerInstrumentResult
} from './types'

/**
 * The Compose tab's state. It is a store so an answer that arrives after the drawer moved to
 * another tab is still there, and still applied when Auto apply is on.
 */
export const useStrudelComposer = defineStore('strudelComposer', () => {
  const request = ref('')
  const autoApply = ref(readStored(STRUDEL_AI_STORAGE_KEY_AUTO_APPLY) === 'true')
  const busyAction = ref<StrudelComposerAction | null>(null)
  const answer = ref<StrudelComposerAnswer | null>(null)
  const answerApplied = ref(false)
  const errorMessage = ref('')

  // On unless the player turned it off, since it is what lets a piece bring its own sounds.
  const designInstruments = ref(readStored(STRUDEL_AI_STORAGE_KEY_DESIGN_INSTRUMENTS) !== 'false')

  watch(autoApply, (isOn) => writeStored(STRUDEL_AI_STORAGE_KEY_AUTO_APPLY, String(isOn)))
  watch(designInstruments, (isOn) =>
    writeStored(STRUDEL_AI_STORAGE_KEY_DESIGN_INSTRUMENTS, String(isOn))
  )

  // One result for each of the held answer's instruments, filled in while it is applied.
  const instrumentResults = ref<StrudelComposerInstrumentResult[]>([])
  const applying = ref(false)
  const checkStatus = ref('')

  const setInstrumentResult = (index: number, result: StrudelComposerInstrumentResult): void => {
    instrumentResults.value = instrumentResults.value.map((current, currentIndex) =>
      currentIndex === index ? result : current
    )
  }

  /**
   * Runs the answer's code silently and, while it fails, sends the code and the error back to
   * the model, up to the repair limit. The editor's own code is never touched here.
   * @param candidate - the answer to check
   * @param editor - runs code silently
   * @param repairsLeft - how many more times a failure may be sent back
   * @returns the last answer and what was still wrong with it, empty when it runs
   */
  const verifyAnswer = async (
    candidate: StrudelComposerAnswer,
    editor: StrudelComposerEditor,
    repairsLeft = STRUDEL_AI_MAX_REPAIR_ATTEMPTS
  ): Promise<{ answer: StrudelComposerAnswer; problem: string }> => {
    checkStatus.value = STRUDEL_COMPOSER_CHECK_LABELS.checking
    const problem = await editor.checkCode(candidate.code)
    if (problem.length === 0 || repairsLeft === 0) {
      return { answer: candidate, problem }
    }
    checkStatus.value = STRUDEL_COMPOSER_CHECK_LABELS.repairing
    const settings = useAiSettings()
    const repaired = await askStrudelComposer({
      action: 'fix',
      request: problem,
      currentCode: candidate.code,
      model: settings.composeModel,
      presetNames: useInstruments().presets.map(({ name }) => name),
      designInstruments: false,
      apiKey: settings.apiKey
    })
    // A fix designs none, and the held answer's instruments already exist by now.
    return verifyAnswer(
      { ...repaired, instruments: candidate.instruments },
      editor,
      repairsLeft - 1
    )
  }

  /**
   * Creates the instruments the answer designed, then writes its code into the editor, so the
   * code never plays a preset that does not exist yet or still has its starting knobs.
   * @param editor - writes code into the editor and runs code silently
   * @returns once the instruments are designed and the code is written, or the checks gave up
   */
  const applyAnswer = async (editor: StrudelComposerEditor): Promise<void> => {
    const heldAnswer = answer.value
    if (heldAnswer === null || heldAnswer.code.length === 0 || applying.value) {
      return
    }
    applying.value = true
    instrumentResults.value = heldAnswer.instruments.map(() => ({
      status: 'creating',
      message: ''
    }))
    try {
      const instruments = useInstruments()
      await instruments.refreshForeignSoundNames()
      await Promise.all(
        heldAnswer.instruments.map(async (instrument, index) =>
          setInstrumentResult(index, await instruments.designPreset(instrument))
        )
      )
      const verified = await verifyAnswer(heldAnswer, editor)
      answer.value = verified.answer
      if (verified.problem.length > 0) {
        errorMessage.value = `${STRUDEL_AI_ERRORS.checkFailed} ${verified.problem}`
        return
      }
      editor.applyCode(verified.answer.code)
      answerApplied.value = true
    } finally {
      applying.value = false
      checkStatus.value = ''
    }
  }

  /**
   * Sends the request and the current code to the compose model.
   * @param action - compose a new piece, revise the code, review it, or fix an error
   * @param currentCode - the code in the editor
   * @param editor - writes code into the editor, called once the code checks out when Auto apply is on
   * @param requestText - what to send as the request; a fix sends the editor's error instead of
   * what the player typed, which stays in the field
   */
  const run = async (
    action: StrudelComposerAction,
    currentCode: string,
    editor: StrudelComposerEditor,
    requestText = request.value
  ): Promise<void> => {
    const settings = useAiSettings()
    busyAction.value = action
    errorMessage.value = ''
    try {
      await ensureOpenRouterModels(settings.composeModel)
      answer.value = await askStrudelComposer({
        action,
        request: requestText.trim(),
        currentCode,
        model: settings.composeModel,
        presetNames: useInstruments().presets.map(({ name }) => name),
        designInstruments: designInstruments.value,
        apiKey: settings.apiKey
      })
      answerApplied.value = false
      instrumentResults.value = []
      if (autoApply.value) {
        await applyAnswer(editor)
      }
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : String(error)
    } finally {
      busyAction.value = null
    }
  }

  return {
    request,
    autoApply,
    designInstruments,
    busyAction,
    answer,
    answerApplied,
    instrumentResults,
    applying,
    checkStatus,
    errorMessage,
    run,
    applyAnswer
  }
})
