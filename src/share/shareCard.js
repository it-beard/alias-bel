import { MOTIFS, cells, size } from '../ornament/motifs.js'

/**
 * Выява з вынікам гульні, якой дзеляцца ў сацсетках: вертыкальны кадр 9:16, як сторыс.
 * Фота гульцоў закрывае ўвесь кадр, вынік і адрас гульні кладуцца паверх унізе.
 * Усё малюецца на canvas у браўзеры — фота нікуды не адпраўляецца.
 */
export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920
export const SHARE_FILE_NAME = 'alias-vynik.jpg'

const DISPLAY = "'Unbounded Variable', system-ui, sans-serif"
const BODY = "'Manrope Variable', system-ui, sans-serif"
const font = (weight, px, family) => `${weight} ${px}px ${family}`

const PAD = 84
const INNER = CARD_WIDTH - PAD * 2
/** Верх і ніз сторыс закрывае інтэрфейс сацсеткі — важнае туды не кладзём. */
const SAFE_TOP = 190
const SAFE_BOTTOM = 190

const INK = '#17130f'
const TEXT = '#1d1a17'
const ACCENT = '#cf2033'
const WHITE = '#ffffff'

const TILE = 112
const EYEBROW_H = 38
const EYEBROW_SPACING = 6
const SUBTITLE_H = 50
const ROW_GAP = 10
/** Чатыры-пяць каманд — радкі табліцы ніжэйшыя, каб засланяць менш фота. */
const rowHeight = (count) => (count > 3 ? 74 : 84)
const STICKER_H = 84
/** Спачатку спрабуем змясціць назву ў адзін радок, потым — у два. */
const TITLE_ONE_LINE = [96, 88, 80, 72]
const TITLE_TWO_LINES = [88, 80, 72, 64, 56]

/** Куды пакласці выяву sw×sh, каб яна закрыла кадр dw×dh цалкам і абрэзалася па цэнтры. */
export function coverRect(sw, sh, dw, dh) {
  const scale = Math.max(dw / sw, dh / sh)
  const w = sw * scale
  const h = sh * scale
  return { x: (dw - w) / 2, y: (dh - h) / 2, w, h }
}

