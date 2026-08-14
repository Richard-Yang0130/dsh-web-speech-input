import { describe, expect, it, vi } from 'vitest'
import { apply, inject } from '../src/client.tsx'

describe('web speech client plugin', () => {
  it('waits for the existing right input slot before registering its control', () => {
    const register = vi.fn()
    const injectSlot = vi.fn((_name: string, callback: () => unknown) => callback())
    const ctx = { slots: { inject: injectSlot, register } }

    apply(ctx as never)

    expect(inject).toEqual(['slots'])
    expect(injectSlot).toHaveBeenCalledWith('conversation.input.right', expect.any(Function))
    expect(register).toHaveBeenCalledWith(expect.objectContaining({
      name: 'conversation.input.right',
      id: 'web-speech-input',
      order: 10,
    }), expect.any(Function))
  })
})
