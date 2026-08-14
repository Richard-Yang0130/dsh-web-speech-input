# Web Speech Input Plugin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an isolated web client plugin that adds a browser Web Speech microphone control to dsh's ordinary text composer.

**Architecture:** The standalone package registers a compact control into dsh's `conversation.input.right` slot. A browser adapter owns the `SpeechRecognition` lifecycle; the React control renders its state and uses the existing session `inputActions.setDraft()` callback to place transcripts in the normal editable draft. No audio crosses the dsh host boundary.

**Tech Stack:** TypeScript, React 18, Vitest, Testing Library, Cordis client slots, browser Web Speech API.

---

## File structure

| File | Responsibility |
| --- | --- |
| `package.json` | Standalone package metadata, dsh peer dependencies, local development commands. |
| `tsconfig.json` | Strict browser TypeScript compilation settings. |
| `src/speech-recognition.ts` | Browser API adapter, state union, error translation, and lifecycle cleanup. |
| `src/VoiceInputButton.tsx` | Pure microphone control that appends finalized text to the draft. |
| `src/VoiceInputButton.module.css` | Feature-local styling based on dsh semantic tokens. |
| `src/client.ts` | Cordis client plugin that registers the button into `conversation.input.right`. |
| `src/index.ts` | Empty node-side plugin entry required by dsh packages. |
| `tests/speech-recognition.spec.ts` | Adapter state and transcript behavior. |
| `tests/voice-input-button.spec.tsx` | Visible button behavior, draft writes, and error feedback. |
| `README.md` | Installation patch, configuration, browser/privacy limits, and model-experience statement. |

### Task 1: Create the standalone package shell

**Files:**

- Create: `package.json`
- Create: `tsconfig.json`
- Create: `src/index.ts`
- Create: `src/client.ts`
- Create: `src/css-modules.d.ts`

- [ ] **Step 1: Create a package manifest that separates runtime peers from development dependencies.**

```json
{
  "name": "@local/dsh-web-speech-input",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "src/index.ts",
  "exports": {
    ".": "./src/index.ts",
    "./client": "./src/client.ts"
  },
  "dsh": {
    "client": {
      "inject": [
        "@deepseek-ai/dsh-client-runtime",
        "@deepseek-ai/dsh-client-ui-slots",
        "@deepseek-ai/dsh-client-ui-conversation"
      ],
      "platform": "web"
    }
  },
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  }
}
```

- [ ] **Step 2: Add a strict browser `tsconfig.json` that permits JSX and resolves the dsh package types.**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "jsx": "react-jsx",
    "lib": ["ES2022", "DOM"],
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Add the empty node entry and CSS module declaration.**

```ts
// src/index.ts
/** Node-side entry; the plugin contributes only to the browser client. */
export function apply(): void {}
```

```ts
// src/css-modules.d.ts
declare module '*.module.css' {
  const classes: Readonly<Record<string, string>>
  export default classes
}
```

- [ ] **Step 4: Run the type checker to confirm the shell fails only because the client entry is not implemented.**

Run: `pnpm test && pnpm typecheck`

Expected: the test command reports no tests; TypeScript reports no diagnostics for the two source files.

### Task 2: Build the browser recognition adapter with TDD

**Files:**

- Create: `tests/speech-recognition.spec.ts`
- Create: `src/speech-recognition.ts`

- [ ] **Step 1: Write a failing adapter test for a final transcript and state sequence.**

```ts
it('publishes a final transcript after recognition starts', () => {
  const recognition = new FakeRecognition()
  const adapter = createSpeechRecognition({ create: () => recognition })
  const states: SpeechState[] = []
  adapter.subscribe(state => states.push(state))

  adapter.start({ lang: 'zh-CN', continuous: false, interimResults: true })
  recognition.emitResult('你好', true)

  expect(states).toEqual([
    { kind: 'idle' },
    { kind: 'listening' },
    { kind: 'result', text: '你好', final: true },
  ])
})
```