/** Разбівае тэкст на радкі, не шырэйшыя за maxWidth; `measure(text)` вяртае шырыню ў пікселях. */
export function wrapLines(text, maxWidth, measure) {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (line && measure(next) > maxWidth) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

/** Абразае радок шматкроп’ем, калі ён шырэйшы за maxWidth. */
export function ellipsize(text, maxWidth, measure) {
  if (measure(text) <= maxWidth) return text
  let cut = text
  while (cut.length > 1 && measure(`${cut}…`) > maxWidth) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

const rgba = (hex, alpha) => {
  const n = Number.parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/** Найбольшы кегль назвы, пры якім яна змяшчаецца па шырыні: лепей у радок, інакш у два. */
function fitTitle(ctx, text) {
  const measure = (value) => ctx.measureText(value).width
  for (const px of TITLE_ONE_LINE) {
    ctx.font = font(700, px, DISPLAY)
    if (measure(text) <= INNER) return { px, lines: [text] }
  }
  let px = TITLE_TWO_LINES[0]
  let lines = [text]
  for (px of TITLE_TWO_LINES) {
    ctx.font = font(700, px, DISPLAY)
    lines = wrapLines(text, INNER, measure)
    if (lines.length <= 2 && lines.every((line) => measure(line) <= INNER)) return { px, lines }
  }
  // не ўлезла і найдрабнейшым кеглем: пакідаем два радкі, лішак абразаем
  const [first, ...rest] = lines
  const tail = rest.length ? [ellipsize(rest.join(' '), INNER, measure)] : []
  return { px, lines: [ellipsize(first, INNER, measure), ...tail] }
}

function roundedPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Цень пад белым тэкстам — каб ён чытаўся і на светлым фота. */
function textShadow(ctx, on) {
  ctx.shadowColor = on ? 'rgba(0, 0, 0, 0.5)' : 'transparent'
  ctx.shadowBlur = on ? 22 : 0
  ctx.shadowOffsetY = on ? 2 : 0
}

/** Піксельны знак каманды; клетка — цэлы лік пікселяў, каб паміж квадрацікамі не было шчылін. */
function drawMotif(ctx, name, cx, cy, box, color) {
  const { rows } = MOTIFS[name] ?? MOTIFS.sun
  const { width, height } = size(rows)
  const cell = Math.max(1, Math.floor(box / Math.max(width, height)))
  const x0 = Math.round(cx - (width * cell) / 2)
  const y0 = Math.round(cy - (height * cell) / 2)
  ctx.fillStyle = color
  for (const [x, y] of cells(rows)) ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell)
}

/** Ромб — знак гульні, тая ж геаметрыя, што ў Mark з Ornament.jsx. */
function drawMark(ctx, cx, cy, px, color) {
  const diamond = (r) => {
    ctx.beginPath()
    ctx.moveTo(12, 12 - r)
    ctx.lineTo(12 + r, 12)
    ctx.lineTo(12, 12 + r)
    ctx.lineTo(12 - r, 12)
    ctx.closePath()
  }
  ctx.save()
  ctx.translate(cx - px / 2, cy - px / 2)
  ctx.scale(px / 24, px / 24)
  ctx.lineJoin = 'miter'
  ctx.lineWidth = 2.2
  ctx.strokeStyle = color
  ctx.fillStyle = color
  diamond(9.5)
  ctx.stroke()
  diamond(3.8)
  ctx.fill()
  ctx.restore()
}

/** Плашка колеру каманды з белым знакам; без знака (нічыя) — з ромбам гульні. */
function drawTile(ctx, x, y, side, color, motif) {
  roundedPath(ctx, x, y, side, side, side * 0.24)
  ctx.fillStyle = color
  ctx.fill()
  if (motif) drawMotif(ctx, motif, x + side / 2, y + side / 2, side * 0.76, WHITE)
  else drawMark(ctx, x + side / 2, y + side / 2, side * 0.62, WHITE)
}

/** Вертыкальнае зацямненне: stops — пары [месца 0…1, непразрыстасць]. */
function shade(ctx, y0, y1, stops) {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1)
  for (const [at, alpha] of stops) gradient.addColorStop(at, rgba(INK, alpha))
  ctx.fillStyle = gradient
  ctx.fillRect(0, y0, CARD_WIDTH, y1 - y0)
}

function drawPhoto(ctx, photo, blockTop) {
  const box = coverRect(photo.naturalWidth || photo.width, photo.naturalHeight || photo.height, CARD_WIDTH, CARD_HEIGHT)
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  // без абрэзкі крыніцы (sx, sy…): так браўзер сам улічвае паварот фота з EXIF
  ctx.drawImage(photo, box.x, box.y, box.w, box.h)
  shade(ctx, 0, 480, [[0, 0.5], [1, 0]])
  const from = blockTop - 240
  const solid = 300 / (CARD_HEIGHT - from)
  shade(ctx, from, CARD_HEIGHT, [[0, 0], [solid * 0.5, 0.3], [solid, 0.74], [1, 0.92]])
}

/** Без фота: цёмны фон, водбліск колеру пераможцы і вялікі знак каманды. */
function drawBackdrop(ctx, card, blockTop) {
  const top = SAFE_TOP + 130
  const cy = (top + blockTop) / 2
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  const glow = ctx.createRadialGradient(CARD_WIDTH / 2, cy, 0, CARD_WIDTH / 2, cy, 860)
  glow.addColorStop(0, rgba(card.color, 0.55))
  glow.addColorStop(0.55, rgba(card.color, 0.14))
  glow.addColorStop(1, rgba(card.color, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  const side = Math.round(Math.max(240, Math.min(520, blockTop - top - 120)))
  drawTile(ctx, (CARD_WIDTH - side) / 2, cy - side / 2, side, card.color, card.motif)
}

function drawBrand(ctx, text) {
  const mark = 42
  const gap = 18
  const cy = SAFE_TOP + 40
  ctx.font = font(600, 36, DISPLAY)
  const x = (CARD_WIDTH - mark - gap - ctx.measureText(text).width) / 2
  drawMark(ctx, x + mark / 2, cy, mark, WHITE)
  ctx.fillStyle = WHITE
  ctx.textAlign = 'left'
  ctx.fillText(text, x + mark + gap, cy + 2)
}

function drawRow(ctx, row, y, height) {
  const measure = (value) => ctx.measureText(value).width
  const tile = height - 24
  const right = PAD + INNER - 30
  const cy = y + height / 2 + 2
  roundedPath(ctx, PAD, y, INNER, height, 26)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.fill()
  drawTile(ctx, PAD + 12, y + 12, tile, row.color, row.motif)

  ctx.fillStyle = WHITE
  ctx.font = font(700, 36, DISPLAY)
  ctx.textAlign = 'right'
  const score = String(row.score)
  ctx.fillText(score, right, cy)
  const nameX = PAD + 12 + tile + 22
  const room = right - measure(score) - 24 - nameX
  ctx.font = font(650, 36, BODY)
  ctx.textAlign = 'left'
  ctx.fillText(ellipsize(row.name, room, measure), nameX, cy)
}

/** Адрас гульні — белая «налепка» з ромбам, якую відаць на любым фоне. */
function drawSticker(ctx, url, y) {
  const mark = 34
  const gap = 14
  const pad = 38
  ctx.font = font(750, 38, BODY)
  const width = pad * 2 + mark + gap + ctx.measureText(url).width
  const x = (CARD_WIDTH - width) / 2
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = 28
  ctx.shadowOffsetY = 10
  roundedPath(ctx, x, y, width, STICKER_H, STICKER_H / 2)
  ctx.fillStyle = WHITE
  ctx.fill()
  textShadow(ctx, false)
  drawMark(ctx, x + pad + mark / 2, y + STICKER_H / 2, mark, ACCENT)
  ctx.fillStyle = TEXT
  ctx.textAlign = 'left'
  ctx.fillText(url, x + pad + mark + gap, y + STICKER_H / 2 + 2)
}

/**
 * Малюе картку на 2D-кантэксце памерам CARD_WIDTH×CARD_HEIGHT.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} card
 * @param {CanvasImageSource} [card.photo]  фота гульцоў; без яго — фірмовы фон са знакам каманды
 * @param {string} card.brand     назва гульні ўверсе
 * @param {string} card.url       адрас гульні ўнізе
 * @param {string} card.eyebrow   «Перамога», «Нічыя»…
 * @param {string} card.title     назва каманды-пераможцы
 * @param {string} card.subtitle  «31 ачко за 4 раунды»
 * @param {string} card.color     колер пераможцы (#rrggbb)
 * @param {string|null} card.motif  знак пераможцы; null пры нічыёй
 * @param {{name: string, score: number, color: string, motif: string}[]} [card.rows]  табліца каманд
 */
export function drawShareCard(ctx, card) {
  const rows = card.rows ?? []
  const rowH = rowHeight(rows.length)
  const onPhoto = !!card.photo
  // на фота знак пераможцы ўжо ёсць у табліцы; у сола-рэжыме табліцы няма — ставім яго над назвай
  const tile = onPhoto && rows.length === 0 ? TILE : 0
  const title = fitTitle(ctx, card.title)
  const titleLine = Math.round(title.px * 1.14)

  let height = EYEBROW_H + 14 + title.lines.length * titleLine + 16 + SUBTITLE_H + 48 + STICKER_H
  if (tile) height += tile + 28
  if (rows.length) height += 44 + rows.length * (rowH + ROW_GAP) - ROW_GAP
  const top = CARD_HEIGHT - SAFE_BOTTOM - height

  if (onPhoto) drawPhoto(ctx, card.photo, top)
  else drawBackdrop(ctx, card, top)

  ctx.textBaseline = 'middle'
  textShadow(ctx, onPhoto)
  drawBrand(ctx, card.brand)

  let y = top
  if (tile) {
    textShadow(ctx, false)
    drawTile(ctx, (CARD_WIDTH - tile) / 2, y, tile, card.color, card.motif)
    textShadow(ctx, onPhoto)
    y += tile + 28
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)'
  ctx.font = font(800, 30, BODY)
  // letterSpacing ёсць не ва ўсіх браўзерах; разрадка дадаецца і пасля апошняй літары — зрушваем цэнтр
  const spaced = 'letterSpacing' in ctx
  if (spaced) ctx.letterSpacing = `${EYEBROW_SPACING}px`
  ctx.fillText(card.eyebrow.toUpperCase(), CARD_WIDTH / 2 + (spaced ? EYEBROW_SPACING / 2 : 0), y + EYEBROW_H / 2)
  if (spaced) ctx.letterSpacing = '0px'
  y += EYEBROW_H + 14

  ctx.fillStyle = WHITE
  ctx.font = font(700, title.px, DISPLAY)
  for (const line of title.lines) {
    ctx.fillText(line, CARD_WIDTH / 2, y + titleLine / 2)
    y += titleLine
  }
  y += 16

  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)'
  ctx.font = font(600, 40, BODY)
  ctx.fillText(card.subtitle, CARD_WIDTH / 2, y + SUBTITLE_H / 2)
  y += SUBTITLE_H
  textShadow(ctx, false)

  if (rows.length) {
    y += 44
    for (const row of rows) {
      drawRow(ctx, row, y, rowH)
      y += rowH + ROW_GAP
    }
    y -= ROW_GAP
  }

  drawSticker(ctx, card.url, y + 48)
}

/**
 * Canvas бярэ толькі ўжо загружаныя шрыфты, а fontsource грузіць іх па падфайлах (кірыліца, лацінка…)
 * толькі калі такі тэкст з’яўляецца на старонцы — таму просім патрэбныя загадзя.
 */
async function loadFonts(card) {
  const fonts = globalThis.document?.fonts
  if (!fonts?.load) return
  const rows = (card.rows ?? []).flatMap((row) => [row.name, String(row.score)])
  const text = [card.brand, card.eyebrow.toUpperCase(), card.title, card.subtitle, card.url, ...rows].join(' ')
  try {
    await Promise.all([fonts.load(font(700, 48, DISPLAY), text), fonts.load(font(700, 48, BODY), text)])
  } catch {
    /* шрыфт не прыйшоў (няма сеткі) — намалюем сістэмным */
  }
}

/** Гатовая выява-картка як JPEG-blob. */
export async function renderShareCard(card) {
  await loadFonts(card)
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas 2d is unavailable')
  drawShareCard(ctx, card)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas export failed'))), 'image/jpeg', 0.92)
  })
}

/** Чытае выбраны файл як выяву; `release()` вызваляе памяць, калі фота больш не патрэбнае. */
export function loadPhoto(file) {
  const url = URL.createObjectURL(file)
  return new Promise((resolve, reject) => {
    const image = new Image()
    const fail = () => {
      URL.revokeObjectURL(url)
      reject(new Error('not an image'))
    }
    image.onload = () => (image.naturalWidth && image.naturalHeight ? resolve({ image, release: () => URL.revokeObjectURL(url) }) : fail())
    image.onerror = fail
    image.src = url
  })
}

/** Ці ўмее браўзер аддаць файл выявы ў сістэмнае меню «Падзяліцца»: тэлефоны — амаль усе, ноўтбукі — не заўсёды. */
export function canShareFiles(nav = globalThis.navigator) {
  try {
    if (typeof nav?.share !== 'function' || typeof nav.canShare !== 'function') return false
    return nav.canShare({ files: [new File([''], SHARE_FILE_NAME, { type: 'image/jpeg' })] }) === true
  } catch {
    return false
  }
}
