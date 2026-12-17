import { describe, expect, it } from 'vitest'
import { resolveTheme } from './useTheme'

describe('resolveTheme', () => {
  it('honours explicit choices', () => {
    expect(resolveTheme('dark', true)).toBe('dark')
    expect(resolveTheme('light', false)).toBe('light')
  })
  it('follows the system in system mode', () => {
    expect(resolveTheme('system', true)).toBe('light')
    expect(resolveTheme('system', false)).toBe('dark')
  })
})
