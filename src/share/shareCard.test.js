import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  SHARE_FILE_NAME,
  canShareFiles,
  coverRect,
  drawShareCard,
  ellipsize,
  loadPhoto,
  renderShareCard,
  wrapLines,
} from './shareCard.js'

/** Шырыня «літары» — 10 пікселяў: так пераносы радкоў лёгка палічыць у галаве. */
const byChars = (text) => text.length * 10

/**
 * Несапраўдны 2D-кантэкст: запісвае выклікі, а шырыню тэксту лічыць ад кегля (0.6 em на знак) —
 * у jsdom canvas не малюе, а тут важна, што і куды кладзецца.
 */
function fakeContext({ letterSpacing = true } = {}) {
  const calls = []
  const ctx = { calls, font: '10px sans-serif' }
  const px = () => Number(/(\d+)px/.exec(ctx.font)[1])
  for (const name of ['fillRect', 'drawImage', 'beginPath', 'moveTo', 'lineTo', 'arcTo', 'closePath', 'fill', 'stroke', 'save', 'restore', 'translate', 'scale']) {
    ctx[name] = (...args) => calls.push({ name, args })
  }
  ctx.fillText = (text, x, y) => calls.push({ name: 'fillText', text, x, y, font: ctx.font, align: ctx.textAlign, shadow: ctx.shadowBlur })
  ctx.measureText = (text) => ({ width: text.length * px() * 0.6 })
  ctx.createLinearGradient = () => ({ addColorStop: vi.fn() })
  ctx.createRadialGradient = () => ({ addColorStop: vi.fn() })
  if (letterSpacing) ctx.letterSpacing = '0px'
  return ctx
}

const texts = (ctx) => ctx.calls.filter((call) => call.name === 'fillText')
const drawn = (ctx, text) => texts(ctx).find((call) => call.text === text)
const count = (ctx, name) => ctx.calls.filter((call) => call.name === name).length

const TEAMS = [
  { name: 'Вусы Мулявіна', score: 31, color: '#c1272d', motif: 'mulavin-mustache' },
  { name: 'Крынж Еўфрасінні', score: 24, color: '#2b6cc4', motif: 'facepalm' },
  { name: 'Каласы пад сярпом ШІ', score: 12, color: '#2f8a4b', motif: 'wheat-sickle' },
]

const card = (overrides) => ({
  brand: 'Аліяс па-беларуску',
  url: 'alias.itbeard.com',
  eyebrow: 'Перамога',
  title: 'Вусы Мулявіна',
  subtitle: '31 ачко за 4 раунды',
  color: '#c1272d',
  motif: 'mulavin-mustache',
  rows: TEAMS,
  ...overrides,
})

describe('coverRect', () => {
  it('вузейшае за кадр фота расцягваецца па шырыні і абразаецца зверху і знізу', () => {
    expect(coverRect(1080, 1080, 1080, 1920)).toEqual({ x: -420, y: 0, w: 1920, h: 1920 })
  })

  it('фота 3:4 займае ўсю вышыню, бакі абразаюцца пароўну', () => {
    expect(coverRect(1200, 1600, 1080, 1920)).toEqual({ x: -180, y: 0, w: 1440, h: 1920 })
  })

  it('занадта высокае фота абразаецца па вертыкалі', () => {
    expect(coverRect(540, 1920, 1080, 1920)).toEqual({ x: 0, y: -960, w: 1080, h: 3840 })
  })

  it('фота ў памер кадра кладзецца як ёсць', () => {
    expect(coverRect(1080, 1920, 1080, 1920)).toEqual({ x: 0, y: 0, w: 1080, h: 1920 })
  })
})

