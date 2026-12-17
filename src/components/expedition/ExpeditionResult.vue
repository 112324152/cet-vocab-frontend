<script setup lang="ts">
import { computed } from 'vue'
import type { ActiveRun } from '../../composables/useExpedition'
import type { ExpeditionSummary } from '../../game/expedition'
import { ENCOUNTERS, MAX_HP, primaryMeaning } from '../../game/expedition'

const props = defineProps<{
  run: ActiveRun
  summary: ExpeditionSummary | null
  submitting: boolean
  error: string
  starting: boolean
  actionError: string
}>()

const emit = defineEmits<{
  retry: []
  restart: []
  lobby: []
}>()

const victory = computed(() => props.run.outcome === 'victory')
const reviewed = computed(() => Object.keys(props.run.firstAttempts).length)
const echoCount = computed(() => Math.max(0, props.run.answered - reviewed.value))
const firstAccuracy = computed(() =>
  reviewed.value > 0
    ? Math.round((props.run.firstTryCorrect * 100) / reviewed.value)
    : 0,
)
const wrongWords = computed(() =>
  props.run.bank
    .filter((question) => props.run.firstAttempts[String(question.word.id)] === false)
    .map((question) => question.word),
)
const lostAt = computed(
  () => ENCOUNTERS[props.run.encounterIndex]?.place ?? ENCOUNTERS[0]!.place,
)
const busy = computed(() => props.submitting || props.starting)
const blocked = computed(() => Boolean(props.error) || busy.value)
</script>

<template>
  <div class="result-screen" :class="victory ? 'victory' : 'defeat'">
    <div class="result-topline">
      <span>远征结算</span>
      <span v-if="summary" class="result-streak">
        连续出征 {{ summary.currentStreak }} 天
      </span>
    </div>

    <section class="result-hero">
      <span class="hero-glyph" aria-hidden="true">{{ victory ? '明' : '夜' }}</span>
      <div class="hero-copy">
        <p class="result-kicker">
          {{ victory ? '征途完成 · 三境皆明' : `征途暂歇 · 停在第 ${run.encounterIndex + 1} 境` }}
        </p>
        <h1>{{ victory ? '雾散，灯又亮了。' : '夜还长，灯没灭。' }}</h1>
        <p v-if="victory" class="result-lead">
          你穿过了三处迷雾。被遗忘的词重新有了名字，今日的灯也重新亮起。
        </p>
        <p v-else class="result-lead">
          {{ lostAt }}的风很重，但每一次作答都已经留下来。
          看一眼没接住的词，下次它们会在回响里等你。
        </p>
      </div>

      <div class="result-stats">
        <div class="result-stat">
          <span class="stat-key">首次正确率</span>
          <strong>{{ firstAccuracy }}<small>%</small></strong>
          <span class="stat-sub">{{ run.firstTryCorrect }} / {{ reviewed }} 词一次答对</span>
        </div>
        <div class="result-stat">
          <span class="stat-key">最高连击</span>
          <strong>×{{ run.maxCombo }}</strong>
          <span class="stat-sub">一口气答对的次数</span>
        </div>
        <div class="result-stat">
          <span class="stat-key">总作答</span>
          <strong>{{ run.answered }}<small>题</small></strong>
          <span class="stat-sub">含 {{ echoCount }} 次回响重答</span>
        </div>
        <div class="result-stat">
          <span class="stat-key">剩余生命</span>
          <strong>{{ run.hp }}<small>/{{ MAX_HP }}</small></strong>
          <span class="stat-sub">提灯人的灯火</span>
        </div>
      </div>
    </section>

    <section class="debrief">
      <header class="debrief-head">
        <div>
          <p class="debrief-kicker">{{ victory ? '本次收获' : '留下的路标' }}</p>
          <h2 v-if="wrongWords.length > 0">
            {{ victory ? '顺手收好这些词' : '先把这些词记下来' }}
          </h2>
          <h2 v-else>这一路，没有词掉队。</h2>
        </div>
        <span class="reviewed-count">本次复习 {{ reviewed }} 词</span>
      </header>

      <div v-if="wrongWords.length > 0" class="wrong-grid">
        <article v-for="word in wrongWords" :key="word.id" class="wrong-word">
          <div class="wrong-main">
            <b>{{ word.text }}</b>
            <span v-if="word.phonetic">{{ word.phonetic }}</span>
          </div>
          <p>{{ primaryMeaning(word) }}</p>
        </article>
      </div>
      <p v-else class="clean-note">
        {{
          victory
            ? '三境都走完了，而且每个词第一次就答对了。下一次，把灯举得再高一点。'
            : '这一趟遇到的词，你都接住了。继续往前走，雾会散的。'
        }}
      </p>

      <div
        class="sync-row"
        :class="{ error: Boolean(error), syncing: submitting }"
        aria-live="polite"
      >
        <span class="sync-dot" aria-hidden="true"></span>
        <span v-if="submitting">正在把这趟远征写回学习进度…</span>
        <span v-else-if="error">
          写回失败：{{ error }}
          <button type="button" class="retry-btn" @click="emit('retry')">重新同步</button>
        </span>
        <span v-else>
          首次作答已写回学习进度。错词会按原来的复习节奏，再次出现在待复习里。
        </span>
      </div>

      <p v-if="actionError" class="action-error">{{ actionError }}</p>

      <div class="result-actions">
        <button
          type="button"
          class="primary-btn"
          :disabled="blocked"
          @click="emit('restart')"
        >
          {{ starting ? '正在铺开新词卷…' : '再次远征' }}
          <span v-if="!starting" aria-hidden="true">→</span>
        </button>
        <button
          type="button"
          class="ghost-btn"
          :disabled="blocked"
          @click="emit('lobby')"
        >
          回到远征大厅
        </button>
      </div>
      <p class="result-footnote">
        也可以从上方导航回到「学习」或「记录」。
      </p>
    </section>
  </div>
