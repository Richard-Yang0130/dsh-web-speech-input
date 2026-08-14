/** Browser speech-recognition state surfaced to the composer control. */
export type SpeechState =
  | { kind: 'idle' }
  | { kind: 'listening' }
  | { kind: 'result'; text: string; final: boolean }
  | { kind: 'error'; reason: 'permission-denied' | 'no-input' | 'failed' }
  | { kind: 'unsupported' }

/** Recognition options forwarded to the browser API. */
export interface SpeechOptions {
  lang: string
  continuous: boolean
  interimResults: boolean
}

/** Minimal structural browser API used by the adapter. */
export interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

/** Result event data needed from the browser API. */
export interface RecognitionResultEvent {
  resultIndex: number
  results: readonly {
    readonly isFinal: boolean
    readonly [index: number]: { readonly transcript: string }
  }[]
}

/** Error event data needed from the browser API. */
export interface RecognitionErrorEvent {
  error: string
}

/** Creates one browser-recognition object when the browser supports it. */
export interface RecognitionFactory {
  create(): RecognitionLike | undefined
}

/** Disposable controller for one browser-recognition lifecycle at a time. */
export interface SpeechRecognitionController {
  subscribe(listener: (state: SpeechState) => void): () => void
  start(options: SpeechOptions): void
  stop(): void
  dispose(): void
}

/** Create recognition through the browser's standard or Chromium-prefixed constructor. */
export function createBrowserSpeechRecognition(): SpeechRecognitionController {
  const browser = globalThis as typeof globalThis & {
    SpeechRecognition?: new () => RecognitionLike
    webkitSpeechRecognition?: new () => RecognitionLike
  }
  const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  return createSpeechRecognition({ create: () => Constructor === undefined ? undefined : new Constructor() })
}

/** Wrap the browser Web Speech API behind deterministic state callbacks. */
export function createSpeechRecognition(factory: RecognitionFactory): SpeechRecognitionController {
  let recognition: RecognitionLike | undefined
  let listener: (state: SpeechState) => void = () => {}

  const clear = (): void => {
    if (recognition === undefined) return
    recognition.onresult = null
    recognition.onerror = null
    recognition.onend = null
    recognition = undefined
  }

  return {
    subscribe(next) {
      listener = next
      listener({ kind: 'idle' })
      return () => { listener = () => {} }
    },
    start(options) {
      clear()
      recognition = factory.create()
      if (recognition === undefined) {
        listener({ kind: 'unsupported' })
        return
      }
      recognition.lang = options.lang
      recognition.continuous = options.continuous
      recognition.interimResults = options.interimResults
      recognition.onresult = event => {
        const result = event.results[event.resultIndex]
        const alternative = result?.[0]
        if (result !== undefined && alternative !== undefined) {
          listener({ kind: 'result', text: alternative.transcript, final: result.isFinal })
        }
      }
      recognition.onerror = event => { listener({ kind: 'error', reason: mapError(event.error) }) }
      recognition.onend = () => {
        clear()
        listener({ kind: 'idle' })
      }
      recognition.start()
      listener({ kind: 'listening' })
    },
    stop() {
      recognition?.stop()
    },
    dispose() {
      if (recognition === undefined) return
      const active = recognition
      clear()
      active.stop()
    },
  }
}

/** Translate browser-specific error names into the product's small status vocabulary. */
function mapError(error: string): 'permission-denied' | 'no-input' | 'failed' {
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'permission-denied'
  if (error === 'no-speech') return 'no-input'
  return 'failed'
}
