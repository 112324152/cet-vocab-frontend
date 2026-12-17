<script setup lang="ts">
import { inject, onMounted, ref } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import ActionBar from '../components/ActionBar.vue'
import ChatPanel from '../components/ChatPanel.vue'
import ProgressRing from '../components/ProgressRing.vue'
import WordCard from '../components/WordCard.vue'
import { useWordSession } from '../composables/useWordSession'
import type { Word } from '../types/word'

const session = inject<ReturnType<typeof useWordSession>>('wordSession')
const appStatus = inject<{
  backendOk: Ref<boolean | null>
  backendText: ComputedRef<string>
  loadError: Ref<string>
}>('appStatus')

if (!session || !appStatus) {
  throw new Error('wordSession / appStatus 未注入')
}

const { currentWord, stats, busy, mark } = session
const { backendOk, backendText, loadError } = appStatus

const chatOpen = ref(false)
const chatWord = ref<Word | null>(null)
const todayCount = ref(0)
const todayGoal = ref(50)

async function loadToday() {
  try {
    const res = await fetch('/api/progress/today')
    if (res.ok) {
      const data = (await res.json()) as { count: number; goal: number }
      todayCount.value = data.count
      todayGoal.value = data.goal
    }
  } catch {
    // 静默
  }
}

async function onMark(state: 'known' | 'unknown') {
  await mark(state)
  todayCount.value += 1
}

function openChat() {
  if (!currentWord.value) return
  chatWord.value = currentWord.value
  chatOpen.value = true
}

onMounted(loadToday)
</script>

<template>
  <div class="study">
    <p
      class="backend"
      :class="backendOk === true ? 'ok' : backendOk === false ? 'fail' : ''"
    >
      {{ backendText }}
    </p>

    <div class="progress-row">
      <ProgressRing :current="todayCount" :goal="todayGoal" :size="90" />
      <div class="stats">
        <span class="due">待复习 {{ stats.dueNow }}</span>
        <span>未学 {{ stats.newCount }}</span>
        <span class="known">熟词 {{ stats.known }}</span>
        <span class="unknown">生词 {{ stats.unknown }}</span>
      </div>
    </div>

    <p v-if="loadError" class="load-error">{{ loadError }}</p>
    <template v-else>
      <WordCard v-if="currentWord" :word="currentWord" @ask="openChat" />
      <p v-else class="loading">正在加载…</p>
      <ActionBar :disabled="busy" @mark="onMark" />
      <RouterLink to="/expedition" class="expedition-entry">
        <span class="entry-mark" aria-hidden="true">✦</span>
        <span class="entry-copy">
          <strong>词境远征</strong>
          <span>把今天的词，带进一场 3–5 分钟的三境远征</span>
        </span>
        <span class="entry-arrow" aria-hidden="true">→</span>
      </RouterLink>
    </template>

    <ChatPanel
      v-if="chatOpen && chatWord"
      :word="chatWord"
      @close="chatOpen = false"
    />
  </div>
</template>

<style scoped>
.study {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: 20px 16px 32px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.backend {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
}

.backend.ok { color: #166534; }
.backend.fail { color: #991b1b; }

.progress-row {
  display: flex;
  align-items: center;
  gap: 18px;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  font-size: 13px;
  color: #6b7280;
}

.stats .due { color: #b45309; }
.stats .known { color: #166534; }
.stats .unknown { color: #991b1b; }

.loading,
.load-error {
  text-align: center;
  color: #6b7280;
}

.load-error { color: #991b1b; }

.expedition-entry {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  color: #f8fafc;
  text-decoration: none;
  background:
    radial-gradient(circle at 90% 10%, rgba(251, 191, 36, 0.18), transparent 35%),
    linear-gradient(120deg, #111827, #1e1b4b);
  box-shadow: 0 10px 24px -18px rgba(30, 27, 75, 0.8);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.expedition-entry:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px -18px rgba(30, 27, 75, 0.9);
}

.entry-mark {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  color: #fcd34d;
  background: rgba(251, 191, 36, 0.12);
  border: 1px solid rgba(253, 230, 138, 0.22);
  font-size: 18px;
}

.entry-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.entry-copy strong { font-size: 13px; font-weight: 650; letter-spacing: 0.03em; }
.entry-copy span { color: #cbd5e1; font-size: 11px; line-height: 1.55; }

.entry-arrow {
  flex: 0 0 auto;
  color: #fcd34d;
  font-size: 19px;
  line-height: 1;
  transition: transform 0.18s ease;
}

.expedition-entry:hover .entry-arrow { transform: translateX(4px); }

@media (min-width: 769px) {
  .study { padding-top: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .expedition-entry, .entry-arrow { transition: none; }
}
</style>
