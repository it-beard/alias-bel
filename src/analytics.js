/**
 * Google Analytics і згода на кукі.
 *
 * У ЕС, ЕЭЗ і Вялікабрытаніі кукі для статыстыкі можна ставіць толькі пасля згоды, таму там
 * лічыльнік падключаецца пасля адказу «Дазволіць», а ў астатнім свеце — адразу.
 * Сайт статычны (GitHub Pages) і краіны наведніка не ведае, таму рэгіён вызначаецца па часавым
 * поясе прылады: без запыту ў сетку, і VPN яго не блытае. Калі пояс невядомы або гэта UTC
 * (так робяць браўзеры з абаронай ад сачэння), згода таксама пытаецца.
 */

export const GA_ID = 'G-T2RVFJ69ZM'
export const CONSENT_KEY = 'alias-bel/cookie-consent/v1'
const CONSENT_CHOICES = ['granted', 'denied']

const SCRIPT_ID = 'ga-script'
/** Афіцыйны сцяг Google: пакуль ён true, тэг нічога не шле і кукі не чапае. */
const DISABLE_FLAG = `ga-disable-${GA_ID}`

/** Часавыя паясы краін, дзе на кукі статыстыкі патрэбная згода. */
const CONSENT_ZONES = new Set([
  // ЕС
  'Europe/Vienna', // Аўстрыя
  'Europe/Brussels', // Бельгія
  'Europe/Sofia', // Балгарыя
  'Europe/Zagreb', // Харватыя
  'Asia/Nicosia', 'Asia/Famagusta', 'Europe/Nicosia', // Кіпр
  'Europe/Prague', // Чэхія
  'Europe/Copenhagen', // Данія
  'Europe/Tallinn', // Эстонія
  'Europe/Helsinki', 'Europe/Mariehamn', // Фінляндыя
  'Europe/Paris', 'America/Cayenne', 'America/Guadeloupe', 'America/Martinique', 'America/Marigot', 'Indian/Mayotte', 'Indian/Reunion', // Францыя
  'Europe/Berlin', 'Europe/Busingen', // Германія
  'Europe/Athens', // Грэцыя
  'Europe/Budapest', // Венгрыя
  'Europe/Dublin', // Ірландыя
  'Europe/Rome', // Італія
  'Europe/Riga', // Латвія
  'Europe/Vilnius', // Літва
  'Europe/Luxembourg', // Люксембург
  'Europe/Malta', // Мальта
  'Europe/Amsterdam', // Нідэрланды
  'Europe/Warsaw', // Польшча
  'Europe/Lisbon', 'Atlantic/Azores', 'Atlantic/Madeira', // Партугалія
  'Europe/Bucharest', // Румынія
  'Europe/Bratislava', // Славакія
  'Europe/Ljubljana', // Славенія
  'Europe/Madrid', 'Africa/Ceuta', 'Atlantic/Canary', // Іспанія
  'Europe/Stockholm', // Швецыя
  // ЕЭЗ: тыя самыя правілы
  'Atlantic/Reykjavik', // Ісландыя
  'Europe/Vaduz', // Ліхтэнштэйн
  'Europe/Oslo', 'Arctic/Longyearbyen', // Нарвегія
  // Вялікабрытанія: свой закон з тым самым патрабаваннем
  'Europe/London', 'Europe/Belfast', 'Europe/Jersey', 'Europe/Guernsey', 'Europe/Isle_of_Man', 'Europe/Gibraltar',
])

/** Часавы пояс прылады (IANA) або null, калі браўзер яго не аддае. */
export function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

/** Ці трэба пытаць згоду на кукі: наведнік з ЕС, ЕЭЗ, Вялікабрытаніі або пояс невядомы. */
export function consentRequired(zone = deviceTimeZone()) {
  return !zone || /^(UTC|GMT|Etc\/)/.test(zone) || CONSENT_ZONES.has(zone)
}

/** Захаваны адказ: 'granted', 'denied' або null, калі наведнік яшчэ не выбраў. */
export function loadConsent(storage) {
  try {
    // Доступ да самога localStorage таксама можа кідаць SecurityError.
    if (storage === undefined) storage = globalThis.localStorage
    const value = storage?.getItem(CONSENT_KEY)
    return CONSENT_CHOICES.includes(value) ? value : null
  } catch {
    return null
  }
}

export function saveConsent(choice, storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage
    storage?.setItem(CONSENT_KEY, choice)
    return true
  } catch {
    /* прыватны рэжым браўзера — спытаем яшчэ раз пры наступным наведванні */
    return false
  }
}

/**
 * Падключае Google Analytics; паўторны выклік нічога не дублюе.
 * `consented` — наведнік з рэгіёна, дзе пыталася згода: яна дадзеная толькі на статыстыку,
 * таму рэкламныя сігналы застаюцца забароненымі.
 */
export function startAnalytics({ consented = false, win = globalThis.window } = {}) {
  const doc = win?.document
  if (!doc) return false
  win[DISABLE_FLAG] = false
  if (doc.getElementById(SCRIPT_ID)) return true

  win.dataLayer = win.dataLayer || []
  // gtag.js разбірае менавіта аб’екты arguments — масіў ён праігнаруе
  win.gtag = function gtag() {
    win.dataLayer.push(arguments)
  }
  if (consented) {
    win.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    })
  }
  win.gtag('js', new Date())
  win.gtag('config', GA_ID)

  const script = doc.createElement('script')
  script.id = SCRIPT_ID
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  doc.head.append(script)
  return true
}

/**
 * Спыняе збор: ужо загружаны тэг са старонкі не выгрузіш, таму яму забараняецца слаць даныя,
 * а кукі Google Analytics сціраюцца — і свежыя, і тыя, што засталіся з ранейшых наведванняў.
 */
export function stopAnalytics(win = globalThis.window) {
  const doc = win?.document
  if (!doc) return false
  win[DISABLE_FLAG] = true

  // GA ставіць кукі на найвышэйшы даступны дамен (.itbeard.com), таму сціраем на кожным узроўні.
  const labels = (win.location?.hostname ?? '').split('.')
  const domains = labels.map((_, i) => labels.slice(i).join('.')).filter((domain) => domain.includes('.'))
  const names = doc.cookie
    .split(';')
    .map((pair) => pair.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_'))
  for (const name of names) {
    doc.cookie = `${name}=; Max-Age=0; path=/`
    for (const domain of domains) doc.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`
  }
  return true
}
