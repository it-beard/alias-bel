import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import Snow, { FLAKES, STORM_FLAKES } from './Snow.jsx'

const styles = (container, selector) => [...container.querySelectorAll(selector)].map((flake) => flake.getAttribute('style'))

describe('Snow', () => {
  it('сыпле ціхі снег, схаваны ад чытачоў экрана', () => {
    const { container } = render(<Snow />)
    expect(container.querySelector('.snow')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.snow__flake')).toHaveLength(FLAKES)
    expect(container.querySelectorAll('.snow__flake--storm')).toHaveLength(0)
  })

  it('кожная сняжынка мае сваё месца, памер і хуткасць', () => {
    const { container } = render(<Snow />)
    const all = styles(container, '.snow__flake')
    for (const style of all) {
      expect(style).toMatch(/--x: [\d.]+%/)
      expect(style).toMatch(/--size: [3-6]px/)
      expect(style).toMatch(/--fall: [\d.]+s/)
      // адмоўная затрымка: снег ужо ідзе, калі старонка адкрылася
      expect(style).toMatch(/--delay: -[\d.]+s/)
    }
    expect(new Set(all).size).toBe(FLAKES)
  })

  it('снег аднолькавы пры кожным рэндэры', () => {
    const first = styles(render(<Snow />).container, '.snow__flake')
    const second = styles(render(<Snow />).container, '.snow__flake')
    expect(second).toEqual(first)
  })

  it('завіруха дадае порцыю сняжынак, што падаюць адзін раз', () => {
    const { container, rerender } = render(<Snow storm={1} />)
    expect(container.querySelectorAll('.snow__flake--storm')).toHaveLength(STORM_FLAKES)
    expect(container.querySelectorAll('.snow__flake')).toHaveLength(FLAKES + STORM_FLAKES)
    for (const style of styles(container, '.snow__flake--storm')) expect(style).toMatch(/--delay: [\d.]+s/)

    // новая завіруха — новыя элементы: анімацыя пачынаецца нанова
    const before = container.querySelector('.snow__flake--storm')
    rerender(<Snow storm={2} />)
    expect(container.querySelector('.snow__flake--storm')).not.toBe(before)

    rerender(<Snow storm={0} />)
    expect(container.querySelectorAll('.snow__flake--storm')).toHaveLength(0)
  })
})
