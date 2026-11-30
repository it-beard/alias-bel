import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useXmasSeason } from './useXmasSeason.js'

const comeBack = (state = 'visible') => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

describe('useXmasSeason', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
  })
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('па-за сезонам рэжым выключаны, у сезон — уключаны', () => {
    vi.setSystemTime(new Date(2026, 8, 15))
    expect(renderHook(() => useXmasSeason()).result.current).toEqual({ active: false, greeting: null })
    vi.setSystemTime(new Date(2026, 11, 25))
    expect(renderHook(() => useXmasSeason()).result.current).toEqual({ active: true, greeting: 'З Калядамі!' })
  })

  it('параметр ?xmas=1 уключае рэжым у любы дзень', () => {
    vi.setSystemTime(new Date(2026, 8, 15))
    window.history.replaceState(null, '', '/?xmas=1')
    expect(renderHook(() => useXmasSeason()).result.current.active).toBe(true)
  })

  it('пераправярае дату, калі ўкладка зноў робіцца бачнай', () => {
    vi.setSystemTime(new Date(2026, 10, 30, 23, 50))
    const { result } = renderHook(() => useXmasSeason())
    expect(result.current.active).toBe(false)

    // надышло 1 снежня, але ўкладка схаваная — нічога не мяняецца
    vi.setSystemTime(new Date(2026, 11, 1, 0, 10))
    comeBack('hidden')
    expect(result.current.active).toBe(false)

    comeBack()
    expect(result.current).toEqual({ active: true, greeting: null })
  })

  it('калі нічога не змянілася, стан застаецца тым самым аб’ектам', () => {
    vi.setSystemTime(new Date(2026, 11, 10))
    const { result } = renderHook(() => useXmasSeason())
    const before = result.current
    comeBack()
    expect(result.current).toBe(before)
  })

  it('пасля размантавання больш не слухае ўкладку', () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const { unmount } = renderHook(() => useXmasSeason())
    unmount()
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
  })
})
