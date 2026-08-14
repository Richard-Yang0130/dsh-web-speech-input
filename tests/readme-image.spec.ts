import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

describe('README recording screenshot', () => {
  it('only contains the compact composer feature area', () => {
    const imagePath = fileURLToPath(new URL('../docs/images/recording-pill.png', import.meta.url))
    const image = readFileSync(imagePath)
    const width = image.readUInt32BE(16)
    const height = image.readUInt32BE(20)

    expect(width).toBeLessThan(1000)
    expect(height).toBeLessThan(300)
  })
})
