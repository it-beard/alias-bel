import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import Garland, { GARLAND_MODES } from './Garland.jsx'

describe('Garland', () => {
  it('малюе дрот і чатыры слаі лямпачак, схаваныя ад чытачоў экрана', () => {
    const { container } = render(<Garland />)
    const garland = container.querySelector('.garland')
    expect(garland).toHaveAttribute('aria-hidden', 'true')
    expect(garland).toHaveAttribute('data-mode', '0')
    expect(garland.querySelectorAll('pattern')).toHaveLength(5)
    expect(garland.querySelectorAll('.garland__lamps')).toHaveLength(4)
    // кожны слой бярэ свой узор
    for (const lamp of ['a', 'b', 'c', 'd']) {
      expect(garland.querySelector(`#garland-${lamp} .garland__lamp--${lamp}`)).not.toBeNull()
      expect(garland.querySelector(`.garland__lamps--${lamp}`)).toHaveAttribute('fill', `url(#garland-${lamp})`)
    }
  })

  it('націск пераключае рэжымы мігцення па крузе', () => {
    const onTap = vi.fn()
    const { container } = render(<Garland onTap={onTap} />)
    const garland = container.querySelector('.garland')
    const seen = []
    for (let i = 0; i < GARLAND_MODES; i++) {
      fireEvent.click(garland)
      seen.push(garland.getAttribute('data-mode'))
    }
    expect(seen).toEqual(['1', '2', '3', '0'])
    expect(onTap).toHaveBeenCalledTimes(GARLAND_MODES)
  })

  it('працуе і без onTap', () => {
    const { container } = render(<Garland />)
    expect(() => fireEvent.click(container.querySelector('.garland'))).not.toThrow()
  })
})
