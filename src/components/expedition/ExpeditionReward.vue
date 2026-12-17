<script setup lang="ts">
import { computed } from 'vue'
import type { ActiveRun } from '../../composables/useExpedition'
import type { RelicId } from '../../game/expedition'
import { ENCOUNTERS, MAX_HP, RELICS } from '../../game/expedition'

const props = defineProps<{ run: ActiveRun }>()
const emit = defineEmits<{ choose: [relicId: RelicId]; exit: [] }>()

const clearedEncounter = computed(
  () => ENCOUNTERS[props.run.encounterIndex] ?? ENCOUNTERS[0]!,
)
const nextEncounter = computed(() => ENCOUNTERS[props.run.encounterIndex + 1])
const hpPercent = computed(() =>
  `${Math.max(0, Math.min(100, (props.run.hp / MAX_HP) * 100))}%`,
)
</script>

<template>
  <div class="reward-screen">
    <div class="reward-topbar">
      <button type="button" class="exit-btn" @click="emit('exit')">
        <span aria-hidden="true">←</span> 撤离远征
      </button>
      <ol class="trail-steps" aria-label="远征进度">
        <li
          v-for="(item, index) in ENCOUNTERS"
          :key="item.place"
          :class="{
            done: index <= run.encounterIndex,
            current: index === run.encounterIndex + 1,
          }"
        >
          <span class="step-dot">{{ index <= run.encounterIndex ? '✓' : index + 1 }}</span>
          <span class="step-name">{{ item.place }}</span>
        </li>
      </ol>
      <span class="topbar-note">营火旁</span>
    </div>

    <section class="reward-card">
      <div class="embers" aria-hidden="true">
        <i v-for="index in 9" :key="index"></i>
      </div>

      <header class="reward-head">
        <div>
          <p class="reward-kicker">营火 · 第 {{ run.encounterIndex + 1 }} 境已通</p>
          <h1>雾退了一步。</h1>
          <p class="reward-lead">
            {{ clearedEncounter.name }}已经散去。
            {{ nextEncounter ? `拾起一件遗物，继续前往「${nextEncounter.place}」。` : '' }}
          </p>
        </div>
        <div class="camp-heal" :class="{ full: run.rewardHeal === 0 }">
          <span class="camp-label">篝火疗愈</span>
          <strong v-if="run.rewardHeal > 0">+{{ run.rewardHeal }}</strong>
          <strong v-else>已满</strong>
          <span class="camp-hp">{{ run.hp }} / {{ MAX_HP }} 生命</span>
        </div>
      </header>

      <div class="reward-hp track" aria-hidden="true">
        <span :style="{ width: hpPercent }"></span>
      </div>

      <div class="pick-head">
        <h2>选一件，带进下一境</h2>
        <span>三选一 · 选择后立即生效</span>
      </div>

      <div class="relic-options">
        <button
          v-for="(relic, index) in run.rewardOptions"
          :key="relic.id"
          type="button"
          class="relic-option"
          @click="emit('choose', relic.id)"
        >
          <span
            class="relic-glyph"
            :style="{
              color: relic.tone,
              backgroundColor: `${relic.tone}1c`,
              borderColor: `${relic.tone}55`,
            }"
            aria-hidden="true"
          >
            {{ relic.glyph }}
          </span>
          <span class="relic-copy">
            <span class="relic-index">遗物 0{{ index + 1 }}</span>
            <strong>{{ relic.name }}</strong>
            <span class="relic-desc">{{ relic.description }}</span>
          </span>
          <span class="relic-take">带走 <span aria-hidden="true">→</span></span>
        </button>
      </div>

      <footer class="reward-foot">
        <div v-if="run.relics.length > 0" class="owned-relics">
          <span class="owned-label">已带上的遗物</span>
          <span v-for="relicId in run.relics" :key="relicId" class="owned-chip">
            <i :style="{ color: RELICS[relicId].tone }">{{ RELICS[relicId].glyph }}</i>
            {{ RELICS[relicId].name }}
          </span>
        </div>
        <p class="reward-hint">
          遗物只在本次远征中生效。每次击败守门者，都会出现新的三选一。
        </p>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.reward-screen {
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: reward-in 0.4s ease both;
}

