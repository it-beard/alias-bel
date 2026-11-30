import { pathFor } from '../ornament/motifs.js'

/**
 * Піксельныя малюнкі каляднага рэжыму — тыя самыя матрыцы, што і ў лагатыпаў каманд,
 * толькі каляровыя: літара ў клетцы называе пласт, «.» — пустое месца.
 */

/** Ялінка: g — ігліца, a/b/c — агеньчыкі трох колераў, y — зорка, t — камель. */
export const TREE = [
  '.......y.......',
  '......yyy......',
  '.......y.......',
  '......ggg......',
  '.....ggagg.....',
  '....gbggggg....',
  '.....ggggg.....',
  '....ggggcgg....',
  '...gagggggbg...',
  '....ggggggg....',
  '...ggbgggggg...',
  '..gcggggagggg..',
  '.gggggcgggggbg.',
  '......ttt......',
  '......ttt......',
]

/** Калядная каза: x — поўсць, r — чырвоная стужка са званочкам. */
export const GOAT = [
  '...........xxxx.......',
  '..........xx..xx......',
  '.........xx....xx.....',
  '.........x.....xxxx...',
  '...............xx.xxx.',
  'x..............xxxxxxx',
  '.x.............xxxxx..',
  '.xxxxxxxxxxxxxxrxx.x..',
  '.xxxxxxxxxxxxxxrxx.x..',
  '.xxxxxxxxxxxxxxxr.....',
  '.xxxxxxxxxxxxxxxx.....',
  '..xxxxxxxxxxxxxx......',
  '..xx.xx.....xx.xx.....',
  '..xx.xx.....xx.xx.....',
  '..x...x.....x...x.....',
  '..x...x.....x...x.....',
]

/** Звяно гірлянды: дрот правісае да патрона, на якім вісіць лямпачка. */
export const GARLAND_WIRE = [
  'XX.........XX',
  '..XX.....XX..',
  '....XXXXX....',
  '......X......',
]

/** Лямпачка — ромб, знак гульні. */
export const GARLAND_LAMP = [
  '..X..',
  '.XXX.',
  'XXXXX',
  '.XXX.',
  '..X..',
]

/** Арэол вакол лямпачкі: той самы ромб, на клетку большы. */
export const GARLAND_HALO = [
  '...X...',
  '..XXX..',
  '.XXXXX.',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
]

/** SVG-шлях аднаго пласта: клеткі з любой з літар `marks`. */
export function layerPath(rows, marks, scale = 1) {
  return pathFor(
    rows.map((row) => [...row].map((cell) => (marks.includes(cell) ? 'X' : '.')).join('')),
    scale,
  )
}