- [ ] **Step 2: Run the test and verify it fails because `createSpeechRecognition` does not exist.**

Run: `pnpm vitest run tests/speech-recognition.spec.ts`

Expected: FAIL with an import/export error naming `createSpeechRecognition`.

- [ ] **Step 3: Implement the minimal adapter.**

```ts
export type SpeechState =
  | { kind: 'idle' }
  | { kind: 'listening' }
  | { kind: 'result'; text: string; final: boolean }
  | { kind: 'error'; reason: 'permission-denied' | 'no-input' | 'failed' }
  | { kind: 'unsupported' }

export interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
}

export function createSpeechRecognition(factory: RecognitionFactory): SpeechRecognitionController {
  let recognition: RecognitionLike | undefined
  let listener: (state: SpeechState) => void = () => {}
  return {
    subscribe(next) {
      listener = next
      next({ kind: 'idle' })
      return () => { listener = () => {} }
    },
    start(options) {
      recognition = factory.create()
      if (recognition === undefined) return listener({ kind: 'unsupported' })
      recognition.lang = options.lang
      recognition.continuous = options.continuous
      recognition.interimResults = options.interimResults
      recognition.onresult = event => {
        const result = event.results[event.resultIndex]
        if (result !== undefined) listener({ kind: 'result', text: result[0]?.transcript ?? '', final: result.isFinal })
      }
      recognition.onerror = event => listener({ kind: 'error', reason: mapError(event.error) })
      recognition.onend = () => { recognition = undefined; listener({ kind: 'idle' }) }
      recognition.start()
      listener({ kind: 'listening' })
    },
    stop() { recognition?.stop() },
    dispose() { recognition?.stop(); recognition = undefined },
  }
}
```

- [ ] **Step 4: Extend the failing test suite for unsupported browsers, permission denial, no-input, and `stop()`.**

```ts
it.each([
  ['not-allowed', 'permission-denied'],
  ['service-not-allowed', 'permission-denied'],
  ['no-speech', 'no-input'],
  ['network', 'failed'],
])('maps %s to %s', (browserError, reason) => {
  const recognition = new FakeRecognition()
  const adapter = createSpeechRecognition({ create: () => recognition })
  const states: SpeechState[] = []
  adapter.subscribe(state => states.push(state))
  adapter.start({ lang: 'zh-CN', continuous: false, interimResults: true })
  recognition.emitError(browserError)
  expect(states.at(-1)).toEqual({ kind: 'error', reason })
})
```

- [ ] **Step 5: Run the focused suite until it passes.**

Run: `pnpm vitest run tests/speech-recognition.spec.ts`

Expected: PASS with adapter states covering success, unsupported, mapped errors, and cleanup.

### Task 3: Render the control and retain user submission authority

**Files:**

- Create: `tests/voice-input-button.spec.tsx`
- Create: `src/VoiceInputButton.tsx`
- Create: `src/VoiceInputButton.module.css`

- [ ] **Step 1: Write a failing component test that final speech text appends to an existing draft but does not submit it.**

```tsx
it('appends final transcription to the editable draft without submitting', () => {
  const setDraft = vi.fn()
  const adapter = createFakeController()
  render(<VoiceInputButton draft="请" setDraft={setDraft} controller={adapter} />)

  fireEvent.click(screen.getByRole('button', { name: '开始语音输入' }))
  adapter.emit({ kind: 'result', text: '帮我写测试', final: true })

  expect(setDraft).toHaveBeenCalledWith('请帮我写测试')
})
```

- [ ] **Step 2: Run the component spec and verify it fails because `VoiceInputButton` is absent.**

Run: `pnpm vitest run tests/voice-input-button.spec.tsx`

Expected: FAIL with an import error naming `VoiceInputButton`.

- [ ] **Step 3: Implement the pure component with local recognition state.**

