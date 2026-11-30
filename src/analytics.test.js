import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONSENT_KEY, GA_ID, consentRequired, deviceTimeZone, loadConsent, saveConsent, startAnalytics, stopAnalytics } from './analytics.js'
import { inTimeZone } from './test/timezone.js'

const DISABLE_FLAG = `ga-disable-${GA_ID}`
const gaScripts = () => [...document.head.querySelectorAll('script[src*="googletagmanager.com"]')]
const commands = (win = window) => win.dataLayer.map((args) => [...args])
const cookieNames = () => document.cookie.split(';').map((pair) => pair.split('=')[0].trim()).filter(Boolean)

afterEach(() => {
  gaScripts().forEach((script) => script.remove())
  delete window.dataLayer
  delete window.gtag
  delete window[DISABLE_FLAG]
  for (const name of cookieNames()) document.cookie = `${name}=; Max-Age=0; path=/`
})

describe('рэгіён наведніка', () => {
  it.each(['Europe/Warsaw', 'Europe/Vilnius', 'Europe/Berlin', 'Europe/Riga', 'Atlantic/Canary', 'Asia/Nicosia', 'Europe/Oslo', 'Atlantic/Reykjavik', 'Europe/London'])(
    '%s — згода патрэбная',
    (zone) => {
      expect(consentRequired(zone)).toBe(true)
    },
  )

  it.each(['Europe/Minsk', 'Europe/Kyiv', 'Europe/Moscow', 'Europe/Zurich', 'Europe/Istanbul', 'Asia/Tbilisi', 'America/New_York', 'Asia/Tokyo'])(
    '%s — згода не патрэбная',
    (zone) => {
      expect(consentRequired(zone)).toBe(false)
    },
  )

  it.each([null, '', 'UTC', 'GMT', 'Etc/UTC', 'Etc/GMT+3'])('невядомы пояс (%s) — пытаемся на ўсякі выпадак', (zone) => {
    expect(consentRequired(zone)).toBe(true)
  })

  it('без аргумента бярэ пояс прылады', () => {
    expect(deviceTimeZone()).toBe('Europe/Minsk') // зададзены для тэстаў у vite.config.js
    expect(consentRequired()).toBe(false)
    inTimeZone('Europe/Warsaw')
    expect(deviceTimeZone()).toBe('Europe/Warsaw')
    expect(consentRequired()).toBe(true)
  })

  it('калі браўзер не аддае пояс, ён лічыцца невядомым', () => {
    inTimeZone(undefined)
    expect(deviceTimeZone()).toBeNull()
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
      throw new Error('no Intl')
    })
    expect(deviceTimeZone()).toBeNull()
    expect(consentRequired()).toBe(true)
  })
})

describe('захаваны адказ пра кукі', () => {
  it('пакуль адказу няма — null; захоўваецца і чытаецца з localStorage', () => {
    expect(loadConsent()).toBeNull()
    expect(saveConsent('granted')).toBe(true)
    expect(localStorage.getItem(CONSENT_KEY)).toBe('granted')
    expect(loadConsent()).toBe('granted')
    saveConsent('denied')
    expect(loadConsent()).toBe('denied')
  })

  it('пабочнае значэнне не лічыцца адказам', () => {
    localStorage.setItem(CONSENT_KEY, 'yes')
    expect(loadConsent()).toBeNull()
  })

  it('працуе са сваім сховішчам і без сховішча', () => {
    const map = new Map()
    const storage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }
    saveConsent('denied', storage)
    expect(loadConsent(storage)).toBe('denied')
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull()
    expect(loadConsent(null)).toBeNull()
    expect(saveConsent('granted', null)).toBe(true)
  })

  it('не падае, калі сховішча недаступнае', () => {
    const broken = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(loadConsent(broken)).toBeNull()
    expect(saveConsent('granted', broken)).toBe(false)
  })
})

