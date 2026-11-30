import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import FinishScreen from './FinishScreen.jsx'
import { initialState, makeTeams } from '../game/gameState.js'
import { fixedTeams } from '../test/fixtures.js'
import { sounds, vibrate } from '../game/feedback.js'
import { renderShareCard } from '../share/shareCard.js'
import { ScriptContext } from '../i18n/script.js'
import { XmasContext } from '../xmas/context.js'

vi.mock('../game/feedback.js', () => ({
  unlockAudio: vi.fn(),
  vibrate: vi.fn(),
  sounds: { win: vi.fn() },
}))

// canvas у jsdom не малюе — саму картку правяраюць shareCard.test.js і ShareSheet.test.jsx
vi.mock('../share/shareCard.js', () => ({
  SHARE_FILE_NAME: 'alias-vynik.jpg',
  canShareFiles: vi.fn(() => false),
  loadPhoto: vi.fn(),
  renderShareCard: vi.fn(() => new Promise(() => {})),
}))

function setup(overrides, script = 'cyr') {
  const dispatch = vi.fn()
  render(
    <ScriptContext.Provider value={script}>
      <FinishScreen state={{ ...initialState, screen: 'finish', roundNo: 4, ...overrides }} dispatch={dispatch} />
    </ScriptContext.Provider>,
  )
  return { dispatch }
}

describe('FinishScreen', () => {
  beforeEach(() => vi.clearAllMocks())

  it('называе пераможцу, сартуе табліцу і грае перамогу', () => {
    const teams = fixedTeams(3, [12, 31, 20])
    setup({ teams })
    expect(screen.getByText('Перамога')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Крынж Еўфрасінні' })).toBeInTheDocument()
    expect(screen.getByText('31 ачко за 4 раунды')).toBeInTheDocument()
    const rows = screen.getAllByRole('listitem')
    expect(rows[0]).toHaveTextContent('Крынж Еўфрасінні')
    expect(rows[2]).toHaveTextContent('Вусы Мулявіна')
    expect(sounds.win).toHaveBeenCalledTimes(1)
    expect(vibrate).toHaveBeenCalledTimes(1)
  })

  it('нічыя', () => {
    const teams = makeTeams(2).map((t) => ({ ...t, score: 30 }))
    setup({ teams })
    expect(screen.getByText('Нічыя')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Роўны рахунак' })).toBeInTheDocument()
    expect(document.querySelector('.finish__motif')).toBeNull()
  })

  it('сола: мэта дасягнута або проста вынік', () => {
    setup({ teams: makeTeams(1).map((t) => ({ ...t, score: 30 })) })
    expect(screen.getByText('Мэта дасягнута')).toBeInTheDocument()
    setup({ teams: makeTeams(1).map((t) => ({ ...t, score: 3 })) })
    expect(screen.getByText('Вынік')).toBeInTheDocument()
  })

  it('без гуку і вібрацыі маўчыць', () => {
    setup({ settings: { ...initialState.settings, sound: false, vibration: false } })
    expect(sounds.win).not.toHaveBeenCalled()
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('кнопкі: налады і яшчэ раз', () => {
    const { dispatch } = setup({})
    fireEvent.click(screen.getByRole('button', { name: 'Налады' }))
    expect(dispatch).toHaveBeenCalledWith({ type: 'toSetup' })
    fireEvent.click(screen.getByRole('button', { name: 'Яшчэ раз' }))
    expect(dispatch).toHaveBeenCalledWith({ type: 'startGame' })
  })

  it('«Падзяліцца вынікам» адкрывае шторку з карткай гэтай гульні; гульня пры гэтым не мяняецца', () => {
    const { dispatch } = setup({ teams: fixedTeams(3, [12, 31, 20]) })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Падзяліцца вынікам' }))
    expect(screen.getByRole('dialog', { name: 'Падзяліцца вынікам' })).toBeInTheDocument()
    expect(renderShareCard).toHaveBeenCalledTimes(1)
    expect(renderShareCard.mock.calls[0][0]).toMatchObject({ eyebrow: 'Перамога', title: 'Крынж Еўфрасінні', subtitle: '31 ачко за 4 раунды' })
    fireEvent.click(screen.getByRole('button', { name: 'Закрыць' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(dispatch).not.toHaveBeenCalled()
    // гук перамогі — адзін раз, шторка яго не паўтарае
    expect(sounds.win).toHaveBeenCalledTimes(1)
  })

  it('пакуль шторку не адкрылі, картка не малюецца', () => {
    setup({})
    expect(renderShareCard).not.toHaveBeenCalled()
  })

  it('датэрміновае завяршэнне паказвае толькі сапраўды згуляныя раунды', () => {
    setup({ roundNo: 2, teams: fixedTeams(1, [7]).map((team) => ({ ...team, roundsPlayed: 1 })) })
    expect(screen.getByText('7 ачкоў за 1 раунд')).toBeInTheDocument()
  })

  it('у рэжыме лацінкі', () => {
    const teams = fixedTeams(2, [30, 10])
    setup({ teams }, 'lat')
    expect(screen.getByText('Pieramoha')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Vusy Mulavina' })).toBeInTheDocument()
    expect(screen.getByText('30 ačkoŭ za 4 raundy')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Padzialicca vynikam' })).toBeInTheDocument()
  })
  it('па-за калядным сезонам ялінак няма', () => {
    setup({ teams: fixedTeams(2, [30, 10]) })
    expect(document.querySelector('.forest')).toBeNull()
  })

  it('у калядны сезон перамогу сустракаюць ялінкі і снежны салют', () => {
    const celebrate = vi.fn()
    render(
      <XmasContext.Provider value={{ active: true, greeting: null, ringTree: vi.fn(), celebrate }}>
        <FinishScreen state={{ ...initialState, screen: 'finish', roundNo: 4, teams: fixedTeams(2, [30, 10]) }} dispatch={vi.fn()} />
      </XmasContext.Provider>,
    )
    expect(document.querySelector('.forest')).not.toBeNull()
    expect(celebrate).toHaveBeenCalledTimes(1)
    // шторка «Падзяліцца» перамалёўвае экран, але салют не паўтараецца
    fireEvent.click(screen.getByRole('button', { name: 'Падзяліцца вынікам' }))
    expect(celebrate).toHaveBeenCalledTimes(1)
  })
})
