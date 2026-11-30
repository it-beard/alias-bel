import { describe, expect, it } from 'vitest'
import { pathFor } from '../ornament/motifs.js'
import { GARLAND_HALO, GARLAND_LAMP, GARLAND_WIRE, GOAT, TREE, layerPath } from './sprites.js'

const SPRITES = { TREE, GOAT, GARLAND_WIRE, GARLAND_LAMP, GARLAND_HALO }
const count = (rows, marks) => rows.join('').split('').filter((cell) => marks.includes(cell)).length
const squares = (path) => path.split('M').length - 1

describe('калядныя піксельныя малюнкі', () => {
  it('кожная матрыца прамавугольная', () => {
    for (const [name, rows] of Object.entries(SPRITES)) {
      expect(new Set(rows.map((row) => row.length)).size, name).toBe(1)
    }
  })

  it('у матрыцах толькі вядомыя пласты', () => {
    expect(TREE.join('')).toMatch(/^[.gabcyt]+$/)
    expect(GOAT.join('')).toMatch(/^[.xr]+$/)
    for (const rows of [GARLAND_WIRE, GARLAND_LAMP, GARLAND_HALO]) expect(rows.join('')).toMatch(/^[.X]+$/)
  })

  it('ялінка мае зорку, камель і агеньчыкі ўсіх трох колераў', () => {
    for (const mark of ['y', 't', 'a', 'b', 'c']) expect(count(TREE, [mark]), mark).toBeGreaterThan(0)
  })

  it('лямпачка гірлянды і яе арэол — сіметрычныя ромбы', () => {
    for (const rows of [GARLAND_LAMP, GARLAND_HALO]) {
      expect(rows).toHaveLength(rows[0].length)
      expect([...rows].reverse()).toEqual(rows)
      rows.forEach((row) => expect([...row].reverse().join('')).toBe(row))
    }
    expect(GARLAND_HALO).toHaveLength(GARLAND_LAMP.length + 2)
  })

  it('layerPath малюе толькі клеткі названых пластоў', () => {
    expect(squares(layerPath(TREE, ['y']))).toBe(count(TREE, ['y']))
    expect(squares(layerPath(TREE, ['g', 'a', 'b', 'c']))).toBe(count(TREE, ['g', 'a', 'b', 'c']))
    expect(layerPath(TREE, ['x'])).toBe('')
    expect(layerPath(['a.', '.b'], ['b'])).toBe(pathFor(['..', '.X']))
    expect(layerPath(['a.', '.b'], ['b'], 2)).toBe(pathFor(['..', '.X'], 2))
  })
})
