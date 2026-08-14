# Recording Indicator and Open-Source Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the selected animated waveform recording pill, make the plugin installable as an automatically activated DSH Web bundle, document it, and publish the verified project as a public GitHub repository.

**Architecture:** `VoiceInputButton` owns visual activity and elapsed-time state while `speech-recognition.ts` remains the browser API adapter. A local tsdown plugin compiles CSS Modules into the JavaScript client bundle and injects the stylesheet at runtime, matching DSH's browser plugin loading model without requiring a separately served CSS asset. The package ships built `lib/` artifacts and a `cordis.patch.yml` bundle layer so a GitHub installation activates itself in the Web profile.

**Tech Stack:** TypeScript, React 18, Web Speech API, Vitest, Testing Library, CSS Modules, Lightning CSS, tsdown, pnpm, DSH/Cordis plugin metadata, Git/GitHub CLI.

---

## File Map

- Modify `src/VoiceInputButton.tsx`: separate recognition activity from result payloads, render the recording pill, run and reset the elapsed timer.
- Create `src/VoiceInputButton.module.css`: idle button, recording pill, animated waveform, error status, and reduced-motion behavior.
- Modify `tests/voice-input-button.spec.tsx`: verify activity, timer, interim/final result behavior, stop action, accessibility, and terminal-state reset.
- Create `tests/voice-input-styles.spec.ts`: guard required waveform and reduced-motion rules.
- Modify `tsdown.config.ts`: compile and inject CSS Modules into `lib/client.js`.
- Modify `package.json`: standalone scripts, repository metadata, bundle declaration, optional DSH peers, distributable files, and open-source metadata.
- Create `cordis.patch.yml`: automatically insert the Web speech plugin into a DSH profile.
- Modify `README.md`: Chinese-first quick start, usage, behavior, privacy, compatibility, development, and troubleshooting.
- Create `LICENSE`: MIT license.
- Create `.gitignore`: ignore dependencies, test artifacts, and brainstorming state while retaining built distribution files.
- Create `docs/images/recording-pill.png`: headed-browser screenshot of the selected active state.
- Rebuild `lib/index.mjs`, `lib/client.js`, and `lib/client.js.map`: committed Git-installable distribution artifacts.

### Task 1: Recording Activity and Timer Behavior

**Files:**
- Modify: `tests/voice-input-button.spec.tsx`
- Modify: `src/VoiceInputButton.tsx`

- [ ] **Step 1: Write failing component tests**

Add fake-timer coverage that starts from the real idle button, emits `listening`, and asserts the selected pill semantics:

```tsx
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
  vi.useRealTimers()
})
```

Add separate tests asserting that an interim result keeps the stop pill visible without changing the draft, a final result appends text but keeps the pill active until `idle`, clicking the pill calls `controller.stop()`, and an error restores the idle control while retaining the existing message.

- [ ] **Step 2: Run the component test and verify RED**

Run:

```sh
pnpm vitest run tests/voice-input-button.spec.tsx
```

Expected: FAIL because the current component replaces listening presentation on every result, has no recording pill, no pressed state, and no elapsed timer.

- [ ] **Step 3: Implement activity and elapsed-time state**

In `VoiceInputButton.tsx`, add `listening` and `elapsedSeconds` state. Update them only on lifecycle events, leaving `result` events unable to end the active presentation:

```tsx
if (next.kind === 'listening') setListening(true)
if (next.kind === 'idle' || next.kind === 'error' || next.kind === 'unsupported') {
  setListening(false)
  setElapsedSeconds(0)
}
```

Start one one-second interval while `listening` is true and clear it on state change or unmount. Format elapsed time with a focused helper:

```ts
function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainder = (seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}
```

Render the active button with four decorative waveform bars, `正在听 MM:SS`, `aria-label="停止语音输入"`, and `aria-pressed="true"`. Keep the existing microphone icon in idle with `aria-pressed="false"`. The active button calls `controller.stop()`; final transcript behavior remains unchanged.

- [ ] **Step 4: Run the component tests and verify GREEN**

Run:

```sh
pnpm vitest run tests/voice-input-button.spec.tsx
```

Expected: all VoiceInputButton tests pass with no timer leak warnings.

- [ ] **Step 5: Commit the behavior change**

```sh
git add src/VoiceInputButton.tsx tests/voice-input-button.spec.tsx
git commit -m "feat: show active speech recording state"
```

### Task 2: Recording Pill Styling and CSS-In-JS Bundle Delivery

