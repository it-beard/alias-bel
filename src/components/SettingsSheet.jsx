import { SCRIPTS, THEMES } from '../game/constants.js'
import { canVibrate, vibrate } from '../game/feedback.js'
import { useSheetDrag } from '../hooks/useSheetDrag.js'
import { useT } from '../i18n/script.js'
import Segmented from './Segmented.jsx'
import Toggle from './Toggle.jsx'
import Dialog from './Dialog.jsx'

/**
 * Шторка з наладамі, якія мяняюць рэдка: алфавіт, тэма, правілы падліку, падказкі, гук.
 * Там, дзе на кукі статыстыкі пытаецца згода, тут жа яе можна даць або забраць.
 */
export default function SettingsSheet({ settings, onChange, onClose, consent }) {
  const t = useT()
  const dragRef = useSheetDrag(onClose)
  const set = (key) => (value) => onChange(key, value)
  // пробны імпульс адразу паказвае, ці даходзіць вібрацыя да тэлефона
  const setVibration = (value) => {
    if (value) vibrate(60)
    onChange('vibration', value)
  }

  return (
    <Dialog label={t('Налады')} onClose={onClose}>
      <div className="sheet__backdrop" onClick={onClose} />
      <div className="sheet__body" ref={dragRef}>
        <div className="sheet__grip" aria-hidden="true" />
        <h2 className="sheet__title">{t('Налады')}</h2>

        <div className="field">
          <span className="field__label">{t('Алфавіт')}</span>
          <Segmented
            label={t('Алфавіт')}
            options={SCRIPTS.map((s) => ({ value: s.id, label: t(s.label) }))}
            value={settings.script}
            onChange={set('script')}
          />
        </div>
        <div className="field">
          <span className="field__label">{t('Тэма')}</span>
          <Segmented
            label={t('Тэма')}
            options={THEMES.map((th) => ({ value: th.id, label: t(th.label) }))}
            value={settings.theme}
            onChange={set('theme')}
          />
        </div>

        <div className="toggles">
          <Toggle
            label={t('Штраф за пас')}
            hint={t('Прапушчанае слова адымае адно ачко')}
            value={settings.skipPenalty}
            onChange={set('skipPenalty')}
          />
          <Toggle
            label={t('Апошняе слова')}
            hint={t('Пасля сігналу дазваляецца дагуляць слова на экране')}
            value={settings.lastWordRule}
            onChange={set('lastWordRule')}
          />
          {settings.lastWordRule && (
            <Toggle
              label={t('Агульнае апошняе слова')}
              hint={t('Яго адгадваюць усе каманды: ачко таму, хто першы')}
              value={settings.lastWordForAll}
              onChange={set('lastWordForAll')}
            />
          )}
          <Toggle
            label={t('Падказкі да слоў')}
            hint={t('Кнопка «?» паказвае пераклад або тлумачэнне')}
            value={settings.hints}
            onChange={set('hints')}
          />
          <Toggle label={t('Гук')} value={settings.sound} onChange={set('sound')} />
          <Toggle
            label={t('Вібрацыя')}
            hint={t(canVibrate() ? 'Не працуе ў бязгучным рэжыме і пры эканоміі зараду' : 'Гэтая прылада або браўзер не падтрымлівае вібрацыю')}
            value={settings.vibration}
            onChange={setVibration}
          />
          {consent?.required && (
            <Toggle
              label={t('Кукі для статыстыкі')}
              hint={t('Google Analytics лічыць наведванні гульні')}
              value={consent.choice === 'granted'}
              onChange={(allowed) => consent.decide(allowed ? 'granted' : 'denied')}
            />
          )}
        </div>

        <button type="button" className="btn btn--primary" onClick={onClose}>
          {t('Гатова')}
        </button>
      </div>
    </Dialog>
  )
}
