import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCookieConsent } from './useCookieConsent.js'
import { CONSENT_KEY, startAnalytics, stopAnalytics } from '../analytics.js'
import { inTimeZone } from '../test/timezone.js'

vi.mock('../analytics.js', async (importOriginal) => ({
  ...(await importOriginal()),
  startAnalytics: vi.fn(),
  stopAnalytics: vi.fn(),
}))

describe('useCookieConsent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('па-за ЕС згода не пытаецца — статыстыка падключаецца адразу', () => {
    const { result } = renderHook(() => useCookieConsent())
    expect(result.current.required).toBe(false)
    expect(result.current.choice).toBeNull()
    expect(startAnalytics).toHaveBeenCalledTimes(1)
    expect(startAnalytics).toHaveBeenCalledWith()
    expect(stopAnalytics).not.toHaveBeenCalled()
  })

  it('у ЕС без адказу нічога не падключаецца', () => {
    inTimeZone('Europe/Warsaw')
    const { result } = renderHook(() => useCookieConsent())
    expect(result.current.required).toBe(true)
    expect(result.current.choice).toBeNull()
    expect(startAnalytics).not.toHaveBeenCalled()
    expect(stopAnalytics).not.toHaveBeenCalled()
  })

  it('«Дазволіць» запамінаецца і падключае статыстыку, «Адмовіцца» — спыняе', () => {
    inTimeZone('Europe/Vilnius')
    const { result } = renderHook(() => useCookieConsent())

    act(() => result.current.decide('granted'))
    expect(result.current.choice).toBe('granted')
    expect(localStorage.getItem(CONSENT_KEY)).toBe('granted')
    expect(startAnalytics).toHaveBeenCalledTimes(1)
    expect(startAnalytics).toHaveBeenCalledWith({ consented: true })

    act(() => result.current.decide('denied'))
    expect(result.current.choice).toBe('denied')
    expect(localStorage.getItem(CONSENT_KEY)).toBe('denied')
    expect(stopAnalytics).toHaveBeenCalledTimes(1)
    expect(startAnalytics).toHaveBeenCalledTimes(1)
  })

  it('захаваная згода дзейнічае з першага кадра', () => {
    inTimeZone('Europe/Berlin')
    localStorage.setItem(CONSENT_KEY, 'granted')
    const { result } = renderHook(() => useCookieConsent())
    expect(result.current.choice).toBe('granted')
    expect(startAnalytics).toHaveBeenCalledWith({ consented: true })
  })

  it('захаваная адмова: тэг не грузіцца, а старыя кукі сціраюцца', () => {
    inTimeZone('Europe/Berlin')
    localStorage.setItem(CONSENT_KEY, 'denied')
    const { result } = renderHook(() => useCookieConsent())
    expect(result.current.choice).toBe('denied')
    expect(startAnalytics).not.toHaveBeenCalled()
    expect(stopAnalytics).toHaveBeenCalledTimes(1)
  })

  it('па-за ЕС захаваны адказ нічога не мяняе', () => {
    localStorage.setItem(CONSENT_KEY, 'denied')
    renderHook(() => useCookieConsent())
    expect(startAnalytics).toHaveBeenCalledWith()
    expect(stopAnalytics).not.toHaveBeenCalled()
  })
})
