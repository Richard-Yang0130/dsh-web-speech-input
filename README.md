# dsh Web Speech Input

An out-of-tree Web client plugin that adds a microphone control to the dsh composer. It uses the browser Web Speech API and inserts only final transcripts into the ordinary editable text draft.

## Build and install

This directory develops against the sibling `deepseek-harness` checkout. Build it before installation:

```sh
pnpm build
```

Install the resulting directory into the dsh Web profile, then add this row to the profile's `cordis.patch.yml`:

```yaml
- id: web-speech-input
  name: '@local/dsh-web-speech-input'
```

The plugin resolves the microphone language as `zh-CN`, with non-continuous recognition and interim browser results enabled. It does not submit text automatically: edit and send the resulting draft normally.

## Privacy and compatibility

The Web Speech API is browser-provided. On some browsers it sends microphone audio to a recognition service, so this plugin is not an offline transcription feature and does not guarantee that audio remains on-device.

Browsers without `SpeechRecognition` or `webkitSpeechRecognition` show an unavailable status. Permission denial, missing speech, and recognition failure leave text input usable.

## Model Experience

None directly. Final transcripts become ordinary editable composer text only after the user submits the existing composer; the existing input path writes the durable user message.
