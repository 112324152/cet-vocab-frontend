import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useExpedition } from './useExpedition'
import type { ActiveRun } from './useExpedition'
import { ENCOUNTERS, MAX_HP, TARGET_COUNT } from '../game/expedition'
import type {
  ExpeditionRunPayload,
  ExpeditionSummary,
  ExpeditionWord,
} from '../game/expedition'

function makeWords(count: number): ExpeditionWord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    text: `word${index + 1}`,
    phonetic: `phonetic${index + 1}`,
    meanings: [`含义 ${index + 1}`],
    example: '',
    level: 'CET4,CET6',
    source: index < 4 ? 'due' : 'new',
  }))
}

function emptySummary(): ExpeditionSummary {
  return {
    totalRuns: 0,
    victories: 0,
    bestCleared: 0,
    todayRuns: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalQuestions: 0,
    firstTryCorrect: 0,
    wordsReviewed: 0,
    bestCombo: 0,
  }
}

const words = makeWords(TARGET_COUNT)
let summary: ExpeditionSummary
let submitted: ExpeditionRunPayload[]
let blueprintCalls: number

function jsonResponse(data: unknown): Promise<Response> {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: async () => data,
  } as unknown as Response)
}

async function flushMicrotasks() {
  for (let i = 0; i < 8; i++) await Promise.resolve()
}

