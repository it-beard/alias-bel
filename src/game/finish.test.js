import { describe, expect, it } from 'vitest'
import { finishSummary } from './finish.js'
import { initialState, makeTeams } from './gameState.js'
import { fixedTeams } from '../test/fixtures.js'

const finished = (overrides) => ({ ...initialState, screen: 'finish', roundNo: 4, ...overrides })

describe('finishSummary', () => {
  it('пераможца — каманда з найбольшым лікам, табліца адсартаваная', () => {
    const summary = finishSummary(finished({ teams: fixedTeams(3, [12, 31, 20]) }))
    expect(summary.sorted.map((team) => team.score)).toEqual([31, 20, 12])
    expect(summary.best.name).toBe('Крынж Еўфрасінні')
    expect(summary).toMatchObject({ draw: false, solo: false, eyebrow: 'Перамога', title: 'Крынж Еўфрасінні', score: '31 ачко за 4 раунды' })
  })

  it('не мяняе парадак каманд у стане гульні', () => {
    const teams = fixedTeams(3, [12, 31, 20])
    finishSummary(finished({ teams }))
    expect(teams.map((team) => team.score)).toEqual([12, 31, 20])
  })

  it('роўны лік у лідараў — нічыя без пераможцы ў загалоўку', () => {
    const teams = makeTeams(2).map((team) => ({ ...team, score: 30 }))
    expect(finishSummary(finished({ teams }))).toMatchObject({ draw: true, eyebrow: 'Нічыя', title: 'Роўны рахунак', score: '30 ачкоў за 4 раунды' })
  })

  it('сола: мэта дасягнута або проста вынік', () => {
    const solo = (score) => finishSummary(finished({ teams: fixedTeams(1, [score]) }))
    expect(solo(30)).toMatchObject({ solo: true, draw: false, eyebrow: 'Мэта дасягнута', title: 'Вусы Мулявіна' })
    expect(solo(3)).toMatchObject({ solo: true, eyebrow: 'Вынік', score: '3 ачкі за 4 раунды' })
  })

  it('пры датэрміновым завяршэнні лічыць толькі згуляныя раунды', () => {
    const teams = fixedTeams(1, [7]).map((team) => ({ ...team, roundsPlayed: 1 }))
    expect(finishSummary(finished({ roundNo: 2, teams })).score).toBe('7 ачкоў за 1 раунд')
  })
})