describe('wrapLines', () => {
  it('кароткі тэкст застаецца адным радком', () => {
    expect(wrapLines('Вусы Мулявіна', 200, byChars)).toEqual(['Вусы Мулявіна'])
  })

  it('пераносіць па словах, калі радок не ўлазіць', () => {
    expect(wrapLines('Пяць мужчын у леснічоўцы', 140, byChars)).toEqual(['Пяць мужчын у', 'леснічоўцы'])
    expect(wrapLines('Каласы пад сярпом ШІ', 100, byChars)).toEqual(['Каласы пад', 'сярпом ШІ'])
  })

  it('слова, даўжэйшае за радок, не рвецца', () => {
    expect(wrapLines('Папараць-кветка Купалы', 60, byChars)).toEqual(['Папараць-кветка', 'Купалы'])
  })

  it('лішнія прабелы не даюць пустых радкоў', () => {
    expect(wrapLines('  адзін   два  ', 50, byChars)).toEqual(['адзін', 'два'])
    expect(wrapLines('', 50, byChars)).toEqual([])
  })
})

describe('ellipsize', () => {
  it('не чапае тэкст, які ўлазіць', () => {
    expect(ellipsize('Вусы Купалы', 110, byChars)).toBe('Вусы Купалы')
  })

  it('абразае да шырыні і ставіць шматкроп’е без прабела перад ім', () => {
    expect(ellipsize('Каласы пад сярпом ШІ', 110, byChars)).toBe('Каласы пад…')
    expect(ellipsize('Каласы пад сярпом ШІ', 120, byChars)).toBe('Каласы пад…')
  })

  it('пры зусім вузкім месцы пакідае хоць адну літару', () => {
    expect(ellipsize('Каласы', 5, byChars)).toBe('К…')
  })
})

