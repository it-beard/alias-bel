import { createContext, useContext } from 'react'

const noop = () => {}

/**
 * Калядны рэжым для экранаў:
 *   active    — ці паказваць ялінкі і астатняе;
 *   greeting  — віншаванне на сёння або null;
 *   ringTree  — націск на ялінку: перазвон, снег, а часам і каза;
 *   celebrate — снежны салют.
 * Па-за <XmasScene> рэжым выключаны, і экраны выглядаюць як звычайна.
 */
export const XmasContext = createContext({ active: false, greeting: null, ringTree: noop, celebrate: noop })

export function useXmas() {
  return useContext(XmasContext)
}
