<script setup lang="ts">
import { computed, watch } from 'vue'
import EnemyIllusion from './EnemyIllusion.vue'
import type { ActiveRun } from '../../composables/useExpedition'
import {
  ENCOUNTERS,
  MAX_HP,
  RELICS,
  SOURCE_LABELS,
  correctDamage,
  incomingDamage,
  primaryMeaning,
} from '../../game/expedition'
import { useSpeech } from '../../composables/useSpeech'

const props = defineProps<{ run: ActiveRun }>()
const emit = defineEmits<{ answer: [choiceId: string]; exit: [] }>()

const { speak, stop, speaking } = useSpeech()

const encounter = computed(() => ENCOUNTERS[props.run.encounterIndex] ?? ENCOUNTERS[0]!)
const question = computed(() => props.run.question)
const feedback = computed(() => props.run.feedback)
const hasWall = computed(() => props.run.relics.includes('wall'))
const hasEdge = computed(() => props.run.relics.includes('edge'))
const nextDamage = computed(() => correctDamage(props.run.combo, hasEdge.value))
const counterDamage = computed(() => incomingDamage(encounter.value.attack, hasWall.value))
const enemyPercent = computed(() => {
  const max = encounter.value.hp
  return `${Math.max(0, Math.min(100, (props.run.enemyHp / max) * 100))}%`
})
const hpPercent = computed(() =>
  `${Math.max(0, Math.min(100, (props.run.hp / MAX_HP) * 100))}%`,
)
const kindLabel = computed(() =>
  question.value.kind === 'meaning' ? '看词选义' : '看义选词',
)

watch(
  () => props.run.questionSeq,
  () => stop(),
)

function letter(index: number): string {
  return String.fromCharCode(65 + index)
}

function optionClass(choiceId: string, isCorrect: boolean) {
  const current = feedback.value
  if (!current) return ''
  if (isCorrect) return 'is-correct'
  if (current.selectedChoiceId === choiceId) return 'is-wrong'
  return 'is-dimmed'
}
</script>

