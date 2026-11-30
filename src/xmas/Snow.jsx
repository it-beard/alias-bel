/** Колькі сняжынак падае ўвесь час і колькі дадае завіруха. */
export const FLAKES = 22
export const STORM_FLAKES = 36

/** Дэтэрмінаваны генератар: снег аднолькавы пры кожным рэндэры, а кампанент застаецца чыстым. */
function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const round = (value) => Math.round(value * 100) / 100

/** Параметры сняжынак: дзе пачынае, які памер, як доўга падае і куды яе зносіць. */
function makeFlakes(count, seed, { fall, delay }) {
  const random = seeded(seed)
  return Array.from({ length: count }, () => {
    const seconds = fall[0] + random() * (fall[1] - fall[0])
    return {
      '--x': `${round(random() * 100)}%`,
      '--size': `${3 + Math.floor(random() * 4)}px`,
      '--alpha': round(0.45 + random() * 0.5),
      '--drift': `${Math.round(random() * 80 - 40)}px`,
      '--fall': `${round(seconds)}s`,
      '--delay': `${round(delay(random, seconds))}s`,
    }
  })
}

// адмоўная затрымка: снег ужо ідзе, калі старонка адкрылася
const CALM = makeFlakes(FLAKES, 2025, { fall: [9, 19], delay: (random, seconds) => -random() * seconds })
const STORM = makeFlakes(STORM_FLAKES, 1225, { fall: [2.4, 4.6], delay: (random) => random() * 1.8 })

/**
 * Снег па-над экранам: націскі праходзяць скрозь яго. `storm` — нумар завірухі:
 * кожны новы нумар сыпле зверху дадатковую порцыю, 0 — завірухі няма.
 */
export default function Snow({ storm = 0 }) {
  return (
    <div className="snow" aria-hidden="true">
      {CALM.map((style, i) => (
        <span key={i} className="snow__flake" style={style} />
      ))}
      {storm > 0 &&
        STORM.map((style, i) => <span key={`${storm}-${i}`} className="snow__flake snow__flake--storm" style={style} />)}
    </div>
  )
}
