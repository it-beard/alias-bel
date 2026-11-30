import { useState } from 'react'
import { pathFor, size } from '../ornament/motifs.js'
import { GARLAND_HALO, GARLAND_LAMP, GARLAND_WIRE } from './sprites.js'

/** Памер «пікселя» гірлянды ў CSS-пікселях. */
const UNIT = 2
/** Лямпачкі чатырох колераў ідуць па чарзе. */
const LAMPS = ['a', 'b', 'c', 'd']
/** Рэжымы мігцення, як у пульта сапраўднай гірлянды: па чарзе, хваля, плаўна, гараць усе. */
export const GARLAND_MODES = 4

const STEP = size(GARLAND_WIRE).width * UNIT
const WIRE_HEIGHT = size(GARLAND_WIRE).height * UNIT
const HEIGHT = WIRE_HEIGHT + (size(GARLAND_HALO).height - 1) * UNIT
const WIRE = pathFor(GARLAND_WIRE, UNIT)
const LAMP = pathFor(GARLAND_LAMP, UNIT)
const HALO = pathFor(GARLAND_HALO, UNIT)
const center = (rows) => (STEP - size(rows).width * UNIT) / 2

/**
 * Гірлянда ўздоўж верхняга краю: дрот і лямпачкі — узоры, што паўтараюцца на ўсю шырыню акна.
 * Кожны колер — асобны слой, таму міргаюць яны незалежна. Пасхалка: націск мяняе рэжым мігцення.
 */
export default function Garland({ onTap }) {
  const [mode, setMode] = useState(0)
  const nextMode = () => {
    setMode((current) => (current + 1) % GARLAND_MODES)
    onTap?.()
  }

  return (
    <div className="garland" data-mode={mode} aria-hidden="true" onClick={nextMode}>
      <svg className="garland__svg" width="100%" height={HEIGHT} shapeRendering="crispEdges" focusable="false">
        <defs>
          <pattern id="garland-wire" x="50%" width={STEP} height={HEIGHT} patternUnits="userSpaceOnUse">
            <path className="garland__wire" d={WIRE} />
          </pattern>
          {LAMPS.map((lamp, i) => (
            <pattern key={lamp} id={`garland-${lamp}`} x="50%" width={STEP * LAMPS.length} height={HEIGHT} patternUnits="userSpaceOnUse">
              <g className={`garland__lamp garland__lamp--${lamp}`} transform={`translate(${i * STEP} ${WIRE_HEIGHT - UNIT})`}>
                <path d={HALO} transform={`translate(${center(GARLAND_HALO)} 0)`} opacity="0.28" />
                <path d={LAMP} transform={`translate(${center(GARLAND_LAMP)} ${UNIT})`} />
              </g>
            </pattern>
          ))}
        </defs>
        <rect width="100%" height={HEIGHT} fill="url(#garland-wire)" />
        {LAMPS.map((lamp) => (
          <rect key={lamp} className={`garland__lamps garland__lamps--${lamp}`} width="100%" height={HEIGHT} fill={`url(#garland-${lamp})`} />
        ))}
      </svg>
    </div>
  )
}