.reward-topbar {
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
}

.exit-btn:hover { color: #374151; border-color: #d1d5db; background: #fff; }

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
  background: #fafafa;
  font-size: 10px;
  line-height: 1;
}

.current .step-dot { color: #fff; background: #111827; border-color: #111827; }
.done .step-dot { color: #92400e; background: #fef3c7; border-color: #fcd34d; }

.topbar-note {
  flex: 0 0 64px;
  text-align: right;
  color: #9ca3af;
  font-size: 11px;
}

.reward-card {
  position: relative;
  overflow: hidden;
  padding: 35px 36px 26px;
  border-radius: 28px;
  border: 1px solid #f1dfc4;
  background:
    radial-gradient(circle at 90% 6%, rgba(251, 146, 60, 0.16), transparent 25%),
    radial-gradient(circle at 5% 100%, rgba(45, 212, 191, 0.08), transparent 24%),
    linear-gradient(145deg, #fffdf9 0%, #fffaf1 55%, #fff7e9 100%);
  box-shadow: 0 25px 60px -38px rgba(120, 53, 15, 0.38);
  color: #292524;
}

.embers { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }

.embers i {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #fb923c;
  box-shadow: 0 0 10px 2px rgba(251, 146, 60, 0.38);
  opacity: 0.42;
  animation: ember-rise 6.5s linear infinite;
}

.embers i:nth-child(1) { left: 9%; bottom: 12%; animation-delay: 0s; }
.embers i:nth-child(2) { left: 21%; bottom: 23%; width: 2px; height: 2px; animation-delay: 1.2s; }
.embers i:nth-child(3) { left: 39%; bottom: 5%; animation-delay: 2.6s; }
.embers i:nth-child(4) { left: 55%; bottom: 18%; width: 3px; height: 3px; animation-delay: 0.7s; }
.embers i:nth-child(5) { left: 68%; bottom: 7%; animation-delay: 3.1s; }
.embers i:nth-child(6) { left: 81%; bottom: 28%; width: 2px; height: 2px; animation-delay: 1.8s; }
.embers i:nth-child(7) { left: 92%; bottom: 11%; animation-delay: 4.1s; }
.embers i:nth-child(8) { left: 31%; bottom: 34%; width: 2px; height: 2px; animation-delay: 4.7s; }
.embers i:nth-child(9) { left: 74%; bottom: 40%; animation-delay: 5.3s; }

.reward-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}

.reward-kicker {
  margin: 0 0 9px;
  color: #c2410c;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
}

.reward-head h1 {
  margin: 0;
  color: #1c1917;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: clamp(31px, 4vw, 41px);
  line-height: 1.2;
  letter-spacing: 0.04em;
}

.reward-lead {
  margin: 10px 0 0;
  color: #78716c;
  font-size: 14px;
  line-height: 1.75;
}

.camp-heal {
  flex: 0 0 auto;
  min-width: 120px;
  padding: 12px 15px;
  border: 1px solid #fed7aa;
  border-radius: 14px;
  background: rgba(255, 247, 237, 0.78);
  text-align: right;
}

.camp-heal strong {
  display: block;
  margin: 2px 0;
  color: #c2410c;
  font-size: 26px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.camp-heal.full strong { color: #92400e; font-size: 20px; }
.camp-label { display: block; color: #9a3412; font-size: 11px; font-weight: 600; }
.camp-hp { display: block; color: #a8a29e; font-size: 11px; }

.reward-hp {
  position: relative;
  z-index: 1;
  height: 5px;
  margin: 22px 0 27px;
  border-radius: 999px;
  background: #f3eadc;
  overflow: hidden;
}

.reward-hp span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #fb7185, #fb923c, #fbbf24);
}

.pick-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.pick-head h2 {
  margin: 0;
  color: #292524;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: 20px;
  letter-spacing: 0.03em;
}

.pick-head span { color: #a8a29e; font-size: 12px; }

.relic-options {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.relic-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
  padding: 19px 17px 15px;
  border: 1px solid #eadfce;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.82);
  color: #292524;
  text-align: left;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
}

.relic-option:hover {
  transform: translateY(-4px);
  border-color: #fbbf24;
  background: #fff;
  box-shadow: 0 18px 34px -24px rgba(180, 83, 9, 0.52);
}

.relic-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border: 1px solid;
  border-radius: 15px;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;
  font-size: 23px;
  font-weight: 700;
  line-height: 1;
}

.relic-copy { display: flex; flex-direction: column; min-height: 113px; }
.relic-index { color: #a8a29e; font-size: 10px; letter-spacing: 0.1em; }
.relic-copy strong { margin: 4px 0 7px; color: #292524; font-size: 16px; font-weight: 700; }
.relic-desc { color: #78716c; font-size: 12px; line-height: 1.75; }

.relic-take {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: auto;
  padding-top: 9px;
  color: #b45309;
  font-size: 12px;
  font-weight: 650;
  border-top: 1px solid #f5eadb;
  width: 100%;
  justify-content: space-between;
}

.relic-take span { font-size: 17px; line-height: 1; transition: transform 0.2s ease; }
.relic-option:hover .relic-take span { transform: translateX(4px); }

.reward-foot {
  position: relative;
  z-index: 1;
  margin-top: 22px;
  padding-top: 15px;
  border-top: 1px dashed #eadfce;
}

.owned-relics {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.owned-label { margin-right: 3px; color: #a8a29e; font-size: 11px; }

.owned-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px 3px 4px;
  border: 1px solid #eee4d4;
  border-radius: 999px;
  color: #78716c;
  background: rgba(255, 255, 255, 0.6);
  font-size: 11px;
}

.owned-chip i {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #f5f0e8;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
}

.reward-hint { margin: 0; color: #a8a29e; font-size: 11px; line-height: 1.7; }

@keyframes reward-in {
  from { opacity: 0; transform: translateY(10px) scale(0.99); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes ember-rise {
  0% { transform: translateY(0) translateX(0) scale(0.8); opacity: 0; }
  15% { opacity: 0.42; }
  70% { opacity: 0.25; }
  100% { transform: translateY(-180px) translateX(15px) scale(1.1); opacity: 0; }
}

@media (max-width: 760px) {
  .reward-topbar { padding: 0; }
  .topbar-note { display: none; }
  .exit-btn { font-size: 11px; padding: 5px 9px; }
  .trail-steps li { padding: 3px 4px; font-size: 10px; gap: 4px; }
  .trail-steps li + li::before { width: 9px; margin-right: 2px; }
  .step-dot { width: 17px; height: 17px; font-size: 9px; }
  .reward-card { padding: 24px 17px 20px; border-radius: 22px; }
  .reward-head { flex-direction: column; gap: 15px; }
  .camp-heal { display: flex; align-items: baseline; gap: 8px; text-align: left; padding: 8px 12px; width: 100%; min-width: 0; }
  .camp-heal strong { margin: 0; font-size: 21px; }
  .camp-label { font-size: 11px; }
  .camp-hp { margin-left: auto; }
  .reward-hp { margin: 17px 0 20px; }
  .pick-head { flex-direction: column; gap: 3px; }
  .relic-options { grid-template-columns: 1fr; gap: 9px; }
  .relic-option {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 12px;
    padding: 13px 13px 11px;
    border-radius: 15px;
  }
  .relic-glyph { grid-row: 1 / 3; width: 45px; height: 45px; border-radius: 13px; font-size: 20px; }
  .relic-copy { display: block; min-height: 0; }
  .relic-copy strong { display: block; margin: 2px 0 3px; font-size: 15px; }
  .relic-desc { display: block; font-size: 11.5px; line-height: 1.55; }
  .relic-take {
    grid-column: 3;
    grid-row: 1 / 3;
    width: auto;
    padding: 0;
    border: 0;
    font-size: 11px;
    align-self: center;
  }
  .relic-take span { display: none; }
  .reward-foot { margin-top: 16px; }
}

@media (max-width: 380px) {
  .trail-steps .step-name { display: none; }
  .trail-steps li + li::before { width: 16px; }
}

@media (prefers-reduced-motion: reduce) {
  .reward-screen, .embers i { animation: none; }
  .relic-option, .relic-take span { transition: none; }
}
</style>
