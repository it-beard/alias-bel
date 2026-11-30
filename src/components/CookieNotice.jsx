import { useT } from '../i18n/script.js'

/**
 * Просьба пра згоду на кукі Google Analytics — блок на стартавым экране, гульню не засланяе.
 * Кнопкі аднолькавыя: адмовіцца мусіць быць гэтак жа проста, як дазволіць.
 */
export default function CookieNotice({ onDecide }) {
  const t = useT()
  return (
    <section className="panel cookie" aria-labelledby="cookie-title">
      <h2 className="panel__title" id="cookie-title">
        {t('Кукі для статыстыкі')}
      </h2>
      <p className="cookie__text">
        {t('Каб ведаць, колькі людзей гуляе, мы карыстаемся Google Analytics — ён захоўвае кукі ў вашым браўзеры. Без вашай згоды яны не ставяцца, а гульня працуе гэтаксама. Змяніць выбар можна ў наладах.')}
      </p>
      <div className="cookie__actions">
        <button type="button" className="btn btn--ghost btn--compact" onClick={() => onDecide('denied')}>
          {t('Адмовіцца')}
        </button>
        <button type="button" className="btn btn--ghost btn--compact" onClick={() => onDecide('granted')}>
          {t('Дазволіць')}
        </button>
      </div>
    </section>
  )
}
