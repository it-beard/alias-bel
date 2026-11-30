import { vi } from 'vitest'

/** Падмяняе часавы пояс прылады — ад яго залежыць, ці пытаецца згода на кукі. */
export function inTimeZone(zone) {
  return vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: zone })
}