describe('drawShareCard', () => {
  it('падпісвае гульню, вынік, табліцу каманд і адрас', () => {
    const ctx = fakeContext()
    drawShareCard(ctx, card())
    expect(drawn(ctx, 'Аліяс па-беларуску')).toBeDefined()
    expect(drawn(ctx, 'ПЕРАМОГА')).toBeDefined()
    expect(drawn(ctx, '31 ачко за 4 раунды')).toBeDefined()
    expect(drawn(ctx, 'alias.itbeard.com')).toBeDefined()
    // назва пераможцы — і ў загалоўку, і ў табліцы
    expect(texts(ctx).filter((call) => call.text === 'Вусы Мулявіна')).toHaveLength(2)
    for (const team of TEAMS.slice(1)) expect(drawn(ctx, team.name)).toBeDefined()
    for (const team of TEAMS) expect(drawn(ctx, String(team.score)).align).toBe('right')
  })

  it('ідзе зверху ўніз: гульня, вынік, табліца, адрас', () => {
    const ctx = fakeContext()
    drawShareCard(ctx, card())
    const order = ['Аліяс па-беларуску', 'ПЕРАМОГА', '31 ачко за 4 раунды', 'Крынж Еўфрасінні', 'Каласы пад сярпом ШІ', 'alias.itbeard.com'].map((text) => drawn(ctx, text).y)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('нічога важнага не трапляе пад інтэрфейс сторыс уверсе і ўнізе', () => {
    for (const rows of [[], TEAMS, [...TEAMS, ...TEAMS.slice(0, 2)]]) {
      const ctx = fakeContext()
      drawShareCard(ctx, card({ rows, title: 'Пяць мужчын у леснічоўцы' }))
      for (const call of texts(ctx)) {
        expect(call.y, call.text).toBeGreaterThan(190)
        expect(call.y, call.text).toBeLessThan(CARD_HEIGHT - 190)
      }
    }
  })

  it('без фота малюе фірмовы фон і не чапае drawImage', () => {
    const ctx = fakeContext()
    drawShareCard(ctx, card())
    expect(count(ctx, 'drawImage')).toBe(0)
    expect(ctx.calls.find((call) => call.name === 'fillRect').args).toEqual([0, 0, CARD_WIDTH, CARD_HEIGHT])
    // тэкст на цёмным фоне чытаецца і без ценю
    expect(drawn(ctx, 'ПЕРАМОГА').shadow).toBe(0)
  })

  it('фота закрывае ўвесь кадр, а тэкст паверх яго атрымлівае цень', () => {
    const ctx = fakeContext()
    const photo = { naturalWidth: 1200, naturalHeight: 1600 }
    drawShareCard(ctx, card({ photo }))
    expect(ctx.calls.find((call) => call.name === 'drawImage').args).toEqual([photo, -180, 0, 1440, 1920])
    expect(drawn(ctx, 'ПЕРАМОГА').shadow).toBeGreaterThan(0)
    expect(drawn(ctx, 'Аліяс па-беларуску').shadow).toBeGreaterThan(0)
    // адрас — цёмны тэкст на белай налепцы, цень яму не патрэбны
    expect(drawn(ctx, 'alias.itbeard.com').shadow).toBe(0)
  })

  it('памер фота бярэцца з width/height, калі гэта не <img> (canvas, ImageBitmap)', () => {
    const ctx = fakeContext()
    const photo = { width: 1080, height: 1920 }
    drawShareCard(ctx, card({ photo }))
    expect(ctx.calls.find((call) => call.name === 'drawImage').args).toEqual([photo, 0, 0, 1080, 1920])
  })

  it('кароткая назва стаіць адным радком, доўгая пераносіцца на два і не вылазіць за палі', () => {
    const short = fakeContext()
    drawShareCard(short, card({ rows: [] }))
    expect(texts(short).filter((call) => call.font.includes('Unbounded') && call.align === 'center')).toHaveLength(1)

    const long = fakeContext()
    drawShareCard(long, card({ rows: [], title: 'Пяць мужчын у леснічоўцы' }))
    const lines = texts(long).filter((call) => call.font.includes('Unbounded') && call.align === 'center')
    expect(lines.map((call) => call.text)).toEqual(['Пяць мужчын у', 'леснічоўцы'])
    expect(lines[1].y).toBeGreaterThan(lines[0].y)
    for (const line of lines) {
      const size = Number(/(\d+)px/.exec(line.font)[1])
      expect(line.text.length * size * 0.6).toBeLessThanOrEqual(CARD_WIDTH - 2 * 84)
    }
  })

  it('чым больш каманд, тым вышэй пачынаецца блок з вынікам', () => {
    const top = (rows) => {
      const ctx = fakeContext()
      drawShareCard(ctx, card({ rows }))
      return drawn(ctx, 'ПЕРАМОГА').y
    }
    expect(top(TEAMS)).toBeLessThan(top(TEAMS.slice(0, 2)))
    expect(top(TEAMS.slice(0, 2))).toBeLessThan(top([]))
  })

  it('назва, якая не ўлазіць нават у два радкі, абразаецца шматкроп’ем', () => {
    const ctx = fakeContext()
    drawShareCard(ctx, card({ rows: [], title: 'Вельмі-доўгая-назва-без-прабелаў-якую-няма-дзе-перанесці' }))
    const [line] = texts(ctx).filter((call) => call.font.includes('Unbounded') && call.align === 'center')
    expect(line.text.endsWith('…')).toBe(true)

    const many = fakeContext()
    drawShareCard(many, card({ rows: [], title: 'Каманда з такой доўгай назвай, што яна не змесціцца і ў два поўныя радкі карткі ніяк' }))
    const lines = texts(many).filter((call) => call.font.includes('Unbounded') && call.align === 'center')
    expect(lines).toHaveLength(2)
    expect(lines[1].text.endsWith('…')).toBe(true)
  })

  it('доўгая назва ў табліцы саступае месца ліку', () => {
    const ctx = fakeContext()
    const name = 'Каманда з назвай, якая значна даўжэйшая за радок табліцы на картцы'
    drawShareCard(ctx, card({ rows: [{ ...TEAMS[0], name, score: -12 }, TEAMS[1]] }))
    const row = texts(ctx).find((call) => call.text.startsWith('Каманда з назвай'))
    expect(row.text.endsWith('…')).toBe(true)
    expect(row.text.length).toBeLessThan(name.length)
    expect(drawn(ctx, '-12')).toBeDefined()
  })

  it('сола: табліцы няма, толькі гульня, вынік і адрас', () => {
    for (const rows of [[], undefined]) {
      const ctx = fakeContext()
      drawShareCard(ctx, card({ rows }))
      expect(texts(ctx).map((call) => call.text)).toEqual(['Аліяс па-беларуску', 'ПЕРАМОГА', 'Вусы Мулявіна', '31 ачко за 4 раунды', 'alias.itbeard.com'])
    }
  })

  it('знак пераможцы: без фота — вялікі, на фота — у табліцы, а ў сола-рэжыме над назвай', () => {
    // кожная плашка і налепка з адрасам — акруглены прамавугольнік з чатырма arcTo
    const rounded = (overrides) => {
      const ctx = fakeContext()
      drawShareCard(ctx, card(overrides))
      return count(ctx, 'arcTo') / 4
    }
    const photo = { width: 1080, height: 1920 }
    const two = TEAMS.slice(0, 2)
    expect(rounded({ rows: two })).toBe(1 + 2 * 2 + 1) // вялікі знак, два радкі са знакамі, адрас
    expect(rounded({ rows: two, photo })).toBe(2 * 2 + 1) // вялікага знака няма — ён засланіў бы фота
    expect(rounded({ rows: [], photo })).toBe(1 + 1) // знак над назвай і адрас
    expect(rounded({ rows: [] })).toBe(1 + 1) // вялікі знак і адрас
  })

  it('нічыя без знака каманды малюе ромб гульні, невядомы знак — не падае', () => {
    const draw = fakeContext()
    drawShareCard(draw, card({ motif: null, color: '#cf2033', eyebrow: 'Нічыя', title: 'Роўны рахунак', rows: TEAMS.slice(0, 2) }))
    expect(drawn(draw, 'НІЧЫЯ')).toBeDefined()
    // ромб: уверсе каля назвы гульні, вялікі замест знака каманды і на налепцы з адрасам
    expect(count(draw, 'stroke')).toBe(3)

    const unknown = fakeContext()
    expect(() => drawShareCard(unknown, card({ motif: 'няма-такога', rows: [{ ...TEAMS[0], motif: 'няма-такога' }] }))).not.toThrow()
  })

  it('разрадка надпісу над назвай уключаецца толькі там, дзе браўзер яе ўмее, і не цячэ далей', () => {
    const modern = fakeContext()
    drawShareCard(modern, card())
    expect(modern.letterSpacing).toBe('0px')
    expect(drawn(modern, 'ПЕРАМОГА').x).toBe(CARD_WIDTH / 2 + 3)

    const old = fakeContext({ letterSpacing: false })
    drawShareCard(old, card())
    expect('letterSpacing' in old).toBe(false)
    expect(drawn(old, 'ПЕРАМОГА').x).toBe(CARD_WIDTH / 2)
  })
})

describe('renderShareCard', () => {
  let ctx
  let fonts

  beforeEach(() => {
    ctx = fakeContext()
    fonts = { load: vi.fn().mockResolvedValue([]) }
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => done(new Blob(['jpeg'], { type })))
  })

  afterEach(() => {
    delete document.fonts
  })

  it('малюе кадр 1080×1920 і аддае JPEG', async () => {
    const blob = await renderShareCard(card())
    expect(blob.type).toBe('image/jpeg')
    const canvas = HTMLCanvasElement.prototype.getContext.mock.contexts[0]
    expect([canvas.width, canvas.height]).toEqual([1080, 1920])
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledWith('2d')
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.92)
    expect(drawn(ctx, 'alias.itbeard.com')).toBeDefined()
  })

  it('перад маляваннем просіць абодва шрыфты з усім тэкстам карткі — інакш кірыліца лягла б сістэмным', async () => {
    await renderShareCard(card())
    expect(fonts.load).toHaveBeenCalledTimes(2)
    const [display, body] = fonts.load.mock.calls
    expect(display[0]).toContain('Unbounded Variable')
    expect(body[0]).toContain('Manrope Variable')
    for (const piece of ['Аліяс па-беларуску', 'ПЕРАМОГА', 'Вусы Мулявіна', '31 ачко за 4 раунды', 'Крынж Еўфрасінні', '24', 'alias.itbeard.com']) {
      expect(display[1]).toContain(piece)
      expect(body[1]).toContain(piece)
    }
  })

  it('малюе і калі шрыфт не прыйшоў або браўзер не ўмее іх дагружаць', async () => {
    fonts.load.mockRejectedValue(new Error('offline'))
    await expect(renderShareCard(card())).resolves.toBeInstanceOf(Blob)
    delete document.fonts
    await expect(renderShareCard(card({ rows: undefined }))).resolves.toBeInstanceOf(Blob)
  })

  it('без canvas або без выніку экспарту паведамляе пра памылку', async () => {
    HTMLCanvasElement.prototype.getContext.mockImplementation(() => null)
    await expect(renderShareCard(card())).rejects.toThrow('canvas 2d is unavailable')
    HTMLCanvasElement.prototype.getContext.mockImplementation(() => ctx)
    HTMLCanvasElement.prototype.toBlob.mockImplementation((done) => done(null))
    await expect(renderShareCard(card())).rejects.toThrow('canvas export failed')
  })
})

