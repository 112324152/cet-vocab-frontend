import type { Word } from '../types/word'

export type ExpeditionSource = 'due' | 'new' | 'review'

export interface ExpeditionWord extends Word {
  source: ExpeditionSource
}

export interface ExpeditionBlueprint {
  targets: ExpeditionWord[]
}

export interface ExpeditionSummary {
  totalRuns: number
  victories: number
  bestCleared: number
  todayRuns: number
  currentStreak: number
  bestStreak: number
  totalQuestions: number
  firstTryCorrect: number
  wordsReviewed: number
  bestCombo: number
}

export interface ExpeditionRunPayload {
  clientRunId: string
  cleared: number
  victory: boolean
  hpRemaining: number
  questions: number
  firstTryCorrect: number
  maxCombo: number
  wordResults: Array<{ wordId: number; known: boolean }>
}

export type RelicId = 'ember' | 'bell' | 'edge' | 'shield' | 'tide' | 'wall'

export interface RelicDef {
  id: RelicId
  name: string
  glyph: string
  description: string
  tone: string
}

export const RELICS: Record<RelicId, RelicDef> = {
  ember: {
    id: 'ember',
    name: '余烬护符',
    glyph: '烬',
    description: '每场战斗第一次答错时，不掉生命。',
    tone: '#f59e0b',
  },
  bell: {
    id: 'bell',
    name: '回响铃',
    glyph: '铃',
    description: '每次答错后，回复 5 点生命。',
    tone: '#2dd4bf',
  },
  edge: {
    id: 'edge',
    name: '连击刻印',
    glyph: '锋',
    description: '连击每层的伤害加成从 +2 提升为 +4。',
    tone: '#fb7185',
  },
  shield: {
    id: 'shield',
    name: '守夜盾',
    glyph: '盾',
    description: '每场战斗开始时，获得 12 点护盾。',
    tone: '#60a5fa',
  },
  tide: {
    id: 'tide',
    name: '潮汐心',
    glyph: '潮',
    description: '每场战斗第一次达到 3 连击时，回复 10 点生命。',
    tone: '#38bdf8',
  },
  wall: {
    id: 'wall',
    name: '磐石契',
    glyph: '磐',
    description: '每次受到的伤害减少 2 点（最少 1 点）。',
    tone: '#a8a29e',
  },
}

export const RELIC_IDS = Object.keys(RELICS) as RelicId[]

export type EncounterArt = 'wisp' | 'golem' | 'lord'

export interface EncounterDef {
  art: EncounterArt
  place: string
  name: string
  tagline: string
  hp: number
  attack: number
}

export const ENCOUNTERS: EncounterDef[] = [
  {
    art: 'wisp',
    place: '幽径',
    name: '雾行妖',
    tagline: '它披着模糊的轮廓，想让你忘记来时的路。',
    hp: 40,
    attack: 7,
  },
  {
    art: 'golem',
    place: '回声台',
    name: '回声守卫',
    tagline: '它把遗忘的词，一遍一遍抛回给你。',
    hp: 56,
    attack: 10,
  },
  {
    art: 'lord',
    place: '忘川',
    name: '遗忘之主',
    tagline: '雾的源头守在这里，最后一盏灯正在暗下去。',
    hp: 68,
    attack: 14,
  },
]

export const MAX_HP = 100
export const CAMP_HEAL = 10
export const SHIELD_AMOUNT = 12
export const BASE_DAMAGE = 10
export const COMBO_STEP = 2
export const EDGE_COMBO_STEP = 4
export const MAX_COMBO_LAYERS = 5
export const ECHO_DELAY = 2
export const TARGET_COUNT = 16

export const SOURCE_LABELS: Record<ExpeditionSource, string> = {
  due: '待复习',
  new: '新词',
  review: '巩固',
}

export type QuestionKind = 'meaning' | 'word'

export interface QuestionChoice {
  id: string
  label: string
}

export interface Question {
  word: ExpeditionWord
  kind: QuestionKind
  prompt: string
  choices: QuestionChoice[]
  correctChoiceId: string
}

export function normalizeMeaning(raw: string): string {
  return raw.replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim()
}

export function primaryMeaning(word: Pick<Word, 'meanings'>): string {
  return normalizeMeaning(word.meanings[0] ?? '')
}

export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function choiceLabel(word: ExpeditionWord, kind: QuestionKind): string {
  return kind === 'meaning' ? primaryMeaning(word) : word.text
}

function orderChoices(
  choices: QuestionChoice[],
  correctChoiceId: string,
  rng: () => number,
): QuestionChoice[] {
  return shuffle(choices, rng).map((choice, index) => ({
    ...choice,
    id: choice.id === correctChoiceId ? 'correct' : `decoy-${choice.id}-${index}`,
  }))
}

export function buildQuestionSet(
  words: ExpeditionWord[],
  rng: () => number = Math.random,
): Question[] {
  const unique = words.filter(
    (word, index, list) =>
      primaryMeaning(word) !== '' && list.findIndex((item) => item.id === word.id) === index,
  )
  const ordered = shuffle(unique, rng)

  return ordered.map((word, index) => {
    // 大部分题看词选义，每三题穿插一道看义选词，两种回忆方向交错出现。
    const kind: QuestionKind = index % 3 === 2 ? 'word' : 'meaning'
    const correctLabel = choiceLabel(word, kind)
    const correctChoiceId = `correct-${word.id}`
    const choices: QuestionChoice[] = [
      { id: correctChoiceId, label: correctLabel },
    ]
    const seenLabels = new Set([correctLabel])

    for (const candidate of shuffle(ordered, rng)) {
      if (choices.length >= 4) break
      if (candidate.id === word.id) continue
      const label = choiceLabel(candidate, kind)
      if (label === '' || seenLabels.has(label)) continue
      seenLabels.add(label)
      choices.push({ id: `decoy-${candidate.id}`, label })
    }

    return {
      word,
      kind,
      prompt: kind === 'meaning' ? word.text : primaryMeaning(word),
      choices: orderChoices(choices, correctChoiceId, rng),
      correctChoiceId: 'correct',
    }
  })
}

export function reshuffleQuestion(
  question: Question,
  rng: () => number = Math.random,
): Question {
  return {
    ...question,
    choices: shuffle(question.choices, rng),
  }
}

export function pickRelicOptions(
  owned: readonly RelicId[],
  rng: () => number = Math.random,
): RelicDef[] {
  const available = RELIC_IDS.filter((id) => !owned.includes(id))
  return shuffle(available, rng).slice(0, 3).map((id) => RELICS[id])
}

export function correctDamage(comboBefore: number, hasEdge: boolean): number {
  const layers = Math.min(MAX_COMBO_LAYERS, Math.max(0, comboBefore))
  return BASE_DAMAGE + layers * (hasEdge ? EDGE_COMBO_STEP : COMBO_STEP)
}

export function incomingDamage(attack: number, hasWall: boolean): number {
  return Math.max(1, attack - (hasWall ? 2 : 0))
}

export function createRunId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
