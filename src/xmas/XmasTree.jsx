import { useState } from 'react'
import { size } from '../ornament/motifs.js'
import { useT } from '../i18n/script.js'
import { Motif } from '../components/Ornament.jsx'
import { useXmas } from './context.js'
import { TREE, layerPath } from './sprites.js'

const LIGHTS = ['a', 'b', 'c']
/** Сняжынкі-матывы 9×9 клетак: памер кратны дзевяці, каб «крыжыкі» выйшлі роўныя. */
const FLAKE = 18
const { width: TREE_W, height: TREE_H } = size(TREE)
// ігліца ляжыць і пад агеньчыкамі: калі агеньчык гасне, на яго месцы застаецца ялінка, а не дзірка
const NEEDLES = layerPath(TREE, ['g', ...LIGHTS])
const STAR = layerPath(TREE, ['y'])
const TRUNK = layerPath(TREE, ['t'])
const LIGHT_PATHS = LIGHTS.map((light) => [light, layerPath(TREE, [light])])

/** Піксельная ялінка з агеньчыкамі і зоркай. */
export function XmasTree({ size: px = 30, className = '' }) {
  return (
    <svg
      className={`xtree ${className}`.trim()}
      viewBox={`0 0 ${TREE_W} ${TREE_H}`}
      width={px}
      height={(px * TREE_H) / TREE_W}
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path className="xtree__trunk" d={TRUNK} />
      <path className="xtree__needles" d={NEEDLES} />
      <path className="xtree__star" d={STAR} />
      {LIGHT_PATHS.map(([light, d]) => (
        <path key={light} className={`xtree__light xtree__light--${light}`} d={d} />
      ))}
    </svg>
  )
}

/** Ялінка ў шапцы на месцы знака гульні. Пасхалка: націск трасе яе і грае перазвон. */
export function TreeButton() {
  const t = useT()
  const { ringTree } = useXmas()
  const [rings, setRings] = useState(0)
  const ring = () => {
    setRings((count) => count + 1)
    ringTree()
  }

  return (
    <button type="button" className="xtree-btn" onClick={ring} aria-label={t('Калядная ялінка')}>
      {/* новы key перазапускае анімацыю пры кожным націску */}
      <XmasTree key={rings} size={30} className={rings > 0 ? 'is-ringing' : ''} />
    </button>
  )
}

/** Стужка з ялінак і сняжынак — як узор на ручніку. */
export function Forest() {
  return (
    <div className="forest" aria-hidden="true">
      <Motif name="sun" size={FLAKE} className="forest__flake" />
      <XmasTree size={30} />
      <Motif name="star" size={FLAKE} className="forest__flake" />
      <XmasTree size={45} />
      <Motif name="star" size={FLAKE} className="forest__flake" />
      <XmasTree size={30} />
      <Motif name="sun" size={FLAKE} className="forest__flake" />
    </div>
  )
}
