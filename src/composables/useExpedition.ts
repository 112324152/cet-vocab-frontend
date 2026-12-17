import { ref } from 'vue'
import {
  CAMP_HEAL,
  ECHO_DELAY,
  ENCOUNTERS,
  MAX_HP,
  SHIELD_AMOUNT,
  buildQuestionSet,
  correctDamage,
  createRunId,
  incomingDamage,
  pickRelicOptions,
  reshuffleQuestion,
  shuffle,
} from '../game/expedition'
import type {
  ExpeditionSummary,
  ExpeditionWord,
  Question,
  RelicDef,
  RelicId,
} from '../game/expedition'
import {
  fetchExpeditionBlueprint,
  fetchExpeditionSummary,
  submitExpeditionRun,
} from '../game/expeditionApi'

export type ExpeditionView = 'loading' | 'lobby' | 'battle' | 'reward' | 'result' | 'error'

export interface ExpeditionFeedback {
  kind: 'correct' | 'wrong'
  selectedChoiceId: string
  damage: number
  shieldAbsorbed: number
  hpLoss: number
  blockedByEmber: boolean
  heal: number
  messages: string[]
  turn: number
}

export interface ActiveRun {
  id: string
  hp: number
  combo: number
  maxCombo: number
  encounterIndex: number
  enemyHp: number
  shield: number
  relics: RelicId[]
  emberUsed: boolean
  tideUsed: boolean
  question: Question
  questionSeq: number
  queue: Question[]
  bank: Question[]
  firstAttempts: Record<string, boolean>
  answered: number
  firstTryCorrect: number
  feedback: ExpeditionFeedback | null
  outcome: 'victory' | 'defeat' | null
  rewardOptions: RelicDef[]
  rewardHeal: number
}

function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return '请求失败，请检查网络后再试'
}

function hasAttempt(run: ActiveRun, wordId: number): boolean {
  return Object.prototype.hasOwnProperty.call(run.firstAttempts, String(wordId))
}

