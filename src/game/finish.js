import { points, rounds } from './plural.js'

/**
 * Падсумаванне скончанай партыі — адно і для фінальнага экрана, і для карткі, якой дзеляцца.
 * Тэксты кірыліцай: у лацінку іх пераводзіць той, хто паказвае.
 */
export function finishSummary(state) {
  const sorted = [...state.teams].sort((a, b) => b.score - a.score)
  const best = sorted[0]
  const draw = sorted.length > 1 && sorted[1].score === best.score
  const solo = sorted.length === 1
  const reached = best.score >= state.settings.targetScore
  return {
    sorted,
    best,
    draw,
    solo,
    eyebrow: draw ? 'Нічыя' : solo ? (reached ? 'Мэта дасягнута' : 'Вынік') : 'Перамога',
    title: draw ? 'Роўны рахунак' : best.name,
    score: `${points(best.score)} за ${rounds(best.roundsPlayed ?? state.roundNo)}`,
  }
}
