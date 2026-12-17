<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import ExpeditionLobby from '../components/expedition/ExpeditionLobby.vue'
import ExpeditionBattle from '../components/expedition/ExpeditionBattle.vue'
import ExpeditionReward from '../components/expedition/ExpeditionReward.vue'
import ExpeditionResult from '../components/expedition/ExpeditionResult.vue'
import { useExpedition } from '../composables/useExpedition'

const {
  view,
  loadError,
  actionError,
  summary,
  blueprint,
  run,
  submitting,
  starting,
  submitError,
  loadLobby,
  startRun,
  answer,
  chooseRelic,
  retrySubmit,
  restartRun,
  returnToLobby,
  abandonRun,
  dispose,
} = useExpedition()

onMounted(() => {
  void loadLobby()
})

onBeforeUnmount(dispose)

onBeforeRouteLeave(() => {
  if (view.value === 'battle' || view.value === 'reward') {
    return window.confirm('远征还没有结束，离开后本次进度不会保存。确定撤离吗？')
  }
  if (view.value === 'result' && (submitting.value || submitError.value)) {
    return window.confirm('远征结果还没有同步到学习进度，确定离开吗？')
  }
  return true
})

function exitRun() {
  if (window.confirm('本次远征还没有结算，撤离不会保存这趟进度。确定撤离吗？')) {
    abandonRun()
  }
}
</script>

<template>
  <div class="expedition-page">
    <div v-if="view === 'loading'" class="expedition-state" aria-live="polite">
      <span class="state-orb" aria-hidden="true"></span>
      <p>正在点亮今日词卷…</p>
    </div>

    <div v-else-if="view === 'error'" class="expedition-state" role="alert">
      <span class="state-orb is-error" aria-hidden="true">!</span>
      <p class="state-title">词境暂时被雾遮住了</p>
      <p class="state-detail">{{ loadError || actionError || '请稍后再试。' }}</p>
      <button type="button" class="state-retry" @click="loadLobby">再试一次</button>
    </div>

    <ExpeditionLobby
      v-else-if="view === 'lobby'"
      :summary="summary"
      :blueprint="blueprint"
      :action-error="actionError"
      @start="startRun"
    />

    <ExpeditionBattle
      v-else-if="view === 'battle' && run"
      :run="run"
      @answer="answer"
      @exit="exitRun"
    />

    <ExpeditionReward
      v-else-if="view === 'reward' && run"
      :run="run"
      @choose="chooseRelic"
      @exit="exitRun"
    />

    <ExpeditionResult
      v-else-if="view === 'result' && run"
      :run="run"
      :summary="summary"
      :submitting="submitting"
      :error="submitError"
      :starting="starting"
      :action-error="actionError"
      @retry="retrySubmit"
      @restart="restartRun"
      @lobby="returnToLobby"
    />
  </div>
</template>

<style scoped>
.expedition-page {
  width: 100%;
  min-width: 0;
  max-width: 960px;
  margin: 0 auto;
}

.expedition-state {
  min-height: 58vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #6b7280;
  font-size: 13px;
  text-align: center;
}

.expedition-state p { margin: 0; }

.state-orb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-bottom: 5px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fef3c7, #fbbf24 47%, #b45309 100%);
  box-shadow: 0 0 0 9px rgba(251, 191, 36, 0.1), 0 0 30px rgba(251, 191, 36, 0.4);
  animation: orb-float 1.8s ease-in-out infinite;
}

.state-orb.is-error {
  color: #b91c1c;
  background: #fee2e2;
  box-shadow: 0 0 0 9px rgba(248, 113, 113, 0.1);
  animation: none;
  font-weight: 700;
}

.state-title { color: #374151; font-size: 15px; font-weight: 650; }
.state-detail { max-width: 360px; color: #9ca3af; font-size: 12px; line-height: 1.7; }

.state-retry {
  margin-top: 4px;
  min-height: 38px;
  padding: 8px 18px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  background: #fff;
  color: #374151;
  font-size: 13px;
}

.state-retry:hover { background: #f9fafb; }

@keyframes orb-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

@media (max-width: 768px) {
  .expedition-page { padding: 12px 14px 28px; }
}

@media (prefers-reduced-motion: reduce) {
  .state-orb { animation: none; }
}
</style>
