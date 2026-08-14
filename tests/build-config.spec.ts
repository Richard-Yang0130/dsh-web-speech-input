import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

describe('client bundle configuration', () => {
  it('uses checkout-independent CSS Module class names', () => {
    const config = readFileSync(fileURLToPath(new URL('../tsdown.config.ts', import.meta.url)), 'utf8')

    expect(config).toContain("cssModules: { pattern: 'dshSpeech_[local]' }")
    expect(config).toContain(".sort(([left], [right]) => left.localeCompare(right))")
  })
})
