<script setup lang="ts">
import { computed } from 'vue'
import type { ExpeditionSummary, ExpeditionWord } from '../../game/expedition'

const props = defineProps<{
  summary: ExpeditionSummary | null
  blueprint: ExpeditionWord[]
  actionError: string
}>()

const emit = defineEmits<{ start: [] }>()

const todayRaw = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
}).format(new Date())
const todayLabel = todayRaw.replace(/(星期|周)/, ' · $1')

const stats = computed(() => {
  const s = props.summary
  return {
    currentStreak: s?.currentStreak ?? 0,
    bestStreak: s?.bestStreak ?? 0,
    bestCleared: s?.bestCleared ?? 0,
    totalRuns: s?.totalRuns ?? 0,
    victories: s?.victories ?? 0,
    wordsReviewed: s?.wordsReviewed ?? 0,
        accuracy:
      s && s.wordsReviewed > 0
        ? `${Math.round((s.firstTryCorrect * 100) / s.wordsReviewed)}%`
        : '—',
  }
})

const startLabel = computed(() =>
  (props.summary?.todayRuns ?? 0) > 0 ? '再次启程' : '开始今日远征',
)

const sourceText = computed(() => {
  if (props.blueprint.length === 0) return '今日词卷正在准备中'
  const count = (source: ExpeditionWord['source']) =>
    props.blueprint.filter((word) => word.source === source).length
  const parts: string[] = []
  const due = count('due')
  const fresh = count('new')
  const review = count('review')
  if (due > 0) parts.push(`待复习 ${due}`)
  if (fresh > 0) parts.push(`新词 ${fresh}`)
  if (review > 0) parts.push(`巩固 ${review}`)
  return `今日词卷 ${props.blueprint.length} 词 · ${parts.join(' / ')}`
})
</script>

