import { afterEach, describe, expect, it } from 'vitest'
import { greetingFor, inXmasSeason, xmasOverride, xmasState } from './season.js'

// месяцы ў Date лічацца з нуля: 11 — снежань, 0 — студзень
const day = (year, month, date, ...time) => new Date(year, month, date, ...time)
const JULY = day(2026, 6, 10)
const DECEMBER = day(2026, 11, 10)

describe('калядны сезон', () => {
  it('пачынаецца 1 снежня і доўжыцца да 15 студзеня ўключна', () => {
    expect(inXmasSeason(day(2026, 10, 30, 23, 59, 59))).toBe(false)
    expect(inXmasSeason(day(2026, 11, 1, 0, 0, 0))).toBe(true)
    expect(inXmasSeason(day(2026, 11, 31, 23, 59))).toBe(true)
    expect(inXmasSeason(day(2027, 0, 1))).toBe(true)
    expect(inXmasSeason(day(2027, 0, 15, 23, 59, 59))).toBe(true)
    expect(inXmasSeason(day(2027, 0, 16, 0, 0, 0))).toBe(false)
    expect(inXmasSeason(JULY)).toBe(false)
  })

  it('без аргумента бярэ сённяшнюю дату', () => {
    expect(inXmasSeason()).toBe(inXmasSeason(new Date()))
  })

  it('вітае на Каляды, Новы год і Шчодры вечар, а ў звычайныя дні маўчыць', () => {
    expect(greetingFor(day(2026, 11, 24))).toBe('З Калядамі!')
    expect(greetingFor(day(2026, 11, 25))).toBe('З Калядамі!')
    expect(greetingFor(day(2026, 11, 31))).toBe('З Новым годам!')
    expect(greetingFor(day(2027, 0, 1))).toBe('З Новым годам!')
    expect(greetingFor(day(2027, 0, 7))).toBe('З Калядамі!')
    expect(greetingFor(day(2027, 0, 13))).toBe('Шчодрага вечара!')
    expect(greetingFor(DECEMBER)).toBeNull()
    expect(greetingFor(day(2027, 0, 15))).toBeNull()
  })
})

describe('параметр ?xmas', () => {
  it('без параметра нічога не навязвае', () => {
    expect(xmasOverride('', JULY)).toBeNull()
    expect(xmasOverride('?level=hard', JULY)).toBeNull()
  })

  it('уключае рэжым прымусова — з любым значэннем і зусім без яго', () => {
    for (const search of ['?xmas=1', '?xmas', '?xmas=', '?xmas=true', '?foo=bar&xmas=1', '?xmas=так']) {
      expect(xmasOverride(search, JULY), search).toEqual({ active: true, date: JULY })
    }
  })

  it('выключае рэжым нават у сезон', () => {
    for (const search of ['?xmas=0', '?xmas=off', '?xmas=false', '?xmas=NO']) {
      expect(xmasOverride(search, DECEMBER), search).toEqual({ active: false, date: DECEMBER })
    }
  })

  it('з датай «дзень.месяц» уключае рэжым і падмяняе сённяшні дзень', () => {
    expect(xmasOverride('?xmas=25.12', JULY)).toEqual({ active: true, date: day(2026, 11, 25) })
    expect(xmasOverride('?xmas=7.1', JULY)).toEqual({ active: true, date: day(2026, 0, 7) })
    expect(xmasOverride('?xmas=07.01', JULY)).toEqual({ active: true, date: day(2026, 0, 7) })
  })

  it('немагчымую дату ігнаруе, але рэжым усё адно ўключае', () => {
    for (const search of ['?xmas=31.02', '?xmas=0.12', '?xmas=25.13', '?xmas=25.12.2026']) {
      expect(xmasOverride(search, JULY), search).toEqual({ active: true, date: JULY })
    }
  })
})

describe('xmasState', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('без параметра ўсё вырашае дата', () => {
    expect(xmasState('', JULY)).toEqual({ active: false, greeting: null })
    expect(xmasState('', DECEMBER)).toEqual({ active: true, greeting: null })
    expect(xmasState('', day(2026, 11, 25))).toEqual({ active: true, greeting: 'З Калядамі!' })
  })

  it('параметр мацнейшы за дату', () => {
    expect(xmasState('?xmas=1', JULY)).toEqual({ active: true, greeting: null })
    expect(xmasState('?xmas=0', day(2026, 11, 25))).toEqual({ active: false, greeting: null })
  })

  it('віншаванне бярэцца з даты ў параметры', () => {
    expect(xmasState('?xmas=31.12', JULY)).toEqual({ active: true, greeting: 'З Новым годам!' })
    // сёння свята, але ў параметры — звычайны дзень
    expect(xmasState('?xmas=10.12', day(2026, 11, 25))).toEqual({ active: true, greeting: null })
  })

  it('па змаўчанні чытае адрас старонкі', () => {
    window.history.replaceState(null, '', '/?xmas=1.1')
    expect(xmasState()).toEqual({ active: true, greeting: 'З Новым годам!' })
    window.history.replaceState(null, '', '/?xmas=0')
    expect(xmasState()).toEqual({ active: false, greeting: null })
  })
})
