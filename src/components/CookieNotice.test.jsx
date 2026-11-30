import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import CookieNotice from './CookieNotice.jsx'
import { ScriptContext } from '../i18n/script.js'

describe('CookieNotice', () => {
  it('тлумачыць, навошта кукі, і дае аднолькавыя кнопкі адмовы і згоды', () => {
    const onDecide = vi.fn()
    render(<CookieNotice onDecide={onDecide} />)
    const notice = screen.getByRole('region', { name: 'Кукі для статыстыкі' })
    expect(notice).toHaveTextContent('Google Analytics')
    expect(notice).toHaveTextContent('Без вашай згоды яны не ставяцца')
    expect(notice).toHaveTextContent('Змяніць выбар можна ў наладах')

    const [decline, allow] = within(notice).getAllByRole('button')
    expect(decline).toHaveTextContent('Адмовіцца')
    expect(allow).toHaveTextContent('Дазволіць')
    expect(decline.className).toBe(allow.className)

    fireEvent.click(decline)
    expect(onDecide).toHaveBeenLastCalledWith('denied')
    fireEvent.click(allow)
    expect(onDecide).toHaveBeenLastCalledWith('granted')
    expect(onDecide).toHaveBeenCalledTimes(2)
  })

  it('у рэжыме лацінкі', () => {
    render(
      <ScriptContext.Provider value="lat">
        <CookieNotice onDecide={() => {}} />
      </ScriptContext.Provider>,
    )
    expect(screen.getByRole('region', { name: 'Kuki dla statystyki' })).toHaveTextContent('Google Analytics')
    expect(screen.getByRole('button', { name: 'Admovicca' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dazvolić' })).toBeInTheDocument()
  })
})
