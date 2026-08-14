import { useMemo, type ComponentType } from 'react'
import { VoiceInputButton } from './VoiceInputButton.tsx'
import { createBrowserSpeechRecognition } from './speech-recognition.ts'

/** Services required to register the client contribution. */
export const inject = ['slots']

interface InputState {
  draft: string
  phase: string
}

interface VoiceInputSlotProps {
  useInput<T>(selector: (state: InputState) => T): T
  inputActions: { setDraft(text: string): void }
}

interface ClientContext {
  slots: {
    inject(name: string, register: () => unknown): void
    register(
      options: { name: string; id: string; order: number },
      component: ComponentType<VoiceInputSlotProps>,
    ): unknown
  }
}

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
export function apply(ctx: ClientContext): void {
  ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'web-speech-input',
    order: 10,
  }, VoiceInputSlot))
}
