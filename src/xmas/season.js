/**
 * Калядны рэжым: гірлянда, ялінкі, снег і пасхалкі.
 * Уключаецца сам з 1 снежня да 15 студзеня ўключна — па гадзінніку прылады.
 */

/** Параметр адраса, якім рэжым уключаецца прымусова: ?xmas=1. */
export const XMAS_PARAM = 'xmas'

const OFF_VALUES = ['0', 'off', 'false', 'no']

/** Святочныя дні («месяц-дзень»), калі падзагаловак гульні вітае гасцей. */
const GREETINGS = {
  '12-24': 'З Калядамі!',
  '12-25': 'З Калядамі!',
  '12-26': 'З Калядамі!',
  '12-31': 'З Новым годам!',
  '1-1': 'З Новым годам!',
  '1-6': 'З Калядамі!',
  '1-7': 'З Калядамі!',
  '1-13': 'Шчодрага вечара!',
  '1-14': 'Шчодрага вечара!',
}

export function inXmasSeason(date = new Date()) {
  const month = date.getMonth()
  return month === 11 || (month === 0 && date.getDate() <= 15)
}

/** Віншаванне на гэты дзень або null, калі дзень звычайны. */
export function greetingFor(date) {
  return GREETINGS[`${date.getMonth() + 1}-${date.getDate()}`] ?? null
}

/** «25.12» → 25 снежня гэтага года; усё іншае — null. */
function parseDay(value, now) {
  const match = /^(\d{1,2})\.(\d{1,2})$/.exec(value)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2]) - 1
  const date = new Date(now.getFullYear(), month, day)
  // 31.02 і падобнае Date ціха пераносіць на іншы месяц — такія значэнні адкідаем
  return date.getMonth() === month && date.getDate() === day ? date : null
}

/**
 * Чытае ?xmas з адраса — каб паглядзець рэжым у любы дзень:
 *   ?xmas=1 (або проста ?xmas) — уключыць;
 *   ?xmas=0 — выключыць нават у сезон;
 *   ?xmas=25.12 — уключыць і лічыць, што сёння 25 снежня: так правяраюцца віншаванні.
 * Без параметра вяртае null — тады ўсё вырашае дата.
 */
export function xmasOverride(search, now = new Date()) {
  const params = new URLSearchParams(search)
  if (!params.has(XMAS_PARAM)) return null
  const value = params.get(XMAS_PARAM).trim().toLowerCase()
  if (OFF_VALUES.includes(value)) return { active: false, date: now }
  return { active: true, date: parseDay(value, now) ?? now }
}

/** Ці дзейнічае калядны рэжым і якое сёння віншаванне. */
export function xmasState(search = typeof window !== 'undefined' ? window.location.search : '', now = new Date()) {
  const forced = xmasOverride(search, now)
  const active = forced ? forced.active : inXmasSeason(now)
  return { active, greeting: active ? greetingFor(forced?.date ?? now) : null }
}
