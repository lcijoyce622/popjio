<script setup lang="ts">
import { LISTING_TYPES, type ListingType } from '#shared/constants/listing'

const ENTRY_NOTES: Record<ListingType, string> = {
  course: '各地的老師和課程,整理好給你比',
  model: '當練習對象,只收材料費',
  seeking: '老師看這裡,誰在找課程',
  space: '桌位分租、工作室出租',
}

// 手機的小泡泡只放得下短說明,目前只有找學生有
const ENTRY_SHORT_NOTES: Partial<Record<ListingType, string>> = {
  seeking: '老師看這裡',
}
</script>

<template>
  <nav class="bubbles" aria-label="四個入口泡泡">
    <NuxtLink
      v-for="t in LISTING_TYPES"
      :key="t.code"
      class="bubble"
      :class="t.code"
      :to="`/${t.code}`"
      :style="{ '--c1': t.colors[0], '--c2': t.colors[1] }"
    >
      <CommonEntryIcon class="entry-icon" :icon="t.icon" />
      <b>{{ t.label }}</b>
      <span class="note-full">{{ ENTRY_NOTES[t.code] }}</span>
      <span v-if="ENTRY_SHORT_NOTES[t.code]" class="note-short">{{
        ENTRY_SHORT_NOTES[t.code]
      }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped>
/* 入口泡泡:位置與大小照 design/mockups/v1-desktop.html:73-78 */
.bubbles {
  position: relative;
  height: 440px;
}

.bubble {
  position: absolute;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--s1);
  padding: 10px;
  text-align: center;
  color: #fff;
  text-decoration: none;
  background: linear-gradient(145deg, var(--c1), var(--c2));
  box-shadow:
    inset -12px -16px 28px rgb(var(--d) / 0.22),
    inset 12px 12px 22px rgba(255, 255, 255, 0.28),
    0 16px 30px rgba(240, 80, 127, 0.18);
  animation: bob var(--dur, 4.5s) ease-in-out var(--delay, 0s) infinite;
  transition:
    scale 0.25s ease,
    filter 0.25s ease;
}

.bubble > * {
  position: relative;
}

.bubble::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  pointer-events: none;
  background:
    radial-gradient(
      circle at 30% 24%,
      rgba(255, 255, 255, 0.5) 0%,
      rgba(255, 255, 255, 0.2) 20%,
      rgba(255, 255, 255, 0) 44%
    ),
    radial-gradient(circle at 74% 86%, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 30%);
}

.bubble::after {
  content: '';
  position: absolute;
  top: 16%;
  left: 25%;
  width: 8.5%;
  height: 6%;
  border-radius: 50%;
  transform: rotate(-28deg);
  pointer-events: none;
  background: rgba(255, 255, 255, 0.78);
  filter: blur(1.4px);
  box-shadow: 0 0 10px 6px rgba(255, 255, 255, 0.34);
}

.entry-icon {
  width: 22px;
  height: 22px;
  flex: none;
}

.bubble.course .entry-icon {
  width: 30px;
  height: 30px;
}

.note-short {
  display: none;
}

/* 滑過(有滑鼠的裝置):放大一點點並變亮;scale 獨立於 bob 動畫用的 transform */
@media (hover: hover) {
  .bubble:hover {
    scale: 1.06;
    filter: brightness(1.06);
  }
}

.bubble:active {
  scale: 0.97;
}

.bubble b {
  font-size: 1.25rem;
  line-height: 1.2;
}

.bubble span {
  font-size: 0.75rem;
  line-height: 1.4;
  text-wrap: balance;
}

.bubble.course {
  --d: 163 33 79;
  width: 260px;
  height: 260px;
  left: 20px;
  top: 70px;
  --dur: 5.5s;
  --bob: -8px;
}

.bubble.course b {
  font-size: 2.25rem;
}

.bubble.course span {
  font-size: 0.875rem;
  max-width: 180px;
}

.bubble.model {
  --d: 170 78 10;
  width: 160px;
  height: 160px;
  left: 270px;
  top: 10px;
  --dur: 4.2s;
  --delay: -1.3s;
  --bob: -12px;
}

.bubble.seeking {
  --d: 12 110 88;
  width: 170px;
  height: 170px;
  left: 340px;
  top: 170px;
  --dur: 4.8s;
  --delay: -2.6s;
  --bob: -10px;
}

.bubble.space {
  --d: 26 92 170;
  width: 130px;
  height: 130px;
  left: 230px;
  top: 290px;
  --dur: 3.8s;
  --delay: -0.7s;
  --bob: -13px;
}

.bubble.space span {
  display: none;
}

@keyframes bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(var(--bob, -8px));
  }
}

/* 平板:泡泡移到標語下方置中 */
@media (max-width: 1099px) {
  .bubbles {
    width: 540px;
    max-width: 100%;
    margin: 0 auto var(--s4);
  }
}

/* 手機:泡泡位置照 design/mockups/v1-visual.html:130-138 */
@media (max-width: 767px) {
  .bubbles {
    width: 343px;
    height: 226px;
  }

  .bubble span {
    display: none;
  }

  .bubble b {
    font-size: 1rem;
  }

  .bubble.course {
    width: 170px;
    height: 170px;
    left: 0;
    top: 20px;
  }

  .bubble.course b {
    font-size: 1.5rem;
  }

  .bubble.course span {
    display: block;
    font-size: 0.75rem;
    max-width: 120px;
  }

  .bubble.model {
    width: 106px;
    height: 106px;
    left: 168px;
    top: 0;
  }

  .bubble.seeking {
    width: 114px;
    height: 114px;
    left: auto;
    right: 0;
    top: 88px;
  }

  .bubble.space {
    width: 90px;
    height: 90px;
    left: 152px;
    top: 130px;
  }

  .bubble.space b {
    font-size: 0.875rem;
  }

  .bubble.seeking .note-short {
    display: block;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bubble {
    animation: none;
  }

  .bubble:hover,
  .bubble:active {
    scale: none;
  }
}
</style>