<template>
  <div class="lobby">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">
          <span class="eyebrow-dot"></span>
          每日词境 · {{ todayLabel }}
        </p>
        <h1>词境远征</h1>
        <p class="lead">
          雾正在吞没词语。<br />
          带上你今天记住的词，去把灯一盏盏点亮。
        </p>

        <div class="hero-actions">
          <button type="button" class="cta" @click="emit('start')">
            {{ startLabel }}
            <span class="cta-arrow" aria-hidden="true">→</span>
          </button>
          <p class="hero-meta">约 3–5 分钟 · 三境 · 回合制</p>
        </div>

        <p class="source-line">{{ sourceText }}</p>
        <p v-if="actionError" class="action-error">{{ actionError }}</p>
      </div>

      <div class="hero-art" aria-hidden="true">
        <svg viewBox="0 0 460 360" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="exp-moon-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(318 112) rotate(90) scale(138)">
              <stop stop-color="#FDE68A" stop-opacity="0.5" />
              <stop offset="1" stop-color="#FDE68A" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="exp-lamp-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(157 257) rotate(90) scale(62)">
              <stop stop-color="#FBBF24" stop-opacity="0.65" />
              <stop offset="1" stop-color="#FBBF24" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="exp-mountain-back" x1="220" y1="145" x2="220" y2="360" gradientUnits="userSpaceOnUse">
              <stop stop-color="#365078" />
              <stop offset="1" stop-color="#17233E" />
            </linearGradient>
            <linearGradient id="exp-mountain-front" x1="240" y1="240" x2="240" y2="360" gradientUnits="userSpaceOnUse">
              <stop stop-color="#17233E" />
              <stop offset="1" stop-color="#0A1325" />
            </linearGradient>
            <linearGradient id="exp-river" x1="240" y1="294" x2="430" y2="330" gradientUnits="userSpaceOnUse">
              <stop stop-color="#93C5FD" stop-opacity="0.05" />
              <stop offset="0.55" stop-color="#BFDBFE" stop-opacity="0.32" />
              <stop offset="1" stop-color="#FDE68A" stop-opacity="0.07" />
            </linearGradient>
            <linearGradient id="exp-cloak" x1="182" y1="225" x2="190" y2="304" gradientUnits="userSpaceOnUse">
              <stop stop-color="#253559" />
              <stop offset="1" stop-color="#0F1B34" />
            </linearGradient>
          </defs>

          <g fill="#E2E8F0">
            <circle cx="42" cy="62" r="1.6" opacity="0.72" />
            <circle cx="95" cy="110" r="1" opacity="0.55" />
            <circle cx="73" cy="31" r="1" opacity="0.6" />
            <circle cx="175" cy="55" r="1.4" opacity="0.7" />
            <circle cx="242" cy="26" r="1" opacity="0.5" />
            <circle cx="378" cy="48" r="1.4" opacity="0.75" />
            <circle cx="421" cy="88" r="1" opacity="0.5" />
            <circle cx="406" cy="32" r="1.7" opacity="0.65" />
            <circle cx="229" cy="116" r="1.1" opacity="0.45" />
            <circle cx="61" cy="154" r="1.2" opacity="0.5" />
          </g>
          <path d="M52 92C76 74 110 72 134 89" stroke="#94A3B8" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="2 8" />
          <path d="M337 50C362 65 387 76 432 76" stroke="#94A3B8" stroke-opacity="0.15" stroke-width="1" stroke-dasharray="2 7" />

          <circle cx="318" cy="112" r="138" fill="url(#exp-moon-glow)" />
          <circle cx="318" cy="112" r="50" stroke="#FDE68A" stroke-opacity="0.24" stroke-width="1.2" />
          <circle cx="318" cy="112" r="42" fill="#FDE68A" opacity="0.92" />
          <circle cx="335" cy="98" r="40" fill="#111C34" opacity="0.92" />
          <circle cx="318" cy="112" r="66" stroke="#FDE68A" stroke-opacity="0.12" stroke-width="1" stroke-dasharray="1 9" />

          <path d="M0 267L68 218L106 242L171 171L222 218L276 185L332 238L393 190L460 231V360H0V267Z" fill="url(#exp-mountain-back)" opacity="0.84" />
          <path d="M171 171L185 190L178 186L170 197L163 189L154 190L171 171Z" fill="#E2E8F0" opacity="0.32" />
          <path d="M393 190L404 205L397 203L391 212L383 203L375 205L393 190Z" fill="#E2E8F0" opacity="0.22" />
          <ellipse cx="178" cy="272" rx="132" ry="19" fill="#94A3B8" opacity="0.08" />
          <ellipse cx="358" cy="258" rx="110" ry="15" fill="#94A3B8" opacity="0.07" />

          <path d="M0 310C62 277 108 279 170 301C229 322 302 291 347 284C396 276 433 285 460 298V360H0V310Z" fill="url(#exp-mountain-front)" />
          <path d="M250 360C284 326 326 310 379 301C411 296 440 289 460 281V300C432 306 405 312 380 317C333 326 293 345 272 360H250Z" fill="url(#exp-river)" />
          <path d="M287 349C320 326 360 314 404 306" stroke="#DBEAFE" stroke-opacity="0.22" stroke-width="1.2" stroke-linecap="round" />
          <path d="M316 346C343 331 371 323 398 319" stroke="#FDE68A" stroke-opacity="0.18" stroke-width="1" stroke-linecap="round" />

          <circle cx="157" cy="257" r="62" fill="url(#exp-lamp-glow)" />
          <g>
            <path d="M187 232C180 243 174 252 176 265C178 279 187 288 193 300L184 304C175 295 166 286 163 273C160 258 170 243 179 230L187 232Z" fill="url(#exp-cloak)" />
            <path d="M170 218C179 218 185 226 183 235C181 243 172 246 165 242C158 238 158 227 164 222C166 220 168 219 170 218Z" fill="#D6B48C" />
            <path d="M160 225C161 212 174 207 184 214C190 218 190 228 185 232C176 224 166 226 162 234L158 232C158 230 159 227 160 225Z" fill="#1E2A46" />
            <path d="M175 222C170 250 181 273 198 292" stroke="#0B1324" stroke-width="6" stroke-linecap="round" />
            <path d="M178 231C164 238 152 247 148 255" stroke="#0B1324" stroke-width="4" stroke-linecap="round" />
            <path d="M148 249L146 247" stroke="#94A3B8" stroke-width="1.5" />
            <rect x="144" y="247" width="15" height="20" rx="4" fill="#FBBF24" />
            <rect x="147" y="250" width="9" height="14" rx="2.5" fill="#FEF3C7" />
            <path d="M151.5 245C152.8 241.7 155.2 241.7 156.5 245" stroke="#FCD34D" stroke-width="1.6" stroke-linecap="round" />
            <path d="M142 267L160 267" stroke="#92400E" stroke-width="2" stroke-linecap="round" />
            <path d="M166 300L154 316M184 304L195 316" stroke="#0B1324" stroke-width="5" stroke-linecap="round" />
          </g>

          <g fill="#FDE68A" opacity="0.55">
            <circle cx="134" cy="270" r="1.4" />
            <circle cx="183" cy="254" r="1" />
            <circle cx="166" cy="226" r="0.9" />
          </g>
        </svg>
      </div>
    </section>

    <section class="stat-grid" aria-label="我的远征记录">
      <article class="stat-card">
        <p class="stat-label">连续出征</p>
        <p class="stat-value">{{ stats.currentStreak }}<span class="stat-unit">天</span></p>
        <p class="stat-note">
          {{ stats.bestStreak > 0 ? `最长连续 ${stats.bestStreak} 天` : '从今天开始' }}
        </p>
      </article>
      <article class="stat-card">
        <p class="stat-label">最远抵达</p>
        <p class="stat-value">{{ stats.bestCleared }}<span class="stat-unit">/ 3 境</span></p>
        <p class="stat-note">{{ stats.bestCleared >= 3 ? '三境灯火都被你点亮' : '下一境还在雾里等你' }}</p>
      </article>
      <article class="stat-card">
        <p class="stat-label">完成远征</p>
        <p class="stat-value">{{ stats.totalRuns }}<span class="stat-unit">次</span></p>
        <p class="stat-note">其中 {{ stats.victories }} 次走到忘川尽头</p>
      </article>
      <article class="stat-card">
        <p class="stat-label">首次正确率</p>
        <p class="stat-value">{{ stats.accuracy }}</p>
        <p class="stat-note">累计复习 {{ stats.wordsReviewed }} 词次</p>
      </article>
    </section>

    <section class="guide">
      <div class="guide-head">
        <p class="kicker">HOW IT WORKS</p>
        <h2>一次远征，怎么走？</h2>
      </div>
      <div class="steps">
        <article class="step">
          <span class="step-no">01</span>
          <h3>看见词义</h3>
          <p>看词选义，或看义选词。题面会从今日词卷里交错出现。</p>
        </article>
        <article class="step">
          <span class="step-no">02</span>
          <h3>答对，出手</h3>
          <p>答对就能攻击，连击越多伤害越高；答错会被反击，错词还会变成「回响」。</p>
        </article>
        <article class="step">
          <span class="step-no">03</span>
          <h3>择一件遗物</h3>
          <p>穿过三处迷雾。每击败一名守门者，就在篝火旁带走一件遗物。</p>
        </article>
      </div>
      <p class="fineprint">
        每个词第一次作答的结果，会原样写回学习进度。回响重答只影响本局战斗，不会重复改变复习间隔。
      </p>
    </section>
  </div>
