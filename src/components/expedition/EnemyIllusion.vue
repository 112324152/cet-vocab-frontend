<script setup lang="ts">
import type { EncounterArt } from '../../game/expedition'

defineProps<{ art: EncounterArt }>()
</script>

<template>
  <svg
    v-if="art === 'wisp'"
    class="illusion"
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="wisp-aura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(100 102) rotate(90) scale(96)">
        <stop stop-color="#5EEAD4" stop-opacity="0.38" />
        <stop offset="0.55" stop-color="#2DD4BF" stop-opacity="0.1" />
        <stop offset="1" stop-color="#2DD4BF" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="wisp-body" x1="69" y1="46" x2="132" y2="165" gradientUnits="userSpaceOnUse">
        <stop stop-color="#CCFBF1" />
        <stop offset="0.45" stop-color="#5EEAD4" />
        <stop offset="1" stop-color="#0F766E" />
      </linearGradient>
      <linearGradient id="wisp-tail" x1="100" y1="115" x2="94" y2="175" gradientUnits="userSpaceOnUse">
        <stop stop-color="#2DD4BF" stop-opacity="0.75" />
        <stop offset="1" stop-color="#0F766E" stop-opacity="0.05" />
      </linearGradient>
    </defs>
    <circle cx="100" cy="102" r="96" fill="url(#wisp-aura)" />
    <g class="illusion-float">
      <path d="M66 151C62 166 70 174 79 185C84 170 91 164 98 156L66 151Z" fill="url(#wisp-tail)" opacity="0.7" />
      <path d="M122 146C133 158 132 173 142 184C143 168 147 158 145 142L122 146Z" fill="url(#wisp-tail)" opacity="0.55" />
      <path d="M100 36C131 36 153 60 154 91C155 113 145 129 134 145C128 153 131 161 123 167C117 159 119 152 110 151C105 159 101 170 92 173C96 163 96 155 89 152C78 148 71 156 61 166C55 150 65 141 56 128C39 104 43 64 73 45C81 40 91 36 100 36Z" fill="url(#wisp-body)" />
      <path d="M74 68C86 56 110 52 128 63C112 61 97 66 85 77C79 76 75 73 74 68Z" fill="#F0FDFA" opacity="0.45" />
      <ellipse cx="79" cy="97" rx="11" ry="15" transform="rotate(-13 79 97)" fill="#083344" />
      <ellipse cx="122" cy="96" rx="11" ry="15" transform="rotate(13 122 96)" fill="#083344" />
      <circle cx="82" cy="92" r="3.3" fill="#F0FDFA" />
      <circle cx="125" cy="91" r="3.3" fill="#F0FDFA" />
      <path d="M88 123C95 119 105 119 112 123" stroke="#0F766E" stroke-width="3.5" stroke-linecap="round" opacity="0.7" />
      <circle cx="100" cy="110" r="17" stroke="#CCFBF1" stroke-width="1" opacity="0.20" />
      <circle cx="100" cy="110" r="27" stroke="#99F6E4" stroke-width="0.8" opacity="0.13" />
    </g>
    <g fill="#99F6E4">
      <circle cx="44" cy="68" r="2.2" opacity="0.55" />
      <circle cx="154" cy="54" r="1.5" opacity="0.6" />
      <circle cx="160" cy="133" r="2" opacity="0.42" />
      <circle cx="48" cy="134" r="1.2" opacity="0.5" />
    </g>
  </svg>

  <svg
    v-else-if="art === 'golem'"
    class="illusion"
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="golem-aura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(100 105) rotate(90) scale(93)">
        <stop stop-color="#F59E0B" stop-opacity="0.24" />
        <stop offset="1" stop-color="#F59E0B" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="golem-stone" x1="57" y1="35" x2="136" y2="171" gradientUnits="userSpaceOnUse">
        <stop stop-color="#94A3B8" />
        <stop offset="0.5" stop-color="#475569" />
        <stop offset="1" stop-color="#1E293B" />
      </linearGradient>
      <linearGradient id="golem-inner" x1="100" y1="60" x2="100" y2="151" gradientUnits="userSpaceOnUse">
        <stop stop-color="#334155" />
        <stop offset="1" stop-color="#0F172A" />
      </linearGradient>
      <radialGradient id="golem-eye" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(100 92) rotate(90) scale(32 8)">
        <stop stop-color="#FEF3C7" />
        <stop offset="0.45" stop-color="#FBBF24" />
        <stop offset="1" stop-color="#F59E0B" stop-opacity="0" />
      </radialGradient>
    </defs>
    <circle cx="100" cy="105" r="93" fill="url(#golem-aura)" />
    <g class="illusion-float-slow">
      <path d="M22 176C38 168 54 170 68 177C56 185 38 188 22 176Z" fill="#334155" opacity="0.55" />
      <path d="M123 180C142 169 161 171 181 179C164 188 143 189 123 180Z" fill="#334155" opacity="0.45" />
      <polygon points="100,22 145,42 174,85 162,139 121,177 79,177 38,139 26,85 55,42" fill="url(#golem-stone)" />
      <polygon points="100,34 138,51 160,86 150,132 116,164 84,164 50,132 40,86 62,51" fill="#172033" opacity="0.55" />
      <polygon points="100,50 132,64 144,95 136,127 111,148 89,148 64,127 56,95 68,64" fill="url(#golem-inner)" />
      <path d="M100 34V50M100 148V164M56 95H64M136 95H144" stroke="#94A3B8" stroke-width="1.5" opacity="0.35" />
      <path d="M68 82C80 87 88 90 96 91M132 82C120 87 112 90 104 91" stroke="#FBBF24" stroke-width="4" stroke-linecap="round" />
      <ellipse cx="100" cy="92" rx="32" ry="8" fill="url(#golem-eye)" opacity="0.62" />
      <path d="M100 71L108 92L100 116L92 92L100 71Z" fill="#FBBF24" />
      <path d="M100 80L104 92L100 107L96 92L100 80Z" fill="#FEF3C7" />
      <path d="M88 126L94 120L101 125L108 119L115 124" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.7" />
      <path d="M53 116L60 123L55 129M148 65L141 72L146 79M71 49L75 58L82 51" stroke="#CBD5E1" stroke-width="1.2" opacity="0.45" />
      <circle cx="84" cy="149" r="3" fill="#FBBF24" opacity="0.5" />
      <circle cx="117" cy="152" r="2" fill="#FBBF24" opacity="0.36" />
    </g>
    <g fill="#FCD34D">
      <circle cx="36" cy="60" r="1.8" opacity="0.5" />
      <circle cx="166" cy="111" r="1.5" opacity="0.5" />
      <circle cx="145" cy="33" r="1.2" opacity="0.45" />
    </g>
  </svg>

  <svg
    v-else
    class="illusion"
    viewBox="0 0 200 200"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="lord-aura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(100 100) rotate(90) scale(98)">
        <stop stop-color="#A78BFA" stop-opacity="0.32" />
        <stop offset="0.55" stop-color="#7C3AED" stop-opacity="0.08" />
        <stop offset="1" stop-color="#7C3AED" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="lord-cloak" x1="66" y1="29" x2="143" y2="184" gradientUnits="userSpaceOnUse">
        <stop stop-color="#4C1D95" />
        <stop offset="0.48" stop-color="#261548" />
        <stop offset="1" stop-color="#0D1027" />
      </linearGradient>
      <linearGradient id="lord-face" x1="100" y1="61" x2="100" y2="118" gradientUnits="userSpaceOnUse">
        <stop stop-color="#1E1B4B" />
        <stop offset="1" stop-color="#090B1D" />
      </linearGradient>
      <linearGradient id="lord-rim" x1="40" y1="75" x2="160" y2="160" gradientUnits="userSpaceOnUse">
        <stop stop-color="#C4B5FD" />
        <stop offset="1" stop-color="#7C3AED" stop-opacity="0" />
      </linearGradient>
    </defs>
    <circle cx="100" cy="100" r="98" fill="url(#lord-aura)" />
    <g class="illusion-float-slow">
      <path d="M100 14L108 38L107 52L119 37L118 58L132 45L130 66C155 82 166 109 166 138L181 181H19L34 138C34 109 45 82 70 66L68 45L82 58L81 37L93 52L94 38L100 14Z" fill="url(#lord-cloak)" />
      <path d="M34 138C39 111 53 88 70 73M166 138C161 111 147 88 130 73" stroke="url(#lord-rim)" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
      <path d="M67 80C79 67 121 67 133 80C142 90 145 106 137 120C129 134 117 143 100 146C83 143 71 134 63 120C55 106 58 90 67 80Z" fill="url(#lord-face)" />
      <ellipse cx="100" cy="99" rx="26" ry="19" fill="#A78BFA" opacity="0.09" />
      <path d="M82 96L92 91L95 99L85 101L82 96Z" fill="#DDD6FE" />
      <path d="M118 96L108 91L105 99L115 101L118 96Z" fill="#DDD6FE" />
      <circle cx="89" cy="96" r="1.5" fill="#FFFFFF" />
      <circle cx="111" cy="96" r="1.5" fill="#FFFFFF" />
      <path d="M100 80L102 87L100 91L98 87L100 80Z" fill="#F5D0FE" opacity="0.9" />
      <path d="M91 117C96 113 104 113 109 117C104 121 96 121 91 117Z" fill="#1E1B4B" stroke="#A78BFA" stroke-opacity="0.45" stroke-width="1" />
      <path d="M43 121L51 132L45 145M158 110L150 123L157 136" stroke="#8B5CF6" stroke-width="1.5" stroke-linecap="round" opacity="0.4" />
      <path d="M84 157C91 163 109 163 116 157" stroke="#8B5CF6" stroke-width="1.4" stroke-linecap="round" opacity="0.55" />
      <circle cx="100" cy="165" r="5" stroke="#DDD6FE" stroke-width="1" opacity="0.5" />
      <circle cx="100" cy="165" r="1.6" fill="#DDD6FE" opacity="0.85" />
      <path d="M100 150V159M100 171V177" stroke="#DDD6FE" stroke-width="0.9" opacity="0.4" />
    </g>
    <g fill="#DDD6FE">
      <circle cx="37" cy="57" r="1.7" opacity="0.6" />
      <circle cx="168" cy="67" r="1.3" opacity="0.55" />
      <circle cx="154" cy="153" r="1.5" opacity="0.4" />
      <circle cx="52" cy="163" r="1" opacity="0.45" />
      <circle cx="161" cy="29" r="1.2" opacity="0.5" />
    </g>
  </svg>
</template>

<style scoped>
.illusion {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.illusion-float {
  animation: drift 3.8s ease-in-out infinite;
  transform-origin: 100px 102px;
}

.illusion-float-slow {
  animation: drift 5.2s ease-in-out infinite;
  transform-origin: 100px 130px;
}

@keyframes drift {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

@media (prefers-reduced-motion: reduce) {
  .illusion-float,
  .illusion-float-slow { animation: none; }
}
</style>
