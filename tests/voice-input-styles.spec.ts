import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const stylesheet = new URL('../src/VoiceInputButton.module.css', import.meta.url)
const stylesheetPath = fileURLToPath(stylesheet)

describe('recording indicator styles', () => {
  it('defines the waveform animation and reduced-motion fallback', () => {
    expect(existsSync(stylesheetPath)).toBe(true)
    if (!existsSync(stylesheetPath)) return
    const css = readFileSync(stylesheetPath, 'utf8')

    expect(css).toContain('@keyframes waveform')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })
})
