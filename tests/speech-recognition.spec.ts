import { describe, expect, it } from 'vitest'
import { createSpeechRecognition, type RecognitionLike, type SpeechState } from '../src/speech-recognition.ts'

class FakeRecognition implements RecognitionLike {
  lang = ''
  continuous = false
  interimResults = false
  onresult: RecognitionLike['onresult'] = null
  onerror: ((event: { error: string }) => void) | null = null
  onend: (() => void) | null = null
  started = false
  stopped = false

  start(): void { this.started = true }
  stop(): void { this.stopped = true; this.onend?.() }
  emitResult(transcript: string, isFinal: boolean): void {
    this.onresult?.({ resultIndex: 0, results: [{ isFinal, 0: { transcript }, length: 1 }] } as never)
  }
  emitError(error: string): void { this.onerror?.({ error }) }
}

describe('createSpeechRecognition', () => {
  it('publishes a final transcript after recognition starts', () => {
    const recognition = new FakeRecognition()
    const adapter = createSpeechRecognition({ create: () => recognition })
    const states: SpeechState[] = []
    adapter.subscribe(state => states.push(state))

    adapter.start({ lang: 'zh-CN', continuous: false, interimResults: true })
    recognition.emitResult('你好', true)

    expect(recognition).toMatchObject({ lang: 'zh-CN', continuous: false, interimResults: true, started: true })
    expect(states).toEqual([
      { kind: 'idle' },
      { kind: 'listening' },
      { kind: 'result', text: '你好', final: true },
    ])
  })

  it.each([
    ['not-allowed', 'permission-denied'],
    ['service-not-allowed', 'permission-denied'],
    ['no-speech', 'no-input'],
    ['network', 'failed'],
  ] as const)('maps %s to %s', (browserError, reason) => {
    const recognition = new FakeRecognition()
    const adapter = createSpeechRecognition({ create: () => recognition })
    const states: SpeechState[] = []
    adapter.subscribe(state => states.push(state))
    adapter.start({ lang: 'zh-CN', continuous: false, interimResults: true })
    recognition.emitError(browserError)

    expect(states.at(-1)).toEqual({ kind: 'error', reason })
  })

  it('publishes unsupported when the browser exposes no recognition constructor', () => {
    const adapter = createSpeechRecognition({ create: () => undefined })
    const states: SpeechState[] = []
    adapter.subscribe(state => states.push(state))

    adapter.start({ lang: 'zh-CN', continuous: false, interimResults: true })

    expect(states.at(-1)).toEqual({ kind: 'unsupported' })
  })

  it('stops the active recognition instance and returns to idle', () => {
    const recognition = new FakeRecognition()
    const adapter = createSpeechRecognition({ create: () => recognition })
    const states: SpeechState[] = []
    adapter.subscribe(state => states.push(state))
    adapter.start({ lang: 'zh-CN', continuous: false, interimResults: true })

    adapter.stop()

    expect(recognition.stopped).toBe(true)
    expect(states.at(-1)).toEqual({ kind: 'idle' })
  })
})
