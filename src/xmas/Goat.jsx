import { size } from '../ornament/motifs.js'
import { useT } from '../i18n/script.js'
import { GOAT, layerPath } from './sprites.js'

/** Памер «пікселя» казы ў CSS-пікселях. */
const UNIT = 3
const { width, height } = size(GOAT)
const WOOL = layerPath(GOAT, ['x'])
const RIBBON = layerPath(GOAT, ['r'])

/**
 * Пасхалка: калядная каза прабягае праз экран. На Каляды каляднікі водзяць «казу»
 * па хатах і спяваюць, што дзе яна пройдзе, там будзе ўраджай.
 */
export default function Goat() {
  const t = useT()
  return (
    <div className="goat" aria-hidden="true">
      <div className="goat__run">
        <svg
          className="goat__sprite"
          viewBox={`0 0 ${width} ${height}`}
          width={width * UNIT}
          height={height * UNIT}
          shapeRendering="crispEdges"
        >
          <path className="goat__wool" d={WOOL} />
          <path className="goat__ribbon" d={RIBBON} />
        </svg>
      </div>
      <p className="goat__say">
        <b>{t('Го-го-го, каза!')}</b>
        {t('Дзе каза ходзіць, там жыта родзіць')}
      </p>
    </div>
  )
}
