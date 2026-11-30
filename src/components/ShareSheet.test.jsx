import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ShareSheet from './ShareSheet.jsx'
import { initialState, makeTeams } from '../game/gameState.js'
import { CLOSE_MS } from '../hooks/useSheetDrag.js'
import { ScriptContext } from '../i18n/script.js'
import { canShareFiles, loadPhoto, renderShareCard } from '../share/shareCard.js'
import { fixedTeams } from '../test/fixtures.js'
import { swipeDown } from '../test/touch.js'

// canvas у jsdom не малюе: саму картку правярае shareCard.test.js, тут — толькі шторка
vi.mock('../share/shareCard.js', () => ({
  SHARE_FILE_NAME: 'alias-vynik.jpg',
  canShareFiles: vi.fn(),
  loadPhoto: vi.fn(),
  renderShareCard: vi.fn(),
}))

const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL }
const jpeg = () => new Blob(['jpeg'], { type: 'image/jpeg' })
const photoFile = (name = 'photo.jpg') => new File(['photo'], name, { type: 'image/jpeg' })
const fakePhoto = (id) => ({ image: { id }, release: vi.fn() })

function deferred() {
  let resolve
  let reject
  const promise = new Promise((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

function setup(overrides, script = 'cyr') {
  const onClose = vi.fn()
  const state = { ...initialState, screen: 'finish', roundNo: 4, teams: fixedTeams(3, [12, 31, 20]), ...overrides }
  const view = render(
    <ScriptContext.Provider value={script}>
      <ShareSheet state={state} onClose={onClose} />
    </ScriptContext.Provider>,
  )
  return { onClose, state, ...view }
}

const pick = (file = photoFile(), label = 'Выбраць фота') => fireEvent.change(screen.getByLabelText(label), { target: { files: file ? [file] : [] } })
const lastCard = () => vi.mocked(renderShareCard).mock.lastCall[0]

describe('ShareSheet', () => {
  let urls

  beforeEach(() => {
    urls = 0
    URL.createObjectURL = vi.fn(() => `blob:card-${++urls}`)
    URL.revokeObjectURL = vi.fn()
    vi.mocked(canShareFiles).mockReset().mockReturnValue(true)
    vi.mocked(renderShareCard).mockReset().mockImplementation(async () => jpeg())
    vi.mocked(loadPhoto).mockReset().mockImplementation(async () => fakePhoto('першае'))
    Object.defineProperty(navigator, 'share', { value: vi.fn().mockResolvedValue(), configurable: true })
  })

  afterEach(() => {
    delete navigator.share
    URL.createObjectURL = original.create
    URL.revokeObjectURL = original.revoke
  })

  it('адразу малюе картку з вынікам — пакуль без фота', async () => {
    const { state } = setup()
    expect(screen.getByRole('dialog', { name: 'Падзяліцца вынікам' })).toBeInTheDocument()
    const preview = await screen.findByRole('img', { name: 'Перамога: Крынж Еўфрасінні, 31 ачко за 4 раунды' })
    expect(preview).toHaveAttribute('src', 'blob:card-1')
    expect(renderShareCard).toHaveBeenCalledTimes(1)
    const winner = state.teams[1]
    expect(lastCard()).toEqual({
      brand: 'Аліяс па-беларуску',
      url: 'alias.itbeard.com',
      eyebrow: 'Перамога',
      title: 'Крынж Еўфрасінні',
      subtitle: '31 ачко за 4 раунды',
      color: winner.color,
      motif: 'facepalm',
      photo: undefined,
      rows: [
        { name: 'Крынж Еўфрасінні', score: 31, color: winner.color, motif: 'facepalm' },
        { name: 'Каласы пад сярпом ШІ', score: 20, color: state.teams[2].color, motif: 'wheat-sickle' },
        { name: 'Вусы Мулявіна', score: 12, color: state.teams[0].color, motif: 'mulavin-mustache' },
      ],
    })
    expect(screen.getByRole('status')).toHaveTextContent('Дадайце вертыкальнае фота — вынік гульні ляжа паверх яго.')
    expect(screen.getByLabelText('Выбраць фота')).toHaveAttribute('accept', 'image/*')
  })

  it('пакуль выява малюецца, захаваць і падзяліцца нельга', async () => {
    const pending = deferred()
    vi.mocked(renderShareCard).mockReturnValue(pending.promise)
    setup()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Захаваць' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Падзяліцца' })).toBeDisabled()
    await act(async () => pending.resolve(jpeg()))
    expect(screen.getByRole('link', { name: 'Захаваць' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Падзяліцца' })).toBeEnabled()
  })

  it('выбранае фота кладзецца пад вынік, а старая выява вызваляецца', async () => {
    const photo = fakePhoto('з вечарыны')
    vi.mocked(loadPhoto).mockResolvedValue(photo)
    setup()
    await screen.findByRole('img')
    const file = photoFile()
    pick(file)
    await waitFor(() => expect(renderShareCard).toHaveBeenCalledTimes(2))
    expect(loadPhoto).toHaveBeenCalledWith(file)
    expect(lastCard().photo).toBe(photo.image)
    expect(lastCard().title).toBe('Крынж Еўфрасінні')
    await waitFor(() => expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:card-2'))
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:card-1')
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:card-2')
    expect(screen.getByLabelText('Выбраць іншае фота')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Не захоўваецца? Утрымлівайце палец на выяве.')
    expect(photo.release).not.toHaveBeenCalled()
  })

  it('тое самае фота можна выбраць яшчэ раз — поле выбару ачышчаецца', async () => {
    setup()
    await screen.findByRole('img')
    const input = screen.getByLabelText('Выбраць фота')
    const reset = vi.fn()
    Object.defineProperty(input, 'value', { set: reset, get: () => 'C:\\fakepath\\photo.jpg', configurable: true })
    fireEvent.change(input, { target: { files: [photoFile()] } })
    expect(reset).toHaveBeenCalledWith('')
    await waitFor(() => expect(renderShareCard).toHaveBeenCalledTimes(2))
  })

  it('новае фота замяняе ранейшае і вызваляе яго', async () => {
    const first = fakePhoto('першае')
    const second = fakePhoto('другое')
    vi.mocked(loadPhoto).mockResolvedValueOnce(first).mockResolvedValueOnce(second)
    setup()
    await screen.findByRole('img')
    pick()
    await waitFor(() => expect(lastCard().photo).toBe(first.image))
    pick(photoFile('other.jpg'), 'Выбраць іншае фота')
    await waitFor(() => expect(lastCard().photo).toBe(second.image))
    expect(first.release).toHaveBeenCalledTimes(1)
    expect(second.release).not.toHaveBeenCalled()
  })

  it('калі выбар фота скасавалі, нічога не мяняецца', async () => {
    setup()
    await screen.findByRole('img')
    pick(null)
    await act(async () => {})
    expect(loadPhoto).not.toHaveBeenCalled()
    expect(renderShareCard).toHaveBeenCalledTimes(1)
  })

  it('файл, які не адкрыўся як фота: падказка, а ранейшая выява застаецца', async () => {
    vi.mocked(loadPhoto).mockRejectedValue(new Error('not an image'))
    setup()
    await screen.findByRole('img')
    pick(new File(['x'], 'notes.pdf', { type: 'application/pdf' }))
    const hint = await screen.findByText('Не атрымалася адкрыць гэтае фота — паспрабуйце іншае.')
    expect(hint).toHaveClass('is-problem')
    expect(renderShareCard).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:card-1')
    expect(screen.getByLabelText('Выбраць фота')).toBeInTheDocument()
  })

  it('наступнае ўдалае фота прыбірае паведамленне пра памылку', async () => {
    vi.mocked(loadPhoto).mockRejectedValueOnce(new Error('not an image'))
    setup()
    await screen.findByRole('img')
    pick()
    await screen.findByText(/Не атрымалася адкрыць гэтае фота/)
    pick()
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Не захоўваецца?'))
    expect(screen.getByRole('status')).not.toHaveClass('is-problem')
  })

  it('«Падзяліцца» аддае ў сістэмнае меню толькі файл выявы', async () => {
    setup()
    await screen.findByRole('img')
    fireEvent.click(screen.getByRole('button', { name: 'Падзяліцца' }))
    expect(navigator.share).toHaveBeenCalledTimes(1)
    const [data] = navigator.share.mock.calls[0]
    expect(Object.keys(data)).toEqual(['files'])
    expect(data.files).toHaveLength(1)
    expect(data.files[0]).toBeInstanceOf(File)
    expect(data.files[0].name).toBe('alias-vynik.jpg')
    expect(data.files[0].type).toBe('image/jpeg')
    await act(async () => {})
    expect(screen.getByRole('status')).not.toHaveClass('is-problem')
  })

  it('закрытае меню «Падзяліцца» — не памылка', async () => {
    navigator.share.mockRejectedValue(new DOMException('Share canceled', 'AbortError'))
    setup()
    await screen.findByRole('img')
    fireEvent.click(screen.getByRole('button', { name: 'Падзяліцца' }))
    await act(async () => {})
    expect(screen.getByRole('status')).not.toHaveClass('is-problem')
    expect(screen.getByRole('status')).toHaveTextContent('Дадайце вертыкальнае фота')
  })

  it('калі падзяліцца не выйшла, раіць захаваць выяву; удалая спроба прыбірае параду', async () => {
    navigator.share.mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
    setup()
    await screen.findByRole('img')
    fireEvent.click(screen.getByRole('button', { name: 'Падзяліцца' }))
    const hint = await screen.findByText('Падзяліцца не выйшла — захавайце выяву і дадайце яе самі.')
    expect(hint).toHaveClass('is-problem')
    fireEvent.click(screen.getByRole('button', { name: 'Падзяліцца' }))
    await waitFor(() => expect(screen.getByRole('status')).not.toHaveClass('is-problem'))
  })

  it('«Захаваць» — звычайная спасылка на спампоўку гатовай выявы', async () => {
    setup()
    const link = await screen.findByRole('link', { name: 'Захаваць' })
    expect(link).toHaveAttribute('href', 'blob:card-1')
    expect(link).toHaveAttribute('download', 'alias-vynik.jpg')
    expect(link).toHaveClass('btn--ghost')
  })

  it('без сістэмнага меню «Падзяліцца» галоўная кнопка — «Захаваць»', async () => {
    vi.mocked(canShareFiles).mockReturnValue(false)
    setup()
    expect(screen.getByRole('button', { name: 'Захаваць' })).toHaveClass('btn--primary')
    const link = await screen.findByRole('link', { name: 'Захаваць' })
    expect(link).toHaveClass('btn--primary')
    expect(screen.queryByRole('button', { name: 'Падзяліцца' })).not.toBeInTheDocument()
  })

  it('калі выяву стварыць не выйшла, кажа пра гэта і не дае пустога файла', async () => {
    vi.mocked(renderShareCard).mockRejectedValue(new Error('canvas 2d is unavailable'))
    setup()
    const hint = await screen.findByText('Не атрымалася стварыць выяву. Паспрабуйце яшчэ раз.')
    expect(hint).toHaveClass('is-problem')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Захаваць' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Падзяліцца' })).toBeDisabled()
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('нічыя: чырвань гульні замест колеру каманды і без знака пераможцы', async () => {
    setup({ teams: makeTeams(2).map((team) => ({ ...team, score: 30 })) })
    await screen.findByRole('img', { name: 'Нічыя: Роўны рахунак, 30 ачкоў за 4 раунды' })
    expect(lastCard()).toMatchObject({ eyebrow: 'Нічыя', title: 'Роўны рахунак', color: '#cf2033', motif: null })
    expect(lastCard().rows).toHaveLength(2)
  })

  it('сола-рэжым: на картцы толькі вынік, без табліцы', async () => {
    setup({ teams: fixedTeams(1, [30]) })
    await screen.findByRole('img', { name: 'Мэта дасягнута: Вусы Мулявіна, 30 ачкоў за 4 раунды' })
    expect(lastCard()).toMatchObject({ eyebrow: 'Мэта дасягнута', motif: 'mulavin-mustache', rows: [] })
  })

  it('у рэжыме лацінкі і шторка, і картка — лацінкай, адрас як ёсць', async () => {
    setup({ teams: fixedTeams(2, [30, 10]) }, 'lat')
    expect(screen.getByRole('dialog', { name: 'Padzialicca vynikam' })).toBeInTheDocument()
    await screen.findByRole('img', { name: 'Pieramoha: Vusy Mulavina, 30 ačkoŭ za 4 raundy' })
    expect(lastCard()).toMatchObject({
      brand: 'Alias pa-biełarusku',
      url: 'alias.itbeard.com',
      eyebrow: 'Pieramoha',
      title: 'Vusy Mulavina',
      subtitle: '30 ačkoŭ za 4 raundy',
    })
    expect(lastCard().rows.map((row) => row.name)).toEqual(['Vusy Mulavina', 'Krynž Jeŭfrasinni'])
    expect(screen.getByLabelText('Vybrać fota')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zachavać' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Padzialicca' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zakryć' })).toBeInTheDocument()
  })

  it('зачыняецца крыжыкам або фонам', async () => {
    const { onClose, container } = setup()
    await screen.findByRole('img')
    fireEvent.click(screen.getByRole('button', { name: 'Закрыць' }))
    fireEvent.click(container.querySelector('.sheet__backdrop'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('зачыняецца змахам уніз', async () => {
    const { onClose, container } = setup()
    await screen.findByRole('img')
    vi.useFakeTimers()
    swipeDown(container.querySelector('.sheet__body'), 160)
    act(() => vi.advanceTimersByTime(CLOSE_MS))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('пры закрыцці вызваляе і фота, і гатовую выяву', async () => {
    const photo = fakePhoto('з вечарыны')
    vi.mocked(loadPhoto).mockResolvedValue(photo)
    const { unmount } = setup()
    await screen.findByRole('img')
    pick()
    await waitFor(() => expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:card-2'))
    unmount()
    expect(photo.release).toHaveBeenCalledTimes(1)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:card-2')
  })

  it('фота, якое дачыталася ўжо пасля закрыцця, адразу вызваляецца', async () => {
    const loading = deferred()
    const late = fakePhoto('запозненае')
    vi.mocked(loadPhoto).mockReturnValue(loading.promise)
    const { unmount } = setup()
    await screen.findByRole('img')
    pick()
    unmount()
    await act(async () => loading.resolve(late))
    expect(late.release).toHaveBeenCalledTimes(1)
    expect(renderShareCard).toHaveBeenCalledTimes(1)
  })

  it('пасля закрыцця запозненыя адказы нічога не ствараюць і не падаюць', async () => {
    const rendering = deferred()
    const loading = deferred()
    vi.mocked(renderShareCard).mockReturnValue(rendering.promise)
    vi.mocked(loadPhoto).mockReturnValue(loading.promise)
    const { unmount } = setup()
    pick()
    unmount()
    await act(async () => {
      rendering.resolve(jpeg())
      loading.reject(new Error('not an image'))
    })
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('састарэлы малюнак (фота змянілі, пакуль ён маляваўся) адкідаецца', async () => {
    const slow = deferred()
    vi.mocked(renderShareCard).mockReturnValueOnce(slow.promise)
    setup()
    pick()
    await waitFor(() => expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:card-1'))
    expect(lastCard().photo).toEqual({ id: 'першае' })
    await act(async () => slow.resolve(jpeg()))
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:card-1')
  })
})
