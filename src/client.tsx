import { useMemo } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { VoiceInputButton } from './VoiceInputButton.tsx'
import { createBrowserSpeechRecognition } from './speech-recognition.ts'

/** Services required to register the client contribution. */
export const inject = ['slots']

type VoiceInputSlotProps = PropsRuntime<'conversation.input.right'>

/** Mounts the browser microphone control beside dsh's ordinary submit control. */
function VoiceInputSlot({ useInput, inputActions }: VoiceInputSlotProps) {
  const input = useInput(state => state)
  const controller = useMemo(createBrowserSpeechRecognition, [])
  return (
    <VoiceInputButton
      controller={controller}
      disabled={input.phase !== 'plain'}
      draft={input.draft}
      setDraft={inputActions.setDraft}
    />
  )
}

/** Register the optional web speech control after the conversation plugin declares its slot. */
export function apply(ctx: Context): void {
  ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'web-speech-input',
    order: 10,
  }, VoiceInputSlot))
}
