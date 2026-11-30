import { useEffect, useState } from 'react'
import ScoreBoard from './ScoreBoard.jsx'
import ShareSheet from './ShareSheet.jsx'
import { Motif } from './Ornament.jsx'
import { sounds, vibrate } from '../game/feedback.js'
import { finishSummary } from '../game/finish.js'
import { useT } from '../i18n/script.js'
import { useXmas } from '../xmas/context.js'
import { Forest } from '../xmas/XmasTree.jsx'

export default function FinishScreen({ state, dispatch }) {
  const t = useT()
  const [shareOpen, setShareOpen] = useState(false)
  const { sorted, best, draw, eyebrow, title, score } = finishSummary(state)
  const { sound, vibration } = state.settings
  const { active: festive, celebrate } = useXmas()

  useEffect(() => {
    if (sound) sounds.win()
    if (vibration) vibrate([100, 60, 100, 60, 250])
  }, [sound, vibration])

  // у калядны рэжым перамогу сустракае снежны салют
  useEffect(() => {
    celebrate()
  }, [celebrate])

  return (
    <div className="screen screen--scroll" style={{ '--team': best.color }}>
      <div className="finish">
        {!draw && <Motif name={best.motif} size={64} className="finish__motif" />}
        <p className="finish__eyebrow">{t(eyebrow)}</p>
        <h2 className="finish__team">{t(title)}</h2>
        <p className="finish__score">{t(score)}</p>
        <button type="button" className="pillbtn finish__share" onClick={() => setShareOpen(true)}>
          <svg className="pillbtn__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M8.7 10.6 15.3 6.9M8.7 13.4l6.6 3.7" />
            <circle cx="18" cy="5.5" r="2.6" />
            <circle cx="6" cy="12" r="2.6" />
            <circle cx="18" cy="18.5" r="2.6" />
          </svg>
          {t('Падзяліцца вынікам')}
        </button>
      </div>

      <section className="panel">
        <h2 className="panel__title">{t('Выніковая табліца')}</h2>
        <ScoreBoard teams={sorted} activeIndex={-1} target={state.settings.targetScore} />
      </section>

      {festive && <Forest />}

      <div className="actions actions--sticky">
        <button type="button" className="btn btn--ghost" onClick={() => dispatch({ type: 'toSetup' })}>
          {t('Налады')}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => dispatch({ type: 'startGame' })}>
          {t('Яшчэ раз')}
        </button>
      </div>

      {shareOpen && <ShareSheet state={state} onClose={() => setShareOpen(false)} />}
    </div>
  )
}
