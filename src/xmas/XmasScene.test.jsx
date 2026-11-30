import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import XmasScene, { GOAT_EVERY, GOAT_MS, STORM_MS } from './XmasScene.jsx'
import { useXmas } from './context.js'
import { TreeButton } from './XmasTree.jsx'
import { STORM_FLAKES } from './Snow.jsx'
import { sounds, vibrate } from '../game/feedback.js'
import { ScriptContext } from '../i18n/script.js'
import { toLatin } from '../i18n/latin.js'

vi.mock('../game/feedback.js', () => ({
  sounds: { carol: vi.fn() },
  vibrate: vi.fn(),
}))

/** Паказвае, што экраны бачаць у кантэксце, і дае кнопку для снежнага салюту. */
function Probe() {
  const { active, greeting, celebrate } = useXmas()
  return (
    <button type="button" data-testid="probe" data-active={active} data-greeting={greeting ?? ''} onClick={celebrate}>
      салют
    </button>
  )
}

function setup({ sound = true, vibration = true, script = 'cyr' } = {}) {
  return render(
    <ScriptContext.Provider value={script}>
      <XmasScene sound={sound} vibration={vibration}>
        <TreeButton />
        <Probe />
      </XmasScene>
    </ScriptContext.Provider>,
  )
}

const ring = (times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole('button', { name: /ялінка|jalinka/ }))
}
const stormFlakes = () => document.querySelectorAll('.snow__flake--storm').length

describe('XmasScene', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 8, 15))
    window.history.replaceState(null, '', '/?xmas=1')
  })
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('па-за сезонам паказвае толькі экран і нічога не чапае', () => {
    window.history.replaceState(null, '', '/')
    const { container } = setup()
    expect(container.querySelector('.garland')).toBeNull()
    expect(container.querySelector('.snow')).toBeNull()
    expect(document.documentElement).not.toHaveAttribute('data-season')
    expect(screen.getByTestId('probe')).toHaveAttribute('data-active', 'false')
    // салют без снегу — проста нічога
    fireEvent.click(screen.getByTestId('probe'))
    expect(container.querySelector('.snow')).toBeNull()
  })

  it('у сезон вешае гірлянду над экранам, сыпле снег і пазначае <html>', () => {
    window.history.replaceState(null, '', '/')
    vi.setSystemTime(new Date(2026, 11, 31))
    const { container, unmount } = setup()
    expect(container.firstChild).toHaveClass('garland')
    expect(container.lastChild).toHaveClass('snow')
    expect(document.documentElement).toHaveAttribute('data-season', 'xmas')
    expect(screen.getByTestId('probe')).toHaveAttribute('data-active', 'true')
    expect(screen.getByTestId('probe')).toHaveAttribute('data-greeting', 'З Новым годам!')
    expect(stormFlakes()).toBe(0)
    unmount()
    expect(document.documentElement).not.toHaveAttribute('data-season')
  })

  it('параметр ?xmas уключае рэжым у любы дзень', () => {
    const { container } = setup()
    expect(container.querySelector('.garland')).not.toBeNull()
    expect(screen.getByTestId('probe')).toHaveAttribute('data-greeting', '')
  })

  it('ялінка: перазвон, вібрацыя і завіруха, якая сама сціхае', () => {
    setup()
    ring()
    expect(sounds.carol).toHaveBeenCalledTimes(1)
    expect(vibrate).toHaveBeenCalledWith(30)
    expect(stormFlakes()).toBe(STORM_FLAKES)
    act(() => vi.advanceTimersByTime(STORM_MS - 1))
    expect(stormFlakes()).toBe(STORM_FLAKES)
    act(() => vi.advanceTimersByTime(1))
    expect(stormFlakes()).toBe(0)
  })

  it('новы звон працягвае завіруху', () => {
    setup()
    ring()
    act(() => vi.advanceTimersByTime(STORM_MS - 100))
    ring()
    act(() => vi.advanceTimersByTime(STORM_MS - 100))
    expect(stormFlakes()).toBe(STORM_FLAKES)
    act(() => vi.advanceTimersByTime(100))
    expect(stormFlakes()).toBe(0)
  })

  it('без гуку і вібрацыі ялінка маўчыць, але снег сыплецца', () => {
    setup({ sound: false, vibration: false })
    ring()
    expect(sounds.carol).not.toHaveBeenCalled()
    expect(vibrate).not.toHaveBeenCalled()
    expect(stormFlakes()).toBe(STORM_FLAKES)
  })

  it('кожны трэці звон кліча калядную казу, і яна сама ўцякае', () => {
    const { container } = setup()
    ring(GOAT_EVERY - 1)
    expect(container.querySelector('.goat')).toBeNull()
    ring()
    const goat = container.querySelector('.goat')
    expect(goat).toHaveAttribute('aria-hidden', 'true')
    expect(goat).toHaveTextContent('Го-го-го, каза!')
    expect(goat).toHaveTextContent('Дзе каза ходзіць, там жыта родзіць')
    expect(goat.querySelector('.goat__wool')).not.toBeNull()
    expect(goat.querySelector('.goat__ribbon')).not.toBeNull()
    act(() => vi.advanceTimersByTime(GOAT_MS))
    expect(container.querySelector('.goat')).toBeNull()

    // і зноў — толькі праз тры звоны
    ring(GOAT_EVERY - 1)
    expect(container.querySelector('.goat')).toBeNull()
    ring()
    expect(container.querySelector('.goat')).not.toBeNull()
  })

  it('каза гаворыць і лацінкай', () => {
    const { container } = setup({ script: 'lat' })
    ring(GOAT_EVERY)
    expect(container.querySelector('.goat')).toHaveTextContent(toLatin('Го-го-го, каза!'))
  })

  it('націск на гірлянду мяняе рэжым мігцення і аддае ў руку', () => {
    const { container } = setup()
    const garland = container.querySelector('.garland')
    fireEvent.click(garland)
    expect(garland).toHaveAttribute('data-mode', '1')
    expect(vibrate).toHaveBeenCalledWith(30)
    expect(sounds.carol).not.toHaveBeenCalled()
  })

  it('з выключанай вібрацыяй гірлянда пераключаецца моўчкі', () => {
    const { container } = setup({ vibration: false })
    fireEvent.click(container.querySelector('.garland'))
    expect(container.querySelector('.garland')).toHaveAttribute('data-mode', '1')
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('снежны салют для экранаў: завіруха без гуку і казы', () => {
    const { container } = setup()
    fireEvent.click(screen.getByTestId('probe'))
    expect(stormFlakes()).toBe(STORM_FLAKES)
    expect(sounds.carol).not.toHaveBeenCalled()
    expect(container.querySelector('.goat')).toBeNull()
  })
})
