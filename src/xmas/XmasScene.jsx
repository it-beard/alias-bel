import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sounds, vibrate } from '../game/feedback.js'
import { useXmasSeason } from '../hooks/useXmasSeason.js'
import { XmasContext } from './context.js'
import Garland from './Garland.jsx'
import Goat from './Goat.jsx'
import Snow from './Snow.jsx'

/** Кожны трэці звон ялінкі кліча калядную казу. */
export const GOAT_EVERY = 3
/** Колькі сыплецца завіруха і колькі каза бяжыць праз экран, мс (як у анімацый у xmas.css). */
export const STORM_MS = 6500
export const GOAT_MS = 7000

/**
 * Калядны рэжым вакол экранаў гульні: зверху гірлянда, паверх — снег.
 * Па-за сезонам (гл. src/xmas/season.js) нічога не малюе і нічога не мяняе.
 */
export default function XmasScene({ sound, vibration, children }) {
  const { active, greeting } = useXmasSeason()
  // нумар завірухі і нумар казы: новы нумар запускае анімацыю нанова, 0 — нічога няма
  const [storm, setStorm] = useState(0)
  const [goat, setGoat] = useState(0)
  const rings = useRef(0)

  // па гэтым атрыбуце xmas.css саступае месца гірляндзе
  useEffect(() => {
    if (!active) return
    const root = document.documentElement
    root.setAttribute('data-season', 'xmas')
    return () => root.removeAttribute('data-season')
  }, [active])

  useEffect(() => {
    if (!storm) return
    const id = setTimeout(() => setStorm(0), STORM_MS)
    return () => clearTimeout(id)
  }, [storm])

  useEffect(() => {
    if (!goat) return
    const id = setTimeout(() => setGoat(0), GOAT_MS)
    return () => clearTimeout(id)
  }, [goat])

  const celebrate = useCallback(() => setStorm((n) => n + 1), [])

  const ringTree = useCallback(() => {
    if (sound) sounds.carol()
    if (vibration) vibrate(30)
    setStorm((n) => n + 1)
    rings.current += 1
    if (rings.current % GOAT_EVERY === 0) setGoat((n) => n + 1)
  }, [sound, vibration])

  const tapGarland = useCallback(() => {
    if (vibration) vibrate(30)
  }, [vibration])

  const xmas = useMemo(() => ({ active, greeting, ringTree, celebrate }), [active, greeting, ringTree, celebrate])

  return (
    <XmasContext.Provider value={xmas}>
      {active && <Garland onTap={tapGarland} />}
      {children}
      {active && <Snow storm={storm} />}
      {active && goat > 0 && <Goat key={goat} />}
    </XmasContext.Provider>
  )
}