describe('падключэнне Google Analytics', () => {
  it('дадае тэг у <head> і ставіць у чаргу js і config', () => {
    expect(gaScripts()).toHaveLength(0)
    expect(startAnalytics()).toBe(true)
    const [script] = gaScripts()
    expect(script.src).toBe(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`)
    expect(script.async).toBe(true)
    expect(commands().map(([name]) => name)).toEqual(['js', 'config'])
    expect(commands()[1]).toEqual(['config', GA_ID])
    // gtag.js разбірае толькі аб’екты arguments
    expect(Array.isArray(window.dataLayer[0])).toBe(false)
    expect(window[DISABLE_FLAG]).toBe(false)
  })

  it('паўторны выклік нічога не дублюе', () => {
    startAnalytics()
    startAnalytics()
    expect(gaScripts()).toHaveLength(1)
    expect(commands()).toHaveLength(2)
  })

  it('пасля згоды дазваляе толькі статыстыку — рэкламныя сігналы забароненыя', () => {
    startAnalytics({ consented: true })
    expect(commands()[0]).toEqual([
      'consent',
      'default',
      { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' },
    ])
    expect(commands().map(([name]) => name)).toEqual(['consent', 'js', 'config'])
  })

  it('не губляе каманды, якія ўжо стаяць у чарзе', () => {
    window.dataLayer = [{ event: 'early' }]
    startAnalytics()
    expect(window.dataLayer).toHaveLength(3)
    expect(window.dataLayer[0]).toEqual({ event: 'early' })
  })

  it('без дакумента нічога не робіць', () => {
    expect(startAnalytics({ win: {} })).toBe(false)
    expect(startAnalytics({ win: null })).toBe(false)
    expect(stopAnalytics({})).toBe(false)
    expect(stopAnalytics(null)).toBe(false)
  })
})

describe('адмова ад статыстыкі', () => {
  it('забараняе тэгу слаць даныя і сцірае кукі Google Analytics, не чапаючы астатніх', () => {
    document.cookie = '_ga=GA1.1.1; path=/'
    document.cookie = `_ga_${GA_ID.slice(2)}=GS1.1.2; path=/`
    document.cookie = 'theme=dark; path=/'
    expect(stopAnalytics()).toBe(true)
    expect(window[DISABLE_FLAG]).toBe(true)
    expect(cookieNames()).toEqual(['theme'])
    expect(gaScripts()).toHaveLength(0)
  })

  it('паўторная згода здымае забарону', () => {
    startAnalytics({ consented: true })
    stopAnalytics()
    expect(window[DISABLE_FLAG]).toBe(true)
    startAnalytics({ consented: true })
    expect(window[DISABLE_FLAG]).toBe(false)
    expect(gaScripts()).toHaveLength(1)
  })

  it('сцірае кукі на кожным узроўні дамена, апроч зоны верхняга ўзроўню', () => {
    const written = []
    const win = {
      location: { hostname: 'alias.itbeard.com' },
      document: {
        get cookie() {
          return '_ga=GA1.1.1; _ga_T2RVFJ69ZM=GS1.1.2; _gat=1; theme=dark'
        },
        set cookie(value) {
          written.push(value)
        },
      },
    }
    stopAnalytics(win)
    expect(written).toEqual([
      '_ga=; Max-Age=0; path=/',
      '_ga=; Max-Age=0; path=/; domain=.alias.itbeard.com',
      '_ga=; Max-Age=0; path=/; domain=.itbeard.com',
      '_ga_T2RVFJ69ZM=; Max-Age=0; path=/',
      '_ga_T2RVFJ69ZM=; Max-Age=0; path=/; domain=.alias.itbeard.com',
      '_ga_T2RVFJ69ZM=; Max-Age=0; path=/; domain=.itbeard.com',
    ])
  })

  it('без адраса старонкі сцірае кукі толькі для бягучага хоста', () => {
    const written = []
    const win = {
      document: {
        get cookie() {
          return '_ga=GA1.1.1'
        },
        set cookie(value) {
          written.push(value)
        },
      },
    }
    stopAnalytics(win)
    expect(written).toEqual(['_ga=; Max-Age=0; path=/'])
  })
})