**Files:**
- Create: `src/VoiceInputButton.module.css`
- Create: `tests/voice-input-styles.spec.ts`
- Modify: `src/VoiceInputButton.tsx`
- Modify: `tsdown.config.ts`
- Modify: `package.json`

- [ ] **Step 1: Write failing style and bundle assertions**

Create `tests/voice-input-styles.spec.ts` that reads the stylesheet and verifies stable product requirements rather than generated class hashes:

```ts
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = readFileSync(fileURLToPath(new URL('../src/VoiceInputButton.module.css', import.meta.url)), 'utf8')

describe('recording indicator styles', () => {
  it('defines the waveform animation and reduced-motion fallback', () => {
    expect(css).toContain('@keyframes waveform')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })
})
```

- [ ] **Step 2: Run the style test and verify RED**

Run:

```sh
pnpm vitest run tests/voice-input-styles.spec.ts
```

Expected: FAIL because `VoiceInputButton.module.css` does not exist.

- [ ] **Step 3: Add the selected B visual treatment**

Create CSS Module classes for a 34px idle icon button and a 34px pale-pink pill with red border/text, four animated bars, compact `12px` status text, clear hover/focus-visible states, disabled styling, and:

```css
@keyframes waveform {
  0%, 100% { transform: scaleY(.35); }
  50% { transform: scaleY(1); }
}

@media (prefers-reduced-motion: reduce) {
  .waveBar { animation: none; }
}
```

Import the module in `VoiceInputButton.tsx` and apply `idleButton`, `recordingPill`, `waveform`, `waveBar`, and `status` classes.

- [ ] **Step 4: Inline CSS Modules into the client JavaScript bundle**

Add `lightningcss` to `devDependencies`. In `tsdown.config.ts`, add a focused Rolldown plugin that resolves only `.module.css`, transforms it with `cssModules`, exports its class map, and injects one idempotent `<style data-plugin="@local/dsh-web-speech-input">` tag. Keep all CSS inside `lib/client.js`; do not emit a standalone CSS file because DSH serves client plugins through `/plugins/<id>/client.js`.

- [ ] **Step 5: Verify styles and bundle delivery**

Run:

```sh
pnpm vitest run tests/voice-input-styles.spec.ts tests/voice-input-button.spec.tsx
pnpm build
rg 'data-plugin-css|prefers-reduced-motion|正在听' lib/client.js
```

Expected: tests pass, build exits 0, and the bundled client contains the style injection marker, reduced-motion CSS, and recording label.

- [ ] **Step 6: Commit visual delivery**

```sh
git add package.json tsdown.config.ts src/VoiceInputButton.tsx src/VoiceInputButton.module.css tests/voice-input-styles.spec.ts
git commit -m "feat: style the recording waveform pill"
```

### Task 3: Installable DSH Bundle and Open-Source Metadata

**Files:**
- Create: `cordis.patch.yml`
- Modify: `package.json`
- Create: `.gitignore`
- Create: `LICENSE`
- Modify: `README.md`

- [ ] **Step 1: Add automatic profile activation**

Create `cordis.patch.yml`:

```yaml
- insert:
    - id: web-speech-input
      name: '@local/dsh-web-speech-input'
```

Declare it in the package manifest alongside `dsh.client`:

```json
"bundle": { "patch": "./cordis.patch.yml" }
```

Add `cordis.patch.yml`, `lib`, `README.md`, and `LICENSE` to `files`. Keep DSH packages as optional peer dependencies because the active DSH installation supplies the matching runtime packages.

- [ ] **Step 2: Make local scripts standalone**

Replace sibling-executable scripts with:

```json
"scripts": {
  "test": "vitest run",
  "typecheck": "tsc --noEmit",
  "build": "tsdown",
  "check": "pnpm test && pnpm typecheck && pnpm build"
}
```

Add repository URL, homepage, bugs URL, keywords, MIT license, Node/pnpm engines, and the public GitHub owner `Richard-Yang0130`. Retain the package name `@local/dsh-web-speech-input` because it is the DSH module-loader identity stamped into the client bundle.

- [ ] **Step 3: Add repository hygiene and license**

Create `.gitignore` covering `node_modules/`, `output/`, `.superpowers/`, coverage, macOS metadata, and temporary files while deliberately leaving `lib/` trackable. Add the standard MIT text with `Copyright (c) 2026 dsh-web-speech-input contributors`.

- [ ] **Step 4: Rewrite README as a user-facing guide**

Document in Chinese first, followed by a concise English section:

- What the plugin does and what it does not do.
- Requirements: current DSH Web, Chrome/Edge or a browser exposing Web Speech, pnpm for profile installation.
- One-command GitHub installation: `dsh plugin --profile web add github:Richard-Yang0130/dsh-web-speech-input`.
- Start: `dsh web`, open the printed URL, click the microphone, allow permission, observe the waveform pill, speak, and edit/send the resulting draft.
- Removal: `dsh plugin --profile web remove @local/dsh-web-speech-input`.
- Local checkout installation and contributor commands.
- Browser service/privacy warning: capture is local to the browser, but recognition may use a remote browser-provider service and is not guaranteed offline.
- Troubleshooting for unsupported browser, permission denial, `no-speech`, and pnpm git build restrictions.

- [ ] **Step 5: Validate the bundle manifest and docs**

Run:

```sh
node -e "const p=require('./package.json'); if(p.dsh.bundle.patch!=='./cordis.patch.yml') process.exit(1)"
rg -n '安装|使用|隐私|github:Richard-Yang0130/dsh-web-speech-input|MIT' README.md LICENSE
```

Expected: manifest command exits 0 and all required guide sections are found.

- [ ] **Step 6: Commit distribution metadata**

```sh
git add package.json cordis.patch.yml .gitignore LICENSE README.md
git commit -m "docs: prepare the plugin for public installation"
```

### Task 4: Full Verification and Browser Evidence

**Files:**
- Create: `docs/images/recording-pill.png`
- Rebuild: `lib/index.mjs`
- Rebuild: `lib/client.js`
- Rebuild: `lib/client.js.map`

- [ ] **Step 1: Run the complete automated gate**

Run:

```sh
pnpm test
pnpm typecheck
pnpm build
```

Expected: every test file passes, typecheck exits 0, and both node/client bundles build successfully.

- [ ] **Step 2: Verify DSH serves the rebuilt plugin**

Install the worktree checkout into the Web profile if necessary, start DSH Web on port 3081, and run:

```sh
curl -fsS 'http://127.0.0.1:3081/plugins/@local/dsh-web-speech-input/client.js' -o /tmp/dsh-web-speech-client.js
rg '正在听|data-plugin-css|web-speech-input' /tmp/dsh-web-speech-client.js
```

Expected: HTTP 200 and all three bundle markers are present.

- [ ] **Step 3: Run a headed browser state check**

Open DSH Web in Chrome with microphone permission, click `开始语音输入`, and verify that the waveform pill appears with `正在听 00:00`, advances to at least `00:01`, exposes the stop label, and returns to the idle microphone after stop. Inject a standards-shaped final recognition event only for deterministic draft-path verification and clearly keep this distinct from acoustic recognition.

Save the active-state screenshot to `docs/images/recording-pill.png`.

- [ ] **Step 4: Verify the installable repository payload**

Run:

```sh
git status --short
git ls-files lib cordis.patch.yml README.md LICENSE docs/images/recording-pill.png
```

Expected: only intended generated artifacts remain to stage and every runtime/documentation file is tracked.

- [ ] **Step 5: Commit verified artifacts**

```sh
git add lib docs/images/recording-pill.png
git commit -m "build: include verified plugin artifacts"
```

### Task 5: Public GitHub Release

**Files:**
- No source changes expected.

- [ ] **Step 1: Reconfirm publication scope and authentication**

Run:

```sh
git status -sb
git log --oneline --decorate -5
gh auth status
gh repo view Richard-Yang0130/dsh-web-speech-input --json nameWithOwner,visibility 2>/dev/null || true
```

Expected: working tree clean, intended commits only, authenticated as `Richard-Yang0130`, and either no existing repository or an existing public target owned by that account.

- [ ] **Step 2: Put the verified release on the default branch**

Merge the implementation branch into `main` with a non-interactive fast-forward when possible, then rerun `pnpm check` from `main`. Do not publish if the gate fails.

- [ ] **Step 3: Create or connect the public repository**

If the repository does not exist:

```sh
gh repo create Richard-Yang0130/dsh-web-speech-input --public --source=. --remote=origin --description "Voice input plugin for DeepSeek Harness using the browser Web Speech API"
```

If it already exists and is the intended empty target, add its HTTPS URL as `origin` instead of creating another repository.

- [ ] **Step 4: Push the verified default branch**

Run:

```sh
git push -u origin main
```

Expected: push succeeds and `origin/main` points to the verified local commit.

- [ ] **Step 5: Verify the public repository**

Run:

```sh
gh repo view Richard-Yang0130/dsh-web-speech-input --json nameWithOwner,url,visibility,defaultBranchRef
git status -sb
```

Expected: repository is `PUBLIC`, the default branch is `main`, and the local tree is clean and tracking `origin/main`.