```tsx
export function VoiceInputButton({ draft, setDraft, controller }: VoiceInputButtonProps) {
  const [state, setState] = useState<SpeechState>({ kind: 'idle' })

  useEffect(() => controller.subscribe(setState), [controller])
  const onClick = () => state.kind === 'listening'
    ? controller.stop()
    : controller.start(DEFAULT_OPTIONS)

  useEffect(() => {
    if (state.kind === 'result' && state.final) setDraft(`${draft}${state.text}`)
  }, [draft, setDraft, state])

  return <button type="button" aria-label={state.kind === 'listening' ? '停止语音输入' : '开始语音输入'} onClick={onClick} />
}
```

- [ ] **Step 4: Add tests for interim text, unsupported status, permission failure, and disabled input.**

```tsx
expect(screen.getByText('此浏览器不支持语音输入')).toBeVisible()
expect(screen.getByText('麦克风权限被拒绝')).toBeVisible()
expect(screen.getByRole('button', { name: '开始语音输入' })).toBeDisabled()
```

- [ ] **Step 5: Add CSS that consumes existing dsh semantic tokens without literal colors.**

```css
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.listening {
  color: var(--dsw-accent-fg);
}
```

- [ ] **Step 6: Run the component suite until it passes.**

Run: `pnpm vitest run tests/voice-input-button.spec.tsx`

Expected: PASS; final results modify only the draft callback and no test invokes submission.

### Task 4: Register the isolated plugin in dsh's composer slot

**Files:**

- Modify: `src/client.ts`
- Modify: `src/VoiceInputButton.tsx`
- Create: `tests/client.spec.tsx`

- [ ] **Step 1: Write a failing registration test that mounts into the existing right input slot.**

```tsx
it('registers a session-scoped control in conversation.input.right', () => {
  apply(ctx)

  expect(ctx.slots.entries('conversation.input.right')).toHaveLength(1)
  expect(ctx.slots.entries('conversation.input.right')[0]?.options.name).toBe('conversation.input.right')
})
```

- [ ] **Step 2: Run the registration test and verify it fails because `apply` performs no registration.**

Run: `pnpm vitest run tests/client.spec.tsx`

Expected: FAIL with the input-right entry count at zero.

- [ ] **Step 3: Implement the Cordis client plugin using declaration injection.**

```ts
import type { Context } from '@deepseek-ai/cordis'

export const inject = ['slots']

export function apply(ctx: Context): void {
  ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
    name: 'conversation.input.right',
    id: 'web-speech-input',
    order: 10,
  }, VoiceInputSlot))
}
```

The `VoiceInputSlot` receives `useInput` and `inputActions` through the framework session kit, derives its own `draft` from `useInput`, and passes only `inputActions.setDraft` to `VoiceInputButton`. It must not call `submit` or access the private `ui-conversation` input facade.

- [ ] **Step 4: Run all package tests and type-check the plugin.**

Run: `pnpm test && pnpm typecheck`

Expected: PASS with no TypeScript diagnostics.

### Task 5: Document installation, configuration, and limitations

**Files:**

- Create: `README.md`

- [ ] **Step 1: Document the out-of-tree installation patch.**

```yaml
# ~/.deepseek-harness/profiles/web/cordis.patch.yml
- id: web-speech-input
  name: '@local/dsh-web-speech-input/client'
  config:
    lang: zh-CN
    continuous: false
    interimResults: true
```

- [ ] **Step 2: Document the browser and privacy limitation verbatim.**

```markdown
The Web Speech API is browser-provided. On some browsers it sends microphone audio to a recognition service, so this plugin is not an offline transcription feature and does not guarantee that audio remains on-device.
```

- [ ] **Step 3: Document model experience and the intentional absence of new session events.**

```markdown
## Model Experience

None directly. Final transcripts become ordinary editable composer text only after the user submits the existing composer; the existing input path writes the durable user message.
```

- [ ] **Step 4: Run the final focused verification.**

Run: `pnpm test && pnpm typecheck`

Expected: PASS. Manually load the plugin in a Chromium dsh Web profile, grant microphone access, speak one phrase, edit the returned text, and submit it once; confirm the transcript shows as one ordinary user message and no audio file appears in the session storage.
