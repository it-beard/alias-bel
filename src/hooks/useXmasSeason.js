import { useEffect, useState } from 'react'
import { xmasState } from '../xmas/season.js'

/**
 * Калядны рэжым для бягучага дня: { active, greeting } (гл. src/xmas/season.js).
 * Гульня на хатнім экране можа жыць у памяці тыднямі, таму дата пераправяраецца
 * кожны раз, калі ўкладка зноў робіцца бачнай.
 */
export function useXmasSeason() {
  const [season, setSeason] = useState(() => xmasState())

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      const next = xmasState()
      setSeason((prev) => (prev.active === next.active && prev.greeting === next.greeting ? prev : next))
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  return season
}