beforeEach(() => {
  vi.useFakeTimers()
  summary = emptySummary()
  submitted = []
  blueprintCalls = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/api/expedition/summary')) return jsonResponse(summary)
      if (url.endsWith('/api/expedition/blueprint')) {
        blueprintCalls += 1
        return jsonResponse({ targets: words })
      }
      if (url.endsWith('/api/expedition/runs')) {
        const payload = JSON.parse(String(init?.body)) as ExpeditionRunPayload
        submitted.push(payload)
        summary = {
          ...summary,
          totalRuns: summary.totalRuns + 1,
          victories: summary.victories + (payload.victory ? 1 : 0),
          bestCleared: Math.max(summary.bestCleared, payload.cleared),
          todayRuns: summary.todayRuns + 1,
          totalQuestions: summary.totalQuestions + payload.questions,
          firstTryCorrect: summary.firstTryCorrect + payload.firstTryCorrect,
          wordsReviewed: summary.wordsReviewed + payload.wordResults.length,
          bestCombo: Math.max(summary.bestCombo, payload.maxCombo),
        }
        return jsonResponse(summary)
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function loadedGame() {
  const game = useExpedition()
  await game.loadLobby()
  return game
}

async function startGame() {
  const game = await loadedGame()
  game.startRun()
  expect(game.view.value).toBe('battle')
  return game
}

function currentRun(game: ReturnType<typeof useExpedition>): ActiveRun {
  if (!game.run.value) throw new Error('No active run')
  return game.run.value
}

function viewNow(game: ReturnType<typeof useExpedition>): string {
  return game.view.value
}

function answerCorrect(game: ReturnType<typeof useExpedition>) {
  game.answer(currentRun(game).question.correctChoiceId)
}

function wrongChoiceId(run: ActiveRun): string {
  const choice = run.question.choices.find((item) => item.id !== run.question.correctChoiceId)
  if (!choice) throw new Error('No wrong choice')
  return choice.id
}

async function settle(ms = 2000) {
  await vi.advanceTimersByTimeAsync(ms)
  await flushMicrotasks()
}

async function playToEnd(game: ReturnType<typeof useExpedition>) {
  let guard = 0
  while (viewNow(game) === 'battle' && guard++ < 80) {
    answerCorrect(game)
    await settle()
    if (viewNow(game) === 'reward') {
      const options = currentRun(game).rewardOptions
      expect(options).toHaveLength(3)
      game.chooseRelic(options[0]!.id)
      expect(game.view.value).toBe('battle')
    }
  }
  await flushMicrotasks()
}

describe('useExpedition game flow', () => {
  it('loads the lobby and starts a run from the blueprint', async () => {
    const game = await loadedGame()

    expect(game.view.value).toBe('lobby')
    expect(game.summary.value).toEqual(emptySummary())
    expect(game.blueprint.value).toHaveLength(TARGET_COUNT)
    expect(blueprintCalls).toBe(1)

    game.startRun()

    expect(game.view.value).toBe('battle')
    expect(currentRun(game).hp).toBe(MAX_HP)
    expect(currentRun(game).bank).toHaveLength(TARGET_COUNT)
    expect(currentRun(game).question.choices).toHaveLength(4)
    expect(currentRun(game).feedback).toBeNull()
    game.dispose()
  })

  it('wins an all-correct run, persists once, and updates the summary', async () => {
    const game = await startGame()
    await playToEnd(game)

    expect(game.view.value).toBe('result')
    expect(game.submitting.value).toBe(false)
    expect(game.submitError.value).toBe('')
    expect(currentRun(game).outcome).toBe('victory')
    expect(currentRun(game).hp).toBeGreaterThan(0)
    expect(currentRun(game).maxCombo).toBeGreaterThanOrEqual(5)
    expect(submitted).toHaveLength(1)

    const payload = submitted[0]!
    expect(payload.victory).toBe(true)
    expect(payload.cleared).toBe(3)
    expect(payload.questions).toBeGreaterThanOrEqual(9)
    expect(payload.firstTryCorrect).toBe(payload.wordResults.length)
    expect(payload.wordResults.length).toBeLessThanOrEqual(TARGET_COUNT)
    expect(payload.wordResults.every((item) => item.known)).toBe(true)
    expect(payload.hpRemaining).toBeGreaterThan(0)
    expect(summary.totalRuns).toBe(1)
    expect(summary.victories).toBe(1)
    expect(summary.bestCleared).toBe(3)
    expect(game.summary.value).toEqual(summary)
    game.dispose()
  })

  it('a wrong answer costs HP, resets combo, requeues the word, and counts as unknown', async () => {
    const game = await startGame()
    const run = currentRun(game)
    const firstWordId = run.question.word.id
    const firstWordText = run.question.word.text

    game.answer(wrongChoiceId(run))

    expect(run.feedback?.kind).toBe('wrong')
    expect(run.hp).toBe(MAX_HP - ENCOUNTERS[0]!.attack)
    expect(run.combo).toBe(0)
    expect(run.enemyHp).toBe(ENCOUNTERS[0]!.hp)
    expect(run.answered).toBe(1)
    expect(run.firstTryCorrect).toBe(0)
    expect(run.firstAttempts[String(firstWordId)]).toBe(false)
    expect(run.queue.some((question) => question.word.id === firstWordId)).toBe(true)

    await settle()

    let guard = 0
    let sawEcho = false
    while (viewNow(game) === 'battle' && guard++ < 10) {
      if (currentRun(game).question.word.text === firstWordText) {
        sawEcho = true
        break
      }
      answerCorrect(game)
      await settle()
    }
    expect(sawEcho).toBe(true)
    game.dispose()
  })

  it('camp heals between encounters, then a defeat is submitted with zero HP', async () => {
    const game = await startGame()
    let run = currentRun(game)
    game.answer(wrongChoiceId(run))
    await settle()

    // 先故意错一次，再一路答对到营火：93 血应被治疗到 100，而非凭空加满或丢失。
    let guard = 0
    while (viewNow(game) === 'battle' && guard++ < 20) {
      answerCorrect(game)
      await settle()
    }
    expect(game.view.value).toBe('reward')
    run = currentRun(game)
    expect(run.rewardHeal).toBe(7)
    expect(run.hp).toBe(MAX_HP)
    game.chooseRelic(run.rewardOptions[0]!.id)
    await settle()

    // 第二场开始后一直答错，确认可以正常失败并写回本局作答。
    guard = 0
    while (viewNow(game) === 'battle' && guard++ < 80) {
      const active = currentRun(game)
      game.answer(wrongChoiceId(active))
      await settle()
    }
    expect(game.view.value).toBe('result')
    await flushMicrotasks()
    run = currentRun(game)
    expect(run.outcome).toBe('defeat')
    expect(run.hp).toBe(0)
    expect(run.encounterIndex).toBe(1)
    expect(submitted).toHaveLength(1)
    expect(submitted[0]!.victory).toBe(false)
    expect(submitted[0]!.cleared).toBe(1)
    expect(submitted[0]!.hpRemaining).toBe(0)
    expect(submitted[0]!.wordResults.some((item) => !item.known)).toBe(true)
    expect(game.summary.value?.totalRuns).toBe(1)
    expect(game.summary.value?.victories).toBe(0)
    game.dispose()
  })

  it('a picked shield relic absorbs the next encounter damage before HP', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0)
    const game = await startGame()

    let guard = 0
    while (viewNow(game) === 'battle' && guard++ < 20) {
      answerCorrect(game)
      await settle()
    }
    expect(game.view.value).toBe('reward')
    const shieldOption = currentRun(game).rewardOptions.find((relic) => relic.id === 'shield')
    expect(shieldOption).toBeDefined()
    game.chooseRelic('shield')
    await settle(0)

    const active = currentRun(game)
    expect(active.encounterIndex).toBe(1)
    expect(active.shield).toBe(12)
    const hpBefore = active.hp
    game.answer(wrongChoiceId(active))
    expect(active.shield).toBe(2)
    expect(active.hp).toBe(hpBefore)
    expect(active.feedback?.shieldAbsorbed).toBe(10)

    await settle()
    game.answer(wrongChoiceId(currentRun(game)))
    expect(currentRun(game).shield).toBe(0)
    expect(currentRun(game).hp).toBe(hpBefore - 8)
    randomSpy.mockRestore()
    game.dispose()
  })

  it('ember blocks only the first mistake of an encounter and wall softens hits', async () => {
    const game = await startGame()
    const run = currentRun(game)
    run.hp = 90
    run.relics.push('ember', 'wall')

    game.answer(wrongChoiceId(run))
    expect(run.feedback?.blockedByEmber).toBe(true)
    expect(run.hp).toBe(90)
    expect(run.emberUsed).toBe(true)

    await settle()
    const next = currentRun(game)
    game.answer(wrongChoiceId(next))
    expect(next.feedback?.blockedByEmber).toBe(false)
    expect(next.feedback?.hpLoss).toBe(5)
    expect(next.hp).toBe(85)
    game.dispose()
  })

  it('bell heals after damage and tide heals once when reaching a three-hit combo', async () => {
    const game = await startGame()
    let run = currentRun(game)
    run.hp = 90
    run.relics.push('bell', 'tide')

    game.answer(wrongChoiceId(run))
    expect(run.feedback?.hpLoss).toBe(7)
    expect(run.feedback?.heal).toBe(5)
    expect(run.hp).toBe(88)
    await settle()

    const hpBeforeTide = currentRun(game).hp
    for (let i = 0; i < 3; i++) {
      answerCorrect(game)
      await settle()
    }
    run = currentRun(game)
    expect(run.hp).toBe(hpBeforeTide + 10)
    expect(run.tideUsed).toBe(true)
    game.dispose()
  })
})