describe('loadPhoto', () => {
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL }
  let outcome

  beforeEach(() => {
    outcome = { ok: true, width: 1200, height: 1600 }
    URL.createObjectURL = vi.fn(() => 'blob:photo')
    URL.revokeObjectURL = vi.fn()
    // сапраўдны Image у jsdom нічога не грузіць — падстаўляем свой з кіраваным вынікам
    vi.stubGlobal(
      'Image',
      class {
        set src(value) {
          this.url = value
          this.naturalWidth = outcome.width
          this.naturalHeight = outcome.height
          queueMicrotask(() => (outcome.ok ? this.onload() : this.onerror()))
        }
      },
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    URL.createObjectURL = original.create
    URL.revokeObjectURL = original.revoke
  })

  it('чытае файл як выяву і трымае blob-адрас, пакуль фота патрэбнае', async () => {
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' })
    const photo = await loadPhoto(file)
    expect(URL.createObjectURL).toHaveBeenCalledWith(file)
    expect(photo.image.url).toBe('blob:photo')
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    photo.release()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo')
  })

  it('файл, які не адкрываецца як выява, — памылка, а адрас адразу вызваляецца', async () => {
    outcome.ok = false
    await expect(loadPhoto(new File(['x'], 'notes.txt'))).rejects.toThrow('not an image')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo')
  })

  it('выява без памераў (пусты SVG) таксама не падыходзіць', async () => {
    outcome.width = 0
    await expect(loadPhoto(new File(['x'], 'empty.svg'))).rejects.toThrow('not an image')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:photo')
  })
})

