import { describe, expect, it } from 'vitest'
import {
  ENCOUNTERS,
  MAX_HP,
  RELIC_IDS,
  RELICS,
  TARGET_COUNT,
  buildQuestionSet,
  correctDamage,
  incomingDamage,
  normalizeMeaning,
  pickRelicOptions,
  primaryMeaning,
  reshuffleQuestion,
  shuffle,
} from './expedition'
import type { ExpeditionWord } from './expedition'

function makeWords(count: number): ExpeditionWord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    text: `word${index + 1}`,
    phonetic: `phonetic${index + 1}`,
    meanings: [`含义 ${index + 1}`],
    example: '',
    level: 'CET4,CET6',
    source: index % 2 === 0 ? 'due' : 'new',
  }))
}

describe('expedition question builder', () => {
  it('builds one question for each target, each with four unique choices and one answer', () => {
    const questions = buildQuestionSet(makeWords(TARGET_COUNT))

    expect(questions).toHaveLength(TARGET_COUNT)
    for (const question of questions) {
      expect(question.choices).toHaveLength(4)
      expect(new Set(question.choices.map((choice) => choice.label)).size).toBe(4)
      expect(question.choices.filter((choice) => choice.id === 'correct')).toHaveLength(1)
      expect(question.correctChoiceId).toBe('correct')
    }
  })

  it('mixes meaning and word prompts and uses the right labels', () => {
    const questions = buildQuestionSet(makeWords(TARGET_COUNT))
    const meaningQuestions = questions.filter((question) => question.kind === 'meaning')
    const wordQuestions = questions.filter((question) => question.kind === 'word')

    expect(meaningQuestions.length).toBe(11)
    expect(wordQuestions.length).toBe(5)
    for (const question of meaningQuestions) {
      expect(question.prompt).toBe(question.word.text)
      const bankMeanings = makeWords(TARGET_COUNT).map(primaryMeaning)
      expect(question.choices.every((choice) => bankMeanings.includes(choice.label))).toBe(true)
    }
    for (const question of wordQuestions) {
      expect(question.prompt).toBe(primaryMeaning(question.word))
      expect(question.choices.map((choice) => choice.label)).toContain(question.word.text)
    }
  })

  it('skips words without a meaning and duplicates', () => {
    const words = makeWords(5)
    words[0]!.meanings = ['   ']
    const questions = buildQuestionSet([...words, { ...words[1]! }])

    expect(questions).toHaveLength(4)
    expect(questions.some((question) => question.word.id === 1)).toBe(false)
  })

  it('keeps the correct answer when shuffling a requeued question', () => {
    const question = buildQuestionSet(makeWords(4))[0]!
    const requeued = reshuffleQuestion(question, () => 0.42)

    expect(requeued.choices).toHaveLength(question.choices.length)
    expect(requeued.choices.find((choice) => choice.id === 'correct')?.label).toBe(
      question.choices.find((choice) => choice.id === 'correct')?.label,
    )
    expect(requeued.correctChoiceId).toBe('correct')
  })

  it('shuffle is deterministic for a supplied random function', () => {
    const input = [1, 2, 3, 4, 5]
    const fakeRng = () => 0.5
    expect(shuffle(input, fakeRng)).toEqual(shuffle(input, fakeRng))
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
})

describe('expedition numbers', () => {
  it('adds combo damage and respects the combo cap', () => {
    expect(correctDamage(0, false)).toBe(10)
    expect(correctDamage(1, false)).toBe(12)
    expect(correctDamage(5, false)).toBe(20)
    expect(correctDamage(6, false)).toBe(20)
    expect(correctDamage(5, true)).toBe(30)
  })

  it('reduces incoming damage but never below one', () => {
    const attacks = ENCOUNTERS.map((encounter) => encounter.attack)
    for (const attack of attacks) {
      expect(incomingDamage(attack, false)).toBe(attack)
      expect(incomingDamage(attack, true)).toBe(attack - 2)
    }
    expect(incomingDamage(1, true)).toBe(1)
  })

  it('starts with a sane player and three escalating encounters', () => {
    expect(MAX_HP).toBe(100)
    expect(ENCOUNTERS).toHaveLength(3)
    expect(ENCOUNTERS[0]!.hp).toBeLessThan(ENCOUNTERS[1]!.hp)
    expect(ENCOUNTERS[1]!.hp).toBeLessThan(ENCOUNTERS[2]!.hp)
    expect(ENCOUNTERS[0]!.attack).toBeLessThan(ENCOUNTERS[1]!.attack)
    expect(ENCOUNTERS[1]!.attack).toBeLessThan(ENCOUNTERS[2]!.attack)
  })

  it('offers only unowned relics, up to three', () => {
    const base = pickRelicOptions([])
    expect(base).toHaveLength(3)
    expect(new Set(base.map((relic) => relic.id)).size).toBe(3)

    const almostAll = RELIC_IDS.slice(0, 4)
    const rest = pickRelicOptions(almostAll)
    expect(rest).toHaveLength(2)
    expect(rest.every((relic) => !almostAll.includes(relic.id))).toBe(true)
    expect(rest.every((relic) => RELICS[relic.id].glyph.length > 0)).toBe(true)
  })

  it('normalizes ECDICT literal newlines and whitespace', () => {
    expect(normalizeMeaning('  含义一\\n含义二  ')).toBe('含义一 含义二')
    expect(primaryMeaning({ meanings: ['  '] })).toBe('')
  })
})
