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
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('shows an elapsed recording pill until recognition ends', () => {
    vi.useFakeTimers()
    const controller = createFakeController()
    render(<VoiceInputButton draft="" setDraft={vi.fn()} controller={controller} />)

    fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }))
    act(() => { controller.emit({ kind: 'listening' }) })
    const pill = screen.getByRole('button', { name: '停止语音输入' })
    expect(pill.getAttribute('aria-pressed')).toBe('true')
    expect(pill.textContent).toContain('正在听 00:00')

    act(() => { vi.advanceTimersByTime(4_000) })
    expect(pill.textContent).toContain('正在听 00:04')

    act(() => { controller.emit({ kind: 'idle' }) })
    expect(screen.getByRole('button', { name: '开始语音输入' }).getAttribute('aria-pressed')).toBe('false')
  })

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

    act(() => {
      controller.emit({ kind: 'listening' })
      controller.emit({ kind: 'result', text: '暂时结果', final: false })
    })

    expect(setDraft).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '停止语音输入' })).toBeTruthy()
  })

  it('keeps listening after a final result until recognition ends', () => {
    const controller = createFakeController()
    render(<VoiceInputButton draft="" setDraft={vi.fn()} controller={controller} />)

    act(() => {
      controller.emit({ kind: 'listening' })
      controller.emit({ kind: 'result', text: '最终结果', final: true })
    })

    expect(screen.getByRole('button', { name: '停止语音输入' })).toBeTruthy()
  })

  it('stops recognition when the recording pill is clicked', () => {
    const controller = createFakeController()
    render(<VoiceInputButton draft="" setDraft={vi.fn()} controller={controller} />)
    act(() => { controller.emit({ kind: 'listening' }) })

    fireEvent.click(screen.getByRole('button', { name: '停止语音输入' }))

    expect(controller.stop).toHaveBeenCalledOnce()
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