<template>
  <div class="battle-screen">
    <div class="battle-topbar">
      <button type="button" class="exit-btn" @click="emit('exit')">
        <span aria-hidden="true">←</span> 撤离远征
      </button>
      <ol class="trail-steps" aria-label="远征进度">
        <li
          v-for="(item, index) in ENCOUNTERS"
          :key="item.place"
          :class="{
            done: index < run.encounterIndex,
            current: index === run.encounterIndex,
          }"
        >
          <span class="step-dot">{{ index < run.encounterIndex ? '✓' : index + 1 }}</span>
          <span class="step-name">{{ item.place }}</span>
        </li>
      </ol>
      <span class="topbar-count">已作答 {{ run.answered }} 题</span>
    </div>

    <section
      class="arena"
      :class="{
        'arena-hit': feedback?.kind === 'correct',
        'arena-wrong': feedback?.kind === 'wrong',
      }"
    >
      <div class="arena-stars" aria-hidden="true"></div>

      <div class="enemy-zone">
        <div
          class="enemy-actor"
          :class="{
            'is-hit': feedback?.kind === 'correct',
            'is-casting': feedback?.kind === 'wrong',
          }"
        >
          <EnemyIllusion :art="encounter.art" />
          <span
            v-if="feedback?.kind === 'correct'"
            :key="feedback.turn"
            class="damage-pop"
          >
            −{{ feedback.damage }}
          </span>
        </div>

        <div class="enemy-copy">
          <p class="enemy-kicker">
            第 {{ run.encounterIndex + 1 }} 境 · {{ encounter.place }}
          </p>
          <h2>{{ encounter.name }}</h2>
          <p class="enemy-tagline">{{ encounter.tagline }}</p>

          <div class="enemy-hp">
            <div class="hp-heading">
              <span>敌影灵息</span>
              <strong>{{ run.enemyHp }} <small>/ {{ encounter.hp }}</small></strong>
            </div>
            <div
              class="bar enemy-bar"
              role="progressbar"
              aria-label="敌影灵息"
              :aria-valuenow="run.enemyHp"
              aria-valuemin="0"
              :aria-valuemax="encounter.hp"
            >
              <span :style="{ width: enemyPercent }"></span>
            </div>
          </div>

          <div class="enemy-intent">
            <span class="intent-tag">反击</span>
            答错时受到 {{ counterDamage }} 点伤害
          </div>
        </div>
      </div>

      <Transition name="question" mode="out-in">
        <div :key="run.questionSeq" class="question-panel">
          <div class="question-head">
            <span class="kind-pill">{{ kindLabel }}</span>
            <span class="source-pill">{{ SOURCE_LABELS[question.word.source] }}</span>
          </div>

          <div v-if="question.kind === 'meaning'" class="word-prompt">
            <div class="word-line">
              <span class="big-word">{{ question.prompt }}</span>
              <button
                type="button"
                class="sound-btn"
                :class="{ playing: speaking }"
                aria-label="播放发音"
                @click="speak(question.word.id)"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="21"
                  height="21"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              </button>
            </div>
            <p v-if="question.word.phonetic" class="phonetic">
              {{ question.word.phonetic }}
            </p>
          </div>

          <div v-else class="meaning-prompt">
            <p class="prompt-caption">选出与释义对应的单词</p>
            <p class="big-meaning">{{ question.prompt }}</p>
          </div>

          <div
            class="choices"
            :class="{ 'choices-word': question.kind === 'word' }"
          >
            <button
              v-for="(choice, index) in question.choices"
              :key="choice.id"
              type="button"
              class="choice"
              :class="optionClass(choice.id, choice.id === question.correctChoiceId)"
              :disabled="Boolean(feedback)"
              @click="emit('answer', choice.id)"
            >
              <span class="choice-badge">
                {{
                  feedback && choice.id === question.correctChoiceId
                    ? '✓'
                    : feedback && feedback.selectedChoiceId === choice.id
                      ? '×'
                      : letter(index)
                }}
              </span>
              <span class="choice-label">{{ choice.label }}</span>
            </button>
          </div>

          <Transition name="feedback">
            <div
              v-if="feedback"
              class="feedback-box"
              :class="feedback.kind"
              aria-live="polite"
            >
              <div class="feedback-copy">
                <p
                  v-for="(message, index) in feedback.messages"
                  :key="message"
                  :class="index === 0 ? 'feedback-main' : 'feedback-sub'"
                >
                  {{ message }}
                </p>
              </div>
              <p
                v-if="feedback.kind === 'wrong'"
                class="feedback-answer"
              >
                <b>{{ question.word.text }}</b>
                <span v-if="question.word.phonetic">{{ question.word.phonetic }}</span>
                <span>{{ primaryMeaning(question.word) }}</span>
              </p>
            </div>
          </Transition>
        </div>
      </Transition>

      <footer class="player-hud">
        <div class="hud-main">
          <div class="hero-mark" aria-hidden="true">
            <span>灯</span>
          </div>
          <div class="hud-hp">
            <div class="hp-heading">
              <span>提灯人</span>
              <strong>{{ run.hp }} <small>/ {{ MAX_HP }}</small></strong>
            </div>
            <div
              class="bar player-bar"
              role="progressbar"
              aria-label="提灯人生命值"
              :aria-valuenow="run.hp"
              aria-valuemin="0"
              :aria-valuemax="MAX_HP"
            >
              <span :style="{ width: hpPercent }"></span>
            </div>
          </div>
          <div class="hud-stats">
            <span v-if="run.shield > 0" class="hud-chip shield-chip">
              护盾 <b>{{ run.shield }}</b>
            </span>
            <span class="hud-chip combo-chip" :class="{ hot: run.combo > 0 }">
              连击 <b>×{{ run.combo }}</b>
            </span>
            <span class="hud-chip next-chip">
              下一击 <b>{{ nextDamage }}</b>
            </span>
          </div>
        </div>

        <div v-if="run.relics.length > 0" class="relic-row">
          <span class="relic-row-label">行囊</span>
          <span
            v-for="relicId in run.relics"
            :key="relicId"
            class="relic-chip"
            :title="RELICS[relicId].description"
          >
            <i :style="{ color: RELICS[relicId].tone }">{{ RELICS[relicId].glyph }}</i>
            {{ RELICS[relicId].name }}
          </span>
        </div>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.battle-screen {
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: screen-in 0.35s ease both;
}