</template>

<style scoped>
.lobby {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
  animation: rise 0.5s ease both;
}

.hero {
  position: relative;
  min-height: 390px;
  overflow: hidden;
  border-radius: 28px;
  padding: 44px 46px;
  color: #f8fafc;
  background:
    radial-gradient(circle at 13% 12%, rgba(96, 165, 250, 0.2), transparent 28%),
    radial-gradient(circle at 84% 20%, rgba(245, 158, 11, 0.16), transparent 30%),
    linear-gradient(125deg, #081020 0%, #111c35 52%, #1d2147 100%);
  box-shadow: 0 28px 70px -38px rgba(15, 23, 42, 0.68);
  border: 1px solid rgba(255, 255, 255, 0.07);
}

.hero::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 70%;
  pointer-events: none;
  background: linear-gradient(to top, rgba(5, 10, 23, 0.45), transparent);
}

.hero-copy {
  position: relative;
  z-index: 2;
  max-width: 520px;
}

.eyebrow {
  margin: 0 0 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 12px;
  letter-spacing: 0.12em;
  color: #fcd34d;
}

.eyebrow-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #fbbf24;
  box-shadow: 0 0 0 4px rgba(251, 191, 36, 0.14);
}

h1 {
  margin: 0;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: clamp(46px, 6vw, 72px);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: 0.06em;
  text-shadow: 0 8px 30px rgba(0, 0, 0, 0.22);
}

