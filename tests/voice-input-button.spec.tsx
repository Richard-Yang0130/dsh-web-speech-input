// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VoiceInputButton } from '../src/VoiceInputButton.tsx'
import type { SpeechOptions, SpeechRecognitionController, SpeechState } from '../src/speech-recognition.ts'

function createFakeController(): SpeechRecognitionController & { emit(state: SpeechState): void } {
  let listener: (state: SpeechState) => void = () => {}
  return {
    subscribe(next) {
      listener = next
      next({ kind: 'idle' })
      return () => { listener = () => {} }
    },
    start: vi.fn((_options: SpeechOptions) => {}),
    stop: vi.fn(),
    dispose: vi.fn(),
    emit(state) { listener(state) },
  }
}

describe('VoiceInputButton', () => {
  afterEach(cleanup)

  it('appends final transcription to the editable draft without submitting', () => {
    const setDraft = vi.fn()
    const controller = createFakeController()
    render(<VoiceInputButton draft="请" setDraft={setDraft} controller={controller} />)

    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }))
    act(() => { controller.emit({ kind: 'result', text: '帮我写测试', final: true }) })

    expect(controller.start).toHaveBeenCalledWith({ lang: 'zh-CN', continuous: false, interimResults: true })
    expect(setDraft).toHaveBeenCalledWith('请帮我写测试')
  })

  it('does not write interim recognition text to the draft', () => {
    const setDraft = vi.fn()
    const controller = createFakeController()
    render(<VoiceInputButton draft="" setDraft={setDraft} controller={controller} />)

    act(() => { controller.emit({ kind: 'result', text: '暂时结果', final: false }) })

    expect(setDraft).not.toHaveBeenCalled()
  })

  it('renders a permission error and preserves the control', () => {
    const controller = createFakeController()
    render(<VoiceInputButton draft="" setDraft={vi.fn()} controller={controller} />)

    act(() => { controller.emit({ kind: 'error', reason: 'permission-denied' }) })

    expect(screen.getByText('麦克风权限被拒绝')).toBeTruthy()
    expect(screen.getByRole('button', { name: '开始语音输入' }).hasAttribute('disabled')).toBe(false)
  })

  it('disables the microphone control when text input is locked', () => {
    render(<VoiceInputButton draft="" setDraft={vi.fn()} controller={createFakeController()} disabled />)

    expect(screen.getByRole('button', { name: '开始语音输入' }).hasAttribute('disabled')).toBe(true)
  })
})