export function useExpedition() {
  const view = ref<ExpeditionView>('loading')
  const loadError = ref('')
  const actionError = ref('')
  const submitError = ref('')
  const summary = ref<ExpeditionSummary | null>(null)
  const blueprint = ref<ExpeditionWord[]>([])
  const run = ref<ActiveRun | null>(null)
  const submitting = ref(false)
  const starting = ref(false)

  let timer: ReturnType<typeof setTimeout> | null = null

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function scheduleAdvance(runId: string, turn: number, delay: number) {
    clearTimer()
    timer = setTimeout(() => {
      timer = null
      if (view.value !== 'battle') return
      const current = run.value
      if (!current || current.id !== runId || current.answered !== turn) return
      advance()
    }, delay)
  }

  function loadNextQuestion(active: ActiveRun) {
    if (active.queue.length === 0) {
      const refill = shuffle(active.bank).map((question) => reshuffleQuestion(question))
      if (refill.length > 1 && refill[0].word.id === active.question.word.id) {
        const first = refill.shift()
        if (first) refill.push(first)
      }
      active.queue = refill
    }
    const next = active.queue.shift()
    if (!next) throw new Error('词卷意外耗尽')
    active.question = next
    active.questionSeq += 1
    active.feedback = null
  }

  function startRunInternal() {
    if (blueprint.value.length === 0) {
      actionError.value = '今日词卷为空，请先学习几个词再来。'
      return
    }

    const bank = buildQuestionSet(blueprint.value)
    if (bank.length === 0) {
      actionError.value = '词卷里没有可用的词，请稍后重试。'
      return
    }

    clearTimer()
    actionError.value = ''
    submitError.value = ''
    const first = bank[0]
    if (!first) return

    run.value = {
      id: createRunId(),
      hp: MAX_HP,
      combo: 0,
      maxCombo: 0,
      encounterIndex: 0,
      enemyHp: ENCOUNTERS[0].hp,
      shield: 0,
      relics: [],
      emberUsed: false,
      tideUsed: false,
      question: first,
      questionSeq: 1,
      queue: bank.slice(1),
      bank,
      firstAttempts: {},
      answered: 0,
      firstTryCorrect: 0,
      feedback: null,
      outcome: null,
      rewardOptions: [],
      rewardHeal: 0,
    }
    view.value = 'battle'
  }

  async function loadLobby() {
    clearTimer()
    actionError.value = ''
    submitError.value = ''
    loadError.value = ''
    view.value = 'loading'
    run.value = null

    try {
      const [nextSummary, nextBlueprint] = await Promise.all([
        fetchExpeditionSummary(),
        fetchExpeditionBlueprint(),
      ])
      summary.value = nextSummary
      blueprint.value = nextBlueprint.targets
      view.value = 'lobby'
    } catch (error) {
      loadError.value = messageOf(error)
      view.value = 'error'
    }
  }

  function startRun() {
    if (view.value !== 'lobby') return
    startRunInternal()
  }

  function answer(choiceId: string) {
    const active = run.value
    if (view.value !== 'battle' || !active || active.feedback) return

    const question = active.question
    const choice = question.choices.find((item) => item.id === choiceId)
    if (!choice) return

    const correct = choiceId === question.correctChoiceId
    const encounter = ENCOUNTERS[active.encounterIndex]
    if (!encounter) return

    const firstAttempt = !hasAttempt(active, question.word.id)
    active.answered += 1
    const turn = active.answered

    if (firstAttempt) {
      active.firstAttempts[String(question.word.id)] = correct
      if (correct) active.firstTryCorrect += 1
    }

    if (correct) {
      const hasEdge = active.relics.includes('edge')
      const damage = correctDamage(active.combo, hasEdge)
      active.enemyHp = Math.max(0, active.enemyHp - damage)
      active.combo += 1
      active.maxCombo = Math.max(active.maxCombo, active.combo)

      const messages = [`命中 · 造成 ${damage} 点伤害`]
      let heal = 0
      if (
        active.combo >= 3 &&
        active.relics.includes('tide') &&
        !active.tideUsed
      ) {
        active.tideUsed = true
        heal = Math.min(10, MAX_HP - active.hp)
        active.hp += heal
        messages.push(
          heal > 0 ? `潮汐心回响 · 生命 +${heal}` : '潮汐心回响 · 生命已满',
        )
      }

      active.feedback = {
        kind: 'correct',
        selectedChoiceId: choice.id,
        damage,
        shieldAbsorbed: 0,
        hpLoss: 0,
        blockedByEmber: false,
        heal,
        messages,
        turn,
      }
      scheduleAdvance(active.id, turn, 1350)
      return
    }

    let incoming = incomingDamage(encounter.attack, active.relics.includes('wall'))
    const messages: string[] = []
    let blockedByEmber = false

    if (active.relics.includes('ember') && !active.emberUsed) {
      active.emberUsed = true
      blockedByEmber = true
      incoming = 0
      messages.push('余烬护符抵住了这一击')
    }

    const shieldAbsorbed = Math.min(active.shield, incoming)
    active.shield -= shieldAbsorbed
    const hpLoss = Math.min(active.hp, incoming - shieldAbsorbed)
    active.hp -= hpLoss

    if (!blockedByEmber) {
      if (shieldAbsorbed > 0 && hpLoss === 0) {
        messages.push(`守夜盾吸收了全部 ${shieldAbsorbed} 点伤害`)
      } else if (shieldAbsorbed > 0) {
        messages.push(`守夜盾吸收 ${shieldAbsorbed} 点，生命 -${hpLoss}`)
      } else {
        messages.push(`受到 ${hpLoss} 点伤害`)
      }
    }

    let heal = 0
    if (active.relics.includes('bell') && active.hp > 0) {
      heal = Math.min(5, MAX_HP - active.hp)
      active.hp += heal
      if (heal > 0) messages.push(`回响铃抚平伤口 · 生命 +${heal}`)
    }

    active.combo = 0
    messages.push('这个词会稍后再次出现')
    active.queue.splice(
      Math.min(ECHO_DELAY, active.queue.length),
      0,
      reshuffleQuestion(question),
    )
    active.feedback = {
      kind: 'wrong',
      selectedChoiceId: choice.id,
      damage: 0,
      shieldAbsorbed,
      hpLoss,
      blockedByEmber,
      heal,
      messages,
      turn,
    }
    scheduleAdvance(active.id, turn, 1950)
  }

  function advance() {
    const active = run.value
    if (!active) return
    active.feedback = null

    if (active.enemyHp <= 0) {
      if (active.encounterIndex >= ENCOUNTERS.length - 1) {
        finishRun('victory')
        return
      }

      active.rewardHeal = Math.min(CAMP_HEAL, MAX_HP - active.hp)
      active.hp += active.rewardHeal
      active.rewardOptions = pickRelicOptions(active.relics)
      view.value = 'reward'
      return
    }

    if (active.hp <= 0) {
      finishRun('defeat')
      return
    }

    try {
      loadNextQuestion(active)
    } catch (error) {
      actionError.value = messageOf(error)
      view.value = 'error'
      run.value = null
    }
  }

  function chooseRelic(relicId: RelicId) {
    const active = run.value
    if (
      view.value !== 'reward' ||
      !active ||
      active.relics.includes(relicId) ||
      !active.rewardOptions.some((relic) => relic.id === relicId)
    ) {
      return
    }

    active.relics.push(relicId)
    active.rewardOptions = []
    active.encounterIndex += 1
    const nextEncounter = ENCOUNTERS[active.encounterIndex]
    if (!nextEncounter) return
    active.enemyHp = nextEncounter.hp
    active.shield = active.relics.includes('shield') ? SHIELD_AMOUNT : 0
    active.emberUsed = false
    active.tideUsed = false

    try {
      loadNextQuestion(active)
    } catch (error) {
      actionError.value = messageOf(error)
      view.value = 'error'
      run.value = null
      return
    }
    view.value = 'battle'
  }

  function finishRun(outcome: 'victory' | 'defeat') {
    const active = run.value
    if (!active) return
    clearTimer()
    active.feedback = null
    active.outcome = outcome
    view.value = 'result'
    void submitCurrentRun()
  }

  async function submitCurrentRun() {
    const active = run.value
    if (!active || submitting.value) return

    submitting.value = true
    submitError.value = ''
    try {
      const payload = {
        clientRunId: active.id,
        cleared: active.outcome === 'victory' ? 3 : active.encounterIndex,
        victory: active.outcome === 'victory',
        hpRemaining: active.hp,
        questions: active.answered,
        firstTryCorrect: active.firstTryCorrect,
        maxCombo: active.maxCombo,
        wordResults: Object.entries(active.firstAttempts).map(([wordId, known]) => ({
          wordId: Number(wordId),
          known,
        })),
      }
      summary.value = await submitExpeditionRun(payload)
    } catch (error) {
      submitError.value = messageOf(error)
    } finally {
      submitting.value = false
    }
  }

  async function restartRun() {
    if (
      view.value !== 'result' ||
      submitting.value ||
      starting.value ||
      submitError.value
    ) {
      return
    }
    starting.value = true
    actionError.value = ''
    try {
      const nextBlueprint = await fetchExpeditionBlueprint()
      blueprint.value = nextBlueprint.targets
      startRunInternal()
    } catch (error) {
      actionError.value = messageOf(error)
    } finally {
      starting.value = false
    }
  }

  async function returnToLobby() {
    if (submitting.value || submitError.value) return
    await loadLobby()
  }

  function abandonRun() {
    if (view.value !== 'battle' && view.value !== 'reward') return
    clearTimer()
    run.value = null
    actionError.value = ''
    view.value = 'lobby'
  }

  function dispose() {
    clearTimer()
  }

  return {
    view,
    loadError,
    actionError,
    submitError,
    summary,
    blueprint,
    run,
    submitting,
    starting,
    loadLobby,
    startRun,
    answer,
    chooseRelic,
    retrySubmit: submitCurrentRun,
    restartRun,
    returnToLobby,
    abandonRun,
    dispose,
  }
}