.lead {
  margin: 18px 0 0;
  font-size: 16px;
  line-height: 1.85;
  color: #cbd5e1;
  letter-spacing: 0.02em;
}

.hero-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px 18px;
  margin-top: 28px;
}

.cta {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  min-height: 52px;
  padding: 13px 22px 13px 25px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(135deg, #fde68a, #fbbf24);
  color: #231a07;
  font-size: 15px;
  font-weight: 750;
  letter-spacing: 0.03em;
  box-shadow: 0 12px 32px -12px rgba(251, 191, 36, 0.8);
  transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
}

.cta:hover {
  transform: translateY(-2px);
  filter: brightness(1.04);
  box-shadow: 0 16px 34px -12px rgba(251, 191, 36, 0.95);
}

.cta:active { transform: translateY(0); }

.cta-arrow {
  font-size: 20px;
  line-height: 1;
  transition: transform 0.2s ease;
}

.cta:hover .cta-arrow { transform: translateX(4px); }

.hero-meta {
  margin: 0;
  font-size: 12px;
  color: #94a3b8;
}

.source-line {
  margin: 20px 0 0;
  font-size: 13px;
  color: #cbd5e1;
  opacity: 0.9;
}

.action-error {
  margin: 12px 0 0;
  color: #fca5a5;
  font-size: 13px;
}

.hero-art {
  position: absolute;
  z-index: 1;
  right: -18px;
  bottom: -24px;
  width: min(55%, 520px);
  pointer-events: none;
}

.hero-art svg { display: block; width: 100%; height: auto; }

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.stat-card {
  min-width: 0;
  padding: 18px 20px 16px;
  border: 1px solid #e8ebf0;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.03);
}

.stat-label {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
  letter-spacing: 0.04em;
}

.stat-value {
  margin: 8px 0 6px;
  color: #111827;
  font-size: 30px;
  font-weight: 760;
  line-height: 1.1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.stat-unit {
  margin-left: 4px;
  color: #6b7280;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0;
}

.stat-note {
  margin: 0;
  color: #9ca3af;
  font-size: 12px;
  line-height: 1.5;
}

.guide {
  padding: 24px 26px 20px;
  border: 1px solid #e8ebf0;
  border-radius: 22px;
  background: #fff;
}

.guide-head { margin-bottom: 16px; }

.kicker {
  margin: 0 0 5px;
  color: #b45309;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.16em;
}

.guide h2 {
  margin: 0;
  color: #111827;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', Georgia, serif;
  font-size: 23px;
  letter-spacing: 0.03em;
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.step {
  position: relative;
  padding: 16px 16px 14px;
  border-radius: 14px;
  background: #f8fafc;
  border: 1px solid #f0f2f5;
}

.step-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  background: #fef3c7;
  color: #b45309;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.03em;
}

.step h3 {
  margin: 12px 0 6px;
  color: #1f2937;
  font-size: 15px;
  font-weight: 700;
}

.step p {
  margin: 0;
  color: #6b7280;
  font-size: 13px;
  line-height: 1.75;
}

.fineprint {
  margin: 16px 0 0;
  padding-top: 14px;
  border-top: 1px dashed #e5e7eb;
  color: #9ca3af;
  font-size: 12px;
  line-height: 1.7;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 820px) {
  .hero { padding: 34px 30px; min-height: 350px; }
  .hero-art { width: 52%; right: -28px; opacity: 0.8; }
}

@media (max-width: 700px) {
  .hero {
    padding: 28px 22px 30px;
    min-height: 0;
    border-radius: 22px;
  }

  .hero-copy { max-width: 100%; }

  .hero-art {
    right: -38px;
    bottom: -16px;
    width: 70%;
    opacity: 0.33;
  }

  .lead { max-width: 80%; font-size: 14px; }
  .source-line { max-width: 80%; font-size: 12px; }
  .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stat-card { padding: 15px 16px 14px; border-radius: 16px; }
  .stat-value { font-size: 25px; }
  .guide { padding: 20px 18px 18px; border-radius: 18px; }
  .steps { grid-template-columns: 1fr; gap: 10px; }
  .step { display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: start; }
  .step-no { grid-row: 1 / 3; }
  .step h3 { margin: 2px 0 4px; }
}

@media (prefers-reduced-motion: reduce) {
  .lobby { animation: none; }
  .cta, .cta-arrow { transition: none; }
}
</style>
