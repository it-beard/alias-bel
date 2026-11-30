import { useCallback, useEffect, useState } from 'react'
import { consentRequired, loadConsent, saveConsent, startAnalytics, stopAnalytics } from '../analytics.js'

/**
 * Згода на кукі Google Analytics.
 *
 *   required — наведнік з рэгіёна, дзе згоду трэба пытаць (гл. src/analytics.js);
 *   choice   — 'granted', 'denied' або null, пакуль адказу няма;
 *   decide   — запісвае адказ; яго можна змяніць у наладах.
 *
 * Там, дзе згода не патрэбная, статыстыка падключаецца адразу. Дзе патрэбная — толькі пасля
 * «Дазволіць»; пакуль адказу няма, тэг Google не грузіцца зусім.
 */
export function useCookieConsent() {
  const [required] = useState(() => consentRequired())
  const [choice, setChoice] = useState(() => loadConsent())

  useEffect(() => {
    if (!required) startAnalytics()
    else if (choice === 'granted') startAnalytics({ consented: true })
    else if (choice === 'denied') stopAnalytics()
  }, [required, choice])

  const decide = useCallback((value) => {
    saveConsent(value)
    setChoice(value)
  }, [])

  return { required, choice, decide }
}
