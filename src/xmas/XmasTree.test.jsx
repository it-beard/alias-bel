import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Forest, TreeButton, XmasTree } from './XmasTree.jsx'
import { XmasContext } from './context.js'
import { ScriptContext } from '../i18n/script.js'
import { toLatin } from '../i18n/latin.js'

describe('XmasTree', () => {
  it('малюе ялінку пластамі: камель, ігліца, зорка і тры колеры агеньчыкаў', () => {
    const { container } = render(<XmasTree size={45} className="big" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveClass('xtree', 'big')
    expect(svg).toHaveAttribute('viewBox', '0 0 15 15')
    expect(svg).toHaveAttribute('width', '45')
    expect(svg).toHaveAttribute('height', '45')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    for (const layer of ['trunk', 'needles', 'star']) expect(svg.querySelector(`.xtree__${layer}`)).not.toBeNull()
    expect(svg.querySelectorAll('.xtree__light')).toHaveLength(3)
    svg.querySelectorAll('path').forEach((path) => expect(path.getAttribute('d')).not.toBe(''))
  })
})

describe('TreeButton', () => {
  const setup = (script = 'cyr') => {
    const ringTree = vi.fn()
    render(
      <ScriptContext.Provider value={script}>
        <XmasContext.Provider value={{ active: true, greeting: null, ringTree, celebrate: vi.fn() }}>
          <TreeButton />
        </XmasContext.Provider>
      </ScriptContext.Provider>,
    )
    return { ringTree }
  }

  it('кожны націск звоніць і трасе ялінку', () => {
    const { ringTree } = setup()
    const button = screen.getByRole('button', { name: 'Калядная ялінка' })
    expect(button.querySelector('.xtree')).not.toHaveClass('is-ringing')
    fireEvent.click(button)
    expect(ringTree).toHaveBeenCalledTimes(1)
    const shaken = button.querySelector('.xtree')
    expect(shaken).toHaveClass('is-ringing')
    // новы націск — новы элемент: анімацыя пачынаецца нанова
    fireEvent.click(button)
    expect(ringTree).toHaveBeenCalledTimes(2)
    expect(button.querySelector('.xtree')).not.toBe(shaken)
  })

  it('у лацінцы подпіс транслітаруецца', () => {
    setup('lat')
    expect(screen.getByRole('button', { name: toLatin('Калядная ялінка') })).toBeInTheDocument()
  })

  it('па-за калядным рэжымам націск нічога не ламае', () => {
    render(<TreeButton />)
    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Калядная ялінка' }))).not.toThrow()
  })
})

describe('Forest', () => {
  it('стужка з трох ялінак і сняжынак — толькі ўпрыгажэнне', () => {
    const { container } = render(<Forest />)
    const forest = container.querySelector('.forest')
    expect(forest).toHaveAttribute('aria-hidden', 'true')
    expect(forest.querySelectorAll('.xtree')).toHaveLength(3)
    expect(forest.querySelectorAll('.forest__flake')).toHaveLength(4)
  })
})