describe('canShareFiles', () => {
  it('так, калі браўзер згодны падзяліцца JPEG-файлам', () => {
    const nav = { share: vi.fn(), canShare: vi.fn(() => true) }
    expect(canShareFiles(nav)).toBe(true)
    const [{ files }] = nav.canShare.mock.calls[0]
    expect(files).toHaveLength(1)
    expect(files[0].name).toBe(SHARE_FILE_NAME)
    expect(files[0].type).toBe('image/jpeg')
    expect(nav.share).not.toHaveBeenCalled()
  })

  it('не, калі Web Share няма, ён без файлаў або кідае памылку', () => {
    expect(canShareFiles({})).toBe(false)
    expect(canShareFiles(null)).toBe(false)
    expect(canShareFiles({ share: vi.fn() })).toBe(false)
    expect(canShareFiles({ canShare: vi.fn(() => true) })).toBe(false)
    expect(canShareFiles({ share: vi.fn(), canShare: vi.fn(() => false) })).toBe(false)
    expect(
      canShareFiles({
        share: vi.fn(),
        canShare: () => {
          throw new Error('NotAllowedError')
        },
      }),
    ).toBe(false)
  })

  it('без аргумента глядзіць на navigator браўзера (у jsdom Web Share няма)', () => {
    expect(canShareFiles()).toBe(false)
  })
})
