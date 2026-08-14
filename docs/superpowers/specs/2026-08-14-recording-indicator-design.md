# DSH Web Speech Recording Indicator Design

## Goal

Make active speech recognition unmistakable in the DSH composer without changing how recognized text is submitted.

## Scope

This change affects only the isolated `@local/dsh-web-speech-input` plugin. It does not modify the DeepSeek Harness repository, recognition language, browser permissions, or message submission behavior.

## Interaction

The idle state keeps the existing microphone button. Starting recognition replaces that button with a pink recording pill containing an animated waveform and elapsed time, for example `正在听 00:04`.

The entire recording pill is a button. Clicking it stops recognition. It exposes `aria-label="停止语音输入"` and `aria-pressed="true"`; the idle microphone exposes `aria-label="开始语音输入"` and `aria-pressed="false"`.

Elapsed time starts when the recognition controller reports that listening has begun. It displays `MM:SS`, updates once per second, and resets to `00:00` after recognition ends, fails, becomes unsupported, or is explicitly stopped.

Interim recognition results do not change the active recording presentation and are not written into the composer. Final results continue to append to the current draft without automatically submitting it.

## State Model

`VoiceInputButton` tracks recognition activity separately from the latest recognition payload:

- `listening` makes the recording pill visible and keeps it visible across interim and final result events.
- `idle`, `unsupported`, and `error` end the active presentation and reset elapsed time.
- A result event updates draft content only when it is final and non-empty.

This separation fixes the current ambiguity where receiving an interim result replaces the `listening` state and makes the control appear inactive while recognition is still running.

## Visual Design

The active pill uses a pale pink background, red border and text, and four small animated waveform bars. It occupies the existing `conversation.input.right` slot beside the send action. Motion is decorative; the text, color, button label, and pressed state provide redundant status signals.

When reduced-motion is requested, the waveform remains visible but does not animate.

## Errors

Existing status messages remain unchanged:

- Permission failure: `麦克风权限被拒绝`
- No speech: `未检测到语音输入`
- Other recognition failure: `语音识别失败，请重试`
- Unsupported browser: `此浏览器不支持语音输入`

Any terminal error restores the idle microphone presentation before showing its message.

## Implementation Boundaries

- Keep recognition lifecycle and browser API adaptation in `speech-recognition.ts`.
- Keep visual state, elapsed-time lifecycle, and draft updates in `VoiceInputButton.tsx`.
- Add one colocated CSS module for the idle button, recording pill, waveform, and reduced-motion rule.
- Do not add configuration, persistence, analytics, automatic submission, or interim transcription preview.

## Verification

Component tests will verify:

1. Starting recognition renders the recording pill at `00:00` with pressed and stop semantics.
2. Elapsed time advances once per second and resets when listening ends.
3. Interim results keep the recording pill active and do not modify the draft.
4. Final results append to the draft while the recording control remains active until the end event.
5. Clicking the recording pill calls `stop()`.
6. Error and unsupported states restore the idle presentation and display existing status text.

The complete plugin test suite, TypeScript check, build, and a headed browser check in DSH Web must pass before completion.