</template>

<style scoped>
.result-screen {
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: result-in 0.45s ease both;
}

.result-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
  color: #9ca3af;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.result-streak { color: #b45309; letter-spacing: 0; }

.result-hero {
  position: relative;
  overflow: hidden;
  padding: 34px 34px 26px;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #f8fafc;
  box-shadow: 0 28px 70px -38px rgba(15, 23, 42, 0.65);
}

.victory .result-hero {
  background:
    radial-gradient(circle at 88% 5%, rgba(253, 230, 138, 0.37), transparent 32%),
    radial-gradient(circle at 6% 98%, rgba(45, 212, 191, 0.17), transparent 28%),
    linear-gradient(132deg, #171b3f 0%, #28285e 45%, #3d2d53 72%, #6b3a22 130%);
}

.defeat .result-hero {
  background:
    radial-gradient(circle at 85% 0%, rgba(165, 180, 252, 0.21), transparent 32%),
    radial-gradient(circle at 10% 100%, rgba(56, 189, 248, 0.11), transparent 28%),
    linear-gradient(135deg, #0a1222 0%, #13213a 52%, #24224a 100%);
}

.hero-glyph {
  position: absolute;
  right: 30px;
  top: 0;
  color: rgba(253, 230, 138, 0.075);
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: 240px;
  font-weight: 700;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

.defeat .hero-glyph { color: rgba(196, 181, 253, 0.06); }

.hero-copy { position: relative; z-index: 1; max-width: 600px; }

.result-kicker {
  margin: 0 0 10px;
  color: #fcd34d;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
}

.defeat .result-kicker { color: #c4b5fd; }

.hero-copy h1 {
  margin: 0;
  color: #fff;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: clamp(32px, 4.4vw, 46px);
  line-height: 1.2;
  letter-spacing: 0.04em;
}

.result-lead {
  max-width: 510px;
  margin: 12px 0 0;
  color: #cbd5e1;
  font-size: 14px;
  line-height: 1.8;
}

.result-stats {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  margin-top: 26px;
}

.result-stat {
  min-width: 0;
  padding: 12px 13px 11px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 13px;
  background: rgba(2, 6, 23, 0.2);
}

.stat-key { display: block; color: #a8b3c7; font-size: 10.5px; letter-spacing: 0.03em; }

.result-stat strong {
  display: block;
  margin: 5px 0 3px;
  color: #fff;
  font-size: 25px;
  font-weight: 750;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.victory .result-stat strong { color: #fef3c7; }
.defeat .result-stat strong { color: #ede9fe; }

.result-stat small {
  margin-left: 2px;
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 450;
}

.stat-sub { display: block; overflow: hidden; color: #94a3b8; font-size: 10.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }

.debrief {
  padding: 24px 26px 20px;
  border: 1px solid #e8ebf0;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 4px 18px rgba(15, 23, 42, 0.03);
}

.debrief-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 13px;
}

.debrief-kicker {
  margin: 0 0 4px;
  color: #b45309;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.15em;
}

.debrief-head h2 {
  margin: 0;
  color: #111827;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: 21px;
  line-height: 1.35;
  letter-spacing: 0.02em;
}

.reviewed-count { flex: 0 0 auto; color: #9ca3af; font-size: 11px; }

.wrong-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.wrong-word {
  padding: 10px 12px 9px;
  border: 1px solid #f1e7db;
  border-radius: 12px;
  background: #fffbf6;
}

.wrong-main { display: flex; align-items: baseline; flex-wrap: wrap; gap: 3px 8px; }
.wrong-main b { color: #7c2d12; font-family: Georgia, 'Times New Roman', serif; font-size: 18px; line-height: 1.2; }
.wrong-main span { color: #a8a29e; font-size: 11px; }
.wrong-word p { margin: 4px 0 0; color: #57534e; font-size: 12px; line-height: 1.55; }

.clean-note {
  margin: 0;
  padding: 13px 14px;
  border-radius: 11px;
  background: #f0fdf4;
  border: 1px solid #dcfce7;
  color: #166534;
  font-size: 13px;
  line-height: 1.75;
}

.sync-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}

.sync-dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  margin-top: 5px;
  border-radius: 50%;
  background: #22c55e;
}

.sync-row.syncing .sync-dot { background: #f59e0b; animation: blink 1s ease-in-out infinite; }
.sync-row.error { background: #fff7ed; color: #9a3412; }
.sync-row.error .sync-dot { background: #f97316; }

.retry-btn {
  margin-left: 5px;
  padding: 1px 6px;
  border: 1px solid #fdba74;
  border-radius: 6px;
  background: #fff;
  color: #c2410c;
  font-size: 11px;
}

.retry-btn:hover { background: #ffedd5; }

.action-error {
  margin: 10px 0 0;
  color: #b91c1c;
  font-size: 12px;
  line-height: 1.6;
}

.result-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-width: 150px;
  min-height: 44px;
  padding: 11px 19px;
  border: 0;
  border-radius: 12px;
  background: #111827;
  color: #fff;
  font-size: 14px;
  font-weight: 650;
  transition: transform 0.16s ease, background-color 0.16s ease, opacity 0.16s ease;
}

.victory .primary-btn { background: linear-gradient(135deg, #92400e, #b45309); }
.primary-btn:hover:not(:disabled) { transform: translateY(-1px); background: #1f2937; }
.victory .primary-btn:hover:not(:disabled) { background: linear-gradient(135deg, #a16207, #c2410c); }

.primary-btn span { font-size: 18px; line-height: 1; }

.ghost-btn {
  min-height: 44px;
  padding: 10px 17px;
  border: 1px solid #d1d5db;
  border-radius: 12px;
  background: #fff;
  color: #4b5563;
  font-size: 13px;
}

.ghost-btn:hover:not(:disabled) { background: #f9fafb; color: #1f2937; }

.primary-btn:disabled,
.ghost-btn:disabled { opacity: 0.45; cursor: not-allowed; }

.result-footnote { margin: 13px 0 0; color: #a8a29e; font-size: 11px; line-height: 1.6; }

@keyframes result-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

@media (max-width: 760px) {
  .result-hero { padding: 25px 18px 18px; border-radius: 22px; }
  .hero-glyph { right: 8px; font-size: 190px; }
  .result-lead { font-size: 13px; }
  .result-stats { grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 20px; }
  .result-stat { padding: 10px 11px; }
  .result-stat strong { font-size: 22px; }
  .debrief { padding: 19px 16px 17px; border-radius: 18px; }
  .debrief-head { align-items: flex-start; flex-direction: column; gap: 4px; }
  .wrong-grid { grid-template-columns: 1fr; }
  .result-actions { align-items: stretch; flex-direction: column; }
  .primary-btn, .ghost-btn { width: 100%; }
  .result-footnote { text-align: center; }
}

@media (prefers-reduced-motion: reduce) {
  .result-screen, .sync-row.syncing .sync-dot { animation: none; }
  .primary-btn { transition: none; }
}
</style>
