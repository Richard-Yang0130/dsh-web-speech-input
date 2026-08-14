import { useEffect, useRef, useState } from 'react'
import type { SpeechOptions, SpeechRecognitionController, SpeechState } from './speech-recognition.ts'
import css from './VoiceInputButton.module.css'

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
  const [listening, setListening] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const draftRef = useRef(draft)
  draftRef.current = draft

  useEffect(() => {
    return controller.subscribe(next => {
      setState(next)
      if (next.kind === 'listening') setListening(true)
      if (next.kind === 'idle' || next.kind === 'error' || next.kind === 'unsupported') {
        setListening(false)
        setElapsedSeconds(0)
      }
      if (next.kind !== 'result' || !next.final || next.text === '') return
      const text = `${draftRef.current}${next.text}`
      draftRef.current = text
      setDraft(text)
    })
  }, [controller, setDraft])

  useEffect(() => () => { controller.dispose() }, [controller])

  useEffect(() => {
    if (!listening) return
    const interval = window.setInterval(() => { setElapsedSeconds(seconds => seconds + 1) }, 1_000)
    return () => { window.clearInterval(interval) }
  }, [listening])

  const unavailable = state.kind === 'unsupported'
  const label = listening ? '停止语音输入' : '开始语音输入'
  const status = statusText(state)

  return (
    <span className={css.root}>
      <button
        aria-label={label}
        aria-pressed={listening}
        className={listening ? css.recordingPill : css.idleButton}
        disabled={disabled || unavailable}
        onClick={() => { listening ? controller.stop() : controller.start(options) }}
        title={label}
        type="button"
      >
        {listening
          ? <><span aria-hidden="true" className={css.waveform}><i className={css.waveBar} /><i className={css.waveBar} /><i className={css.waveBar} /><i className={css.waveBar} /></span><span>正在听 {formatElapsed(elapsedSeconds)}</span></>
          : '🎙'}
      </button>
      {status === undefined ? null : <span className={css.status} role="status">{status}</span>}
    </span>
  )
}

/** Format the compact recording timer as MM:SS. */
function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainder = (seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}

/** Convert a browser recognition state into concise product copy. */
function statusText(state: SpeechState): string | undefined {
  if (state.kind === 'unsupported') return '此浏览器不支持语音输入'
  if (state.kind !== 'error') return undefined
  if (state.reason === 'permission-denied') return '麦克风权限被拒绝'
  if (state.reason === 'no-input') return '未检测到语音输入'
  return '语音识别失败，请重试'
}
