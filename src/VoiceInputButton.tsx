import { useEffect, useRef, useState } from 'react'
import type { SpeechOptions, SpeechRecognitionController, SpeechState } from './speech-recognition.ts'

/** Default browser-recognition options for Chinese speech input. */
export const DEFAULT_SPEECH_OPTIONS: SpeechOptions = {
  lang: 'zh-CN',
  continuous: false,
  interimResults: true,
}

/** Inputs supplied by the existing dsh composer integration. */
export interface VoiceInputButtonProps {
  draft: string
  disabled?: boolean
  options?: SpeechOptions
  setDraft(text: string): void
  controller: SpeechRecognitionController
}

/** Add browser speech recognition to an editable text draft without submitting it. */
export function VoiceInputButton({
  draft, disabled = false, options = DEFAULT_SPEECH_OPTIONS, setDraft, controller,
}: VoiceInputButtonProps) {
  const [state, setState] = useState<SpeechState>({ kind: 'idle' })
  const draftRef = useRef(draft)
  draftRef.current = draft

  useEffect(() => {
    return controller.subscribe(next => {
      setState(next)
      if (next.kind !== 'result' || !next.final || next.text === '') return
      const text = `${draftRef.current}${next.text}`
      draftRef.current = text
      setDraft(text)
    })
  }, [controller, setDraft])

  useEffect(() => () => { controller.dispose() }, [controller])

  const listening = state.kind === 'listening'
  const unavailable = state.kind === 'unsupported'
  const label = listening ? '停止语音输入' : '开始语音输入'
  const status = statusText(state)

  return (
    <span>
      <button
        aria-label={label}
        disabled={disabled || unavailable}
        onClick={() => { listening ? controller.stop() : controller.start(options) }}
        title={label}
        type="button"
      >
        🎙
      </button>
      {status === undefined ? null : <span role="status">{status}</span>}
    </span>
  )
}

/** Convert a browser recognition state into concise product copy. */
function statusText(state: SpeechState): string | undefined {
  if (state.kind === 'unsupported') return '此浏览器不支持语音输入'
  if (state.kind !== 'error') return undefined
  if (state.reason === 'permission-denied') return '麦克风权限被拒绝'
  if (state.reason === 'no-input') return '未检测到语音输入'
  return '语音识别失败，请重试'
}
