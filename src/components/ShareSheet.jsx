import { useEffect, useMemo, useRef, useState } from 'react'
import { APP_NAME, SITE_HOST } from '../game/constants.js'
import { finishSummary } from '../game/finish.js'
import { useSheetDrag } from '../hooks/useSheetDrag.js'
import { useScript, useT } from '../i18n/script.js'
import { SHARE_FILE_NAME, canShareFiles, loadPhoto, renderShareCard } from '../share/shareCard.js'
import Dialog from './Dialog.jsx'

/** Колер карткі пры нічыёй — чырвань гульні, а не колер адной з каманд. */
const DRAW_COLOR = '#cf2033'

const PROBLEMS = {
  photo: 'Не атрымалася адкрыць гэтае фота — паспрабуйце іншае.',
  card: 'Не атрымалася стварыць выяву. Паспрабуйце яшчэ раз.',
  share: 'Падзяліцца не выйшла — захавайце выяву і дадайце яе самі.',
}

/**
 * Шторка «Падзяліцца вынікам»: на выбранае фота кладзецца вынік гульні і адрас сайта,
 * гатовую выяву можна захаваць або аддаць у сістэмнае меню «Падзяліцца».
 * Фота апрацоўваецца на прыладзе і нікуды не загружаецца.
 */
export default function ShareSheet({ state, onClose }) {
  const t = useT()
  const script = useScript()
  const dragRef = useSheetDrag(onClose)
  const [photo, setPhoto] = useState(null)
  const [output, setOutput] = useState(null)
  const [problem, setProblem] = useState(null)
  const [shareable] = useState(() => canShareFiles())
  const alive = useRef(true)
  const held = useRef({ photo: null, url: null })

  const card = useMemo(() => {
    const { sorted, best, draw, solo, eyebrow, title, score } = finishSummary(state)
    return {
      brand: `${APP_NAME[script] ?? APP_NAME.cyr} ${t('па-беларуску')}`,
      url: SITE_HOST,
      eyebrow: t(eyebrow),
      title: t(title),
      subtitle: t(score),
      color: draw ? DRAW_COLOR : best.color,
      motif: draw ? null : best.motif,
      rows: solo ? [] : sorted.map((team) => ({ name: t(team.name), score: team.score, color: team.color, motif: team.motif })),
    }
  }, [state, script, t])

  // blob-адрасы жывуць, пакуль іх не адпусціць: чысцім за сабой, калі шторка зачыняецца
  useEffect(() => {
    const resources = held.current
    alive.current = true
    return () => {
      alive.current = false
      resources.photo?.release()
      if (resources.url) URL.revokeObjectURL(resources.url)
      resources.photo = null
      resources.url = null
    }
  }, [])

  useEffect(() => {
    let stale = false
    renderShareCard({ ...card, photo: photo?.image })
      .then((blob) => {
        if (stale) return
        if (held.current.url) URL.revokeObjectURL(held.current.url)
        const url = URL.createObjectURL(blob)
        held.current.url = url
        setOutput({ url, file: new File([blob], SHARE_FILE_NAME, { type: blob.type }) })
      })
      .catch(() => {
        if (!stale) setProblem('card')
      })
    return () => {
      stale = true
    }
  }, [card, photo])

  const pick = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = '' // каб тое самае фота можна было выбраць яшчэ раз
    if (!file) return
    try {
      const next = await loadPhoto(file)
      if (!alive.current) {
        next.release()
        return
      }
      held.current.photo?.release()
      held.current.photo = next
      setPhoto(next)
      setProblem(null)
    } catch {
      if (alive.current) setProblem('photo')
    }
  }

  const share = async () => {
    try {
      // толькі файл: з тэкстам або спасылкай частка праграм губляе саму выяву
      await navigator.share({ files: [output.file] })
      setProblem(null)
    } catch (error) {
      // AbortError — меню закрылі без выбару, гэта не памылка
      if (error?.name !== 'AbortError' && alive.current) setProblem('share')
    }
  }

  const hint = problem
    ? PROBLEMS[problem]
    : photo
      ? 'Не захоўваецца? Утрымлівайце палец на выяве.'
      : 'Дадайце вертыкальнае фота — вынік гульні ляжа паверх яго.'

  return (
    <Dialog label={t('Падзяліцца вынікам')} onClose={onClose}>
      <div className="sheet__backdrop" onClick={onClose} />
      <div className="sheet__body" ref={dragRef}>
        <div className="sheet__grip" aria-hidden="true" />
        <div className="sheet__head">
          <h2 className="sheet__title">{t('Падзяліцца вынікам')}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label={t('Закрыць')}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {output ? (
          <img className="share__preview" src={output.url} alt={`${card.eyebrow}: ${card.title}, ${card.subtitle}`} />
        ) : (
          <div className="share__preview" aria-hidden="true" />
        )}
        <p className={`hint share__hint${problem ? ' is-problem' : ''}`} role="status">
          {t(hint)}
        </p>

        <label className="btn btn--ghost share__pick">
          <input className="sr-only" type="file" accept="image/*" onChange={pick} />
          {t(photo ? 'Выбраць іншае фота' : 'Выбраць фота')}
        </label>
        <div className="actions">
          {output ? (
            <a className={`btn ${shareable ? 'btn--ghost' : 'btn--primary'}`} href={output.url} download={SHARE_FILE_NAME}>
              {t('Захаваць')}
            </a>
          ) : (
            <button type="button" className={`btn ${shareable ? 'btn--ghost' : 'btn--primary'}`} disabled>
              {t('Захаваць')}
            </button>
          )}
          {shareable && (
            <button type="button" className="btn btn--primary" disabled={!output} onClick={share}>
              {t('Падзяліцца')}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  )
}
