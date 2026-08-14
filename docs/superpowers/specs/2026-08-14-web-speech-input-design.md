# Web Speech Input Plugin Design

## Goal

Provide microphone-driven Chinese speech input for DeepSeek Harness's web composer without adding an audio backend, transcription key, model download, or durable audio storage.

## Scope

The extension is an out-of-tree client plugin. It uses the browser's `SpeechRecognition` API (including the Chromium-prefixed spelling) and integrates with the existing composer through its documented client plugin and slot interfaces.

The plugin records no audio and never creates a special session event. A final transcript is inserted into the existing editable text draft; the user submits it through the normal composer action, which preserves the ordinary `user/message` session-log path.

## Package layout

The isolated `dsh-web-speech-input` directory will be a standalone pnpm workspace package that declares DeepSeek Harness client packages as peer dependencies. It will expose the plugin entry point and a small browser adapter interface so recognition lifecycle behavior can be tested without a microphone.

## Behavior

- A microphone control appears beside the existing composer submit control when the browser supports speech recognition.
- Activating it asks for microphone permission through the browser and starts recognition with configured language `zh-CN` by default.
- Interim recognition results update the composer draft while recognition is active. The final result remains editable and is never automatically submitted.
- Activating the control again ends recognition.
- Unsupported browsers, permission rejection, missing audio input, and recognition failures expose a concise local status message while leaving typed input usable.

## Configuration

The plugin resolves explicit configuration before starting recognition:

| Field | Default | Meaning |
| --- | --- | --- |
| `lang` | `zh-CN` | BCP 47 recognition language sent to the browser API. |
| `continuous` | `false` | Whether recognition keeps listening after a final phrase. |
| `interimResults` | `true` | Whether interim transcription updates the draft. |

## Compatibility and privacy

This extension intentionally depends on browser-provided speech recognition. Browser implementations may use a network recognition service, so it is not an offline transcription feature and does not guarantee that audio stays on-device. The unavailable state is an expected user-facing condition, not a fallback to another provider.

## Error handling

The browser adapter maps recognition errors to a small status union: `unsupported`, `permission-denied`, `no-input`, and `failed`. The UI renders the status but does not discard pre-existing draft text, retry automatically, or submit a message.

## Tests

- Unit tests exercise recognition state transitions and transcript-to-draft conversion through the adapter.
- Component tests verify control visibility, status rendering, and that final text remains unsubmitted.
- An assembled web snapshot verifies the plugin composes alongside the ordinary Web client input surface.

## Deferred work

Audio-file transcription, local Whisper models, server-side fallback, persistent audio attachments, and Firefox polyfills are out of scope.