.battle-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 34px;
  padding: 0 4px;
}

.exit-btn {
  flex: 0 0 auto;
  border: 1px solid #e5e7eb;
  background: rgba(255, 255, 255, 0.7);
  color: #6b7280;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  transition: color 0.15s, border-color 0.15s, background-color 0.15s;
}

.exit-btn:hover {
  color: #374151;
  border-color: #d1d5db;
  background: #fff;
}

.trail-steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.trail-steps li {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  color: #9ca3af;
  font-size: 11px;
  white-space: nowrap;
}

.trail-steps li + li::before {
  content: '';
  width: 22px;
  height: 1px;
  margin-right: 4px;
  background: #d1d5db;
}

.trail-steps li.current { color: #111827; font-weight: 650; }
.trail-steps li.done { color: #b45309; }
.trail-steps li.done + li::before { background: #f59e0b; }

.step-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 19px;
  height: 19px;
  border-radius: 50%;
  border: 1px solid #d1d5db;
  font-size: 10px;
  line-height: 1;
  background: #fafafa;
}

.current .step-dot {
  color: #fff;
  background: #111827;
  border-color: #111827;
}

.done .step-dot {
  color: #92400e;
  background: #fef3c7;
  border-color: #fcd34d;
}

.topbar-count {
  flex: 0 0 auto;
  min-width: 64px;
  text-align: right;
  color: #9ca3af;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.arena {
  position: relative;
  overflow: hidden;
  padding: 28px 30px 22px;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  color: #f8fafc;
  background:
    radial-gradient(circle at 78% 2%, rgba(129, 140, 248, 0.25), transparent 30%),
    radial-gradient(circle at 12% 45%, rgba(45, 212, 191, 0.12), transparent 26%),
    linear-gradient(155deg, #091223 0%, #101c35 47%, #1c1b40 100%);
  box-shadow: 0 28px 70px -38px rgba(15, 23, 42, 0.65);
}

.arena::after {
  content: '';
  position: absolute;
  left: -10%;
  right: -10%;
  bottom: -95px;
  height: 180px;
  border-radius: 50%;
  background: rgba(2, 6, 23, 0.45);
  filter: blur(18px);
  pointer-events: none;
}

.arena-stars {
  position: absolute;
  inset: 0;
  opacity: 0.56;
  pointer-events: none;
  background-image:
    radial-gradient(1.2px 1.2px at 12% 18%, #e2e8f0 50%, transparent 51%),
    radial-gradient(1px 1px at 34% 10%, #cbd5e1 50%, transparent 51%),
    radial-gradient(1.4px 1.4px at 62% 16%, #fde68a 50%, transparent 51%),
    radial-gradient(1px 1px at 86% 34%, #cbd5e1 50%, transparent 51%),
    radial-gradient(1.2px 1.2px at 93% 11%, #e2e8f0 50%, transparent 51%),
    radial-gradient(1px 1px at 47% 4%, #e2e8f0 50%, transparent 51%),
    radial-gradient(1px 1px at 7% 62%, #cbd5e1 50%, transparent 51%);
  background-repeat: no-repeat;
  background-size: 100% 100%;
}

.enemy-zone {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 158px minmax(0, 1fr);
  align-items: center;
  gap: 22px;
  min-height: 156px;
  padding: 0 6px 18px;
}

.enemy-actor {
  position: relative;
  width: 158px;
  height: 158px;
  transform-origin: 50% 70%;
}

.enemy-actor.is-hit { animation: enemy-hit 0.46s ease; }
.enemy-actor.is-casting { animation: enemy-cast 0.6s ease; }

.damage-pop {
  position: absolute;
  top: 6px;
  right: -13px;
  color: #fde68a;
  font-size: 30px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  text-shadow: 0 3px 20px rgba(251, 191, 36, 0.55);
  animation: damage-rise 1.1s ease-out both;
  pointer-events: none;
  font-variant-numeric: tabular-nums;
}

.enemy-copy { min-width: 0; }

.enemy-kicker {
  margin: 0 0 4px;
  color: #a5b4fc;
  font-size: 11px;
  letter-spacing: 0.15em;
}

.enemy-copy h2 {
  margin: 0;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  color: #f8fafc;
  font-size: clamp(24px, 3.2vw, 31px);
  font-weight: 700;
  letter-spacing: 0.07em;
}

.enemy-tagline {
  margin: 6px 0 14px;
  color: #94a3b8;
  font-size: 12px;
  line-height: 1.6;
}

.hp-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
  color: #cbd5e1;
  font-size: 11px;
}

.hp-heading strong {
  color: #f8fafc;
  font-size: 13px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.hp-heading small {
  color: #94a3b8;
  font-size: 11px;
  font-weight: 400;
}

.bar {
  width: 100%;
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
}

.bar > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  transition: width 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.enemy-bar > span {
  background: linear-gradient(90deg, #fb7185, #fb923c 55%, #fcd34d);
  box-shadow: 0 0 14px rgba(251, 146, 60, 0.28);
}

.enemy-intent {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 10px;
  color: #94a3b8;
  font-size: 11px;
  line-height: 1.5;
}

.intent-tag {
  padding: 2px 7px;
  border-radius: 5px;
  color: #fda4af;
  background: rgba(244, 63, 94, 0.13);
  border: 1px solid rgba(251, 113, 133, 0.2);
  font-size: 10px;
  letter-spacing: 0.08em;
}

.question-panel {
  position: relative;
  z-index: 1;
  padding: 21px 24px 20px;
  border-radius: 20px;
  background: #f8fafc;
  color: #0f172a;
  box-shadow: 0 22px 50px -30px rgba(2, 6, 23, 0.9);
  border: 1px solid rgba(255, 255, 255, 0.78);
}

.question-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.kind-pill,
.source-pill {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1.4;
}

.kind-pill {
  color: #4338ca;
  background: #eef2ff;
  border: 1px solid #e0e7ff;
  font-weight: 650;
  letter-spacing: 0.04em;
}

.source-pill {
  color: #6b7280;
  border: 1px solid #e5e7eb;
  background: #fff;
}

.word-prompt,
.meaning-prompt {
  min-height: 83px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 2px 4px 12px;
}

.word-line {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  max-width: 100%;
}

.big-word {
  color: #0f172a;
  font-family: Georgia, 'Times New Roman', 'Noto Serif SC', serif;
  font-size: clamp(36px, 5vw, 48px);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: 0.01em;
  overflow-wrap: anywhere;
}

.phonetic {
  margin: 5px 0 0;
  color: #6b7280;
  font-size: 14px;
  letter-spacing: 0.01em;
}

.sound-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #eef2ff;
  color: #4f46e5;
  transition: background-color 0.15s, transform 0.15s;
}

.sound-btn:hover { background: #e0e7ff; transform: scale(1.04); }
.sound-btn.playing { background: #dbeafe; animation: sound-pulse 1s ease-in-out infinite; }

.prompt-caption {
  margin: 0 0 6px;
  color: #6b7280;
  font-size: 12px;
  letter-spacing: 0.03em;
}

.big-meaning {
  margin: 0;
  max-width: 660px;
  color: #0f172a;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: clamp(22px, 3vw, 28px);
  font-weight: 700;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.choice {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 53px;
  padding: 10px 13px;
  border: 1px solid #e2e8f0;
  border-radius: 13px;
  background: #fff;
  color: #1f2937;
  text-align: left;
  font-size: 14px;
  line-height: 1.55;
  transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease;
}

.choice:hover:not(:disabled) {
  border-color: #818cf8;
  background: #f5f7ff;
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(79, 70, 229, 0.09);
}

.choice:active:not(:disabled) { transform: translateY(0); }
.choice:disabled { cursor: default; }

.choice-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 25px;
  height: 25px;
  border-radius: 8px;
  color: #64748b;
  background: #f1f5f9;
  font-size: 11px;
  font-weight: 750;
  line-height: 1;
}

.choice-label { min-width: 0; }

.choices-word .choice {
  font-family: Georgia, 'Times New Roman', 'Noto Serif SC', serif;
  font-size: 18px;
  font-weight: 700;
}

.choice.is-correct {
  border-color: #34d399;
  background: #ecfdf5;
  color: #065f46;
  box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.12);
}

.choice.is-correct .choice-badge { color: #047857; background: #d1fae5; }

.choice.is-wrong {
  border-color: #fb7185;
  background: #fff1f2;
  color: #9f1239;
  animation: choice-shake 0.36s ease;
}

.choice.is-wrong .choice-badge { color: #be123c; background: #ffe4e6; }
.choice.is-dimmed { opacity: 0.47; }

.feedback-box {
  margin-top: 13px;
  padding: 11px 14px;
  border-radius: 11px;
  border: 1px solid transparent;
}

.feedback-box.correct { background: #f0fdf4; border-color: #bbf7d0; }
.feedback-box.wrong { background: #fff7ed; border-color: #fed7aa; }

.feedback-copy { display: flex; flex-direction: column; gap: 3px; }

.feedback-main {
  margin: 0;
  color: #14532d;
  font-size: 13px;
  font-weight: 700;
}

.feedback-box.wrong .feedback-main { color: #9a3412; }

.feedback-sub {
  margin: 0;
  color: #6b7280;
  font-size: 12px;
  line-height: 1.55;
}

.feedback-answer {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 3px 9px;
  margin: 8px 0 0;
  padding-top: 8px;
  border-top: 1px dashed rgba(154, 52, 18, 0.18);
  color: #7c2d12;
  font-size: 12px;
  line-height: 1.6;
}

.feedback-answer b {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 16px;
  color: #431407;
}

.feedback-answer span { color: #9a3412; }

.player-hud {
  position: relative;
  z-index: 1;
  margin-top: 16px;
  padding: 15px 4px 2px;
  border-top: 1px solid rgba(255, 255, 255, 0.09);
}

.hud-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.hero-mark {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 11px;
  border: 1px solid rgba(253, 230, 138, 0.3);
  color: #fcd34d;
  background: rgba(251, 191, 36, 0.1);
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;
  font-size: 19px;
  font-weight: 700;
}

.hud-hp { flex: 1 1 180px; min-width: 100px; }

.hud-hp .hp-heading { margin-bottom: 5px; color: #cbd5e1; }
.hud-hp .hp-heading strong { color: #f8fafc; }
.hud-hp .hp-heading small { color: #94a3b8; }

.player-bar { height: 7px; background: rgba(255, 255, 255, 0.1); }
.player-bar > span { background: linear-gradient(90deg, #fb7185, #fbbf24); }

.hud-stats {
  display: flex;
  flex: 0 1 auto;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.hud-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-radius: 7px;
  color: #a8b3c7;
  font-size: 11px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.hud-chip b { color: #f8fafc; font-size: 12px; font-weight: 700; }
.shield-chip { color: #93c5fd; border-color: rgba(96, 165, 250, 0.28); background: rgba(59, 130, 246, 0.1); }
.shield-chip b { color: #bfdbfe; }
.combo-chip.hot { color: #fda4af; border-color: rgba(251, 113, 133, 0.3); background: rgba(244, 63, 94, 0.11); }
.combo-chip.hot b { color: #ffe4e6; }
.next-chip { color: #fcd34d; border-color: rgba(251, 191, 36, 0.24); background: rgba(251, 191, 36, 0.08); }
.next-chip b { color: #fef3c7; }

.relic-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 11px;
}

.relic-row-label {
  margin-right: 2px;
  color: #64748b;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.relic-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px 3px 4px;
  border-radius: 999px;
  color: #cbd5e1;
  background: rgba(255, 255, 255, 0.07);
  font-size: 11px;
}

.relic-chip i {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.25);
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
}

/* Vue transitions */
.question-enter-active,
.question-leave-active { transition: opacity 0.16s ease, transform 0.16s ease; }
.question-enter-from { opacity: 0; transform: translateY(5px); }
.question-leave-to { opacity: 0; transform: translateY(-4px); }
.feedback-enter-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.feedback-enter-from { opacity: 0; transform: translateY(-4px); }

@keyframes screen-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes enemy-hit {
  0%, 100% { transform: translate(0, 0) rotate(0); filter: brightness(1); }
  18% { transform: translate(-8px, 2px) rotate(-3deg); filter: brightness(1.4) saturate(1.2); }
  38% { transform: translate(6px, -2px) rotate(2deg); filter: brightness(1.15); }
  60% { transform: translate(-3px, 1px) rotate(-1deg); filter: brightness(1.1); }
}

@keyframes enemy-cast {
  0%, 100% { transform: translateY(0) scale(1); }
  45% { transform: translateY(-8px) scale(1.04); filter: drop-shadow(0 0 24px rgba(248, 113, 113, 0.36)); }
}

@keyframes damage-rise {
  0% { opacity: 0; transform: translateY(12px) scale(0.8); }
  22% { opacity: 1; transform: translateY(0) scale(1.1); }
  70% { opacity: 1; transform: translateY(-15px) scale(1); }
  100% { opacity: 0; transform: translateY(-32px) scale(0.95); }
}

@keyframes choice-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  50% { transform: translateX(4px); }
  75% { transform: translateX(-2px); }
}

@keyframes sound-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}

@media (max-width: 760px) {
  .battle-topbar { padding: 0; }
  .topbar-count { display: none; }
  .exit-btn { font-size: 11px; padding: 5px 9px; }
  .trail-steps li { padding: 3px 4px; font-size: 10px; gap: 4px; }
  .trail-steps li + li::before { width: 9px; margin-right: 2px; }
  .step-dot { width: 17px; height: 17px; font-size: 9px; }
  .arena { padding: 20px 16px 17px; border-radius: 22px; }
  .enemy-zone { grid-template-columns: 108px minmax(0, 1fr); gap: 12px; min-height: 118px; padding-bottom: 14px; }
  .enemy-actor { width: 112px; height: 112px; margin-left: -4px; }
  .enemy-tagline { font-size: 11px; margin: 4px 0 9px; }
  .enemy-intent { font-size: 10px; gap: 5px; margin-top: 7px; }
  .damage-pop { right: -5px; font-size: 25px; }
  .question-panel { padding: 16px 14px 15px; border-radius: 16px; }
  .word-prompt, .meaning-prompt { min-height: 78px; padding-bottom: 10px; }
  .choices { grid-template-columns: 1fr; gap: 8px; }
  .choice { min-height: 49px; padding: 8px 11px; font-size: 13.5px; }
  .choices-word .choice { font-size: 17px; }
  .hud-main { gap: 8px; align-items: flex-start; flex-wrap: wrap; }
  .hero-mark { width: 32px; height: 32px; font-size: 17px; margin-top: 1px; }
  .hud-hp { flex: 1 1 130px; padding-top: 1px; }
  .hud-stats { flex: 1 0 100%; justify-content: flex-start; padding-left: 40px; margin-top: -2px; }
  .hud-chip { padding: 3px 7px; font-size: 10.5px; }
  .relic-row { margin-top: 8px; }
  .feedback-answer { font-size: 11.5px; }
}

@media (max-width: 380px) {
  .trail-steps .step-name { display: none; }
  .trail-steps li + li::before { width: 16px; }
  .arena { padding-left: 12px; padding-right: 12px; }
  .big-word { font-size: 34px; }
}

@media (prefers-reduced-motion: reduce) {
  .battle-screen,
  .enemy-actor.is-hit,
  .enemy-actor.is-casting,
  .damage-pop,
  .choice.is-wrong,
  .sound-btn.playing { animation: none; }
  .question-enter-active, .question-leave-active, .feedback-enter-active { transition: none; }
  .bar > span { transition: none; }
}
</style>
