<!-- 出錯時的 logo「掉眼淚」:SVG 與動畫照 design/design-system.html:103-110、:322 -->
<script setup lang="ts">
const id = useId()
</script>

<template>
  <svg class="psad" viewBox="0 0 110 110" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}g`" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="#FFC4D3" />
        <stop offset="0.58" stop-color="#F47FA0" />
        <stop offset="1" stop-color="#F9A27C" />
      </linearGradient>
      <radialGradient :id="`${id}s`" cx="0.35" cy="0.25" r="0.9">
        <stop offset="0.5" stop-color="#000" stop-opacity="0" />
        <stop offset="1" stop-color="#7a0f3a" stop-opacity="0.2" />
      </radialGradient>
      <linearGradient :id="`${id}t`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#CDE9FF" />
        <stop offset="1" stop-color="#4FA3F2" />
      </linearGradient>
      <radialGradient :id="`${id}b`" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stop-color="#FFE0BA" />
        <stop offset="0.6" stop-color="#FBAE6E" />
        <stop offset="1" stop-color="#EF8F4C" />
      </radialGradient>
    </defs>
    <ellipse cx="60" cy="103" rx="38" ry="3" fill="#C93467" opacity=".12" />
    <g transform="translate(4 4)">
      <g class="sp">
        <path
          d="M53 10C73 10 88 25 88 44C88 63 73 76 54 76C51 76 48.5 75.7 46 75V83C46 90.5 41 96 34 96C27 96 22 90.5 22 83V42C22 23 35 10 53 10Z"
          :fill="`url(#${id}g)`"
        />
        <path
          d="M53 10C73 10 88 25 88 44C88 63 73 76 54 76C51 76 48.5 75.7 46 75V83C46 90.5 41 96 34 96C27 96 22 90.5 22 83V42C22 23 35 10 53 10Z"
          :fill="`url(#${id}s)`"
        />
        <ellipse
          cx="38"
          cy="27"
          rx="8"
          ry="4"
          fill="#fff"
          opacity=".6"
          transform="rotate(-32 38 27)"
        />
        <ellipse cx="55" cy="43" rx="11.5" ry="11" fill="#fff" opacity=".95" />
        <ellipse
          cx="55"
          cy="44"
          rx="11.5"
          ry="11"
          fill="none"
          stroke="#C93467"
          stroke-opacity=".22"
          stroke-width="1.5"
        />
        <path
          class="st"
          d="M55 52c2.8 3.8 3.6 5.4 3.6 6.9a3.6 3.6 0 0 1-7.2 0c0-1.5.8-3.1 3.6-6.9z"
          :fill="`url(#${id}t)`"
        />
      </g>
      <g class="sb">
        <circle cx="92" cy="86.5" r="9.5" :fill="`url(#${id}b)`" />
        <ellipse
          cx="88.7"
          cy="82.7"
          rx="2.85"
          ry="1.6"
          fill="#fff"
          opacity=".75"
          transform="rotate(-30 88.7 82.7)"
        />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.psad {
  width: 120px;
  height: 120px;
  overflow: visible;
  flex: none;
  filter: drop-shadow(0 4px 6px rgba(240, 80, 127, 0.16));
}

.psad .sp,
.psad .sb,
.psad .st {
  transform-box: fill-box;
}

.psad .sp {
  transform-origin: 50% 100%;
  transform: rotate(6deg) scale(1.02, 0.95);
  animation: psad-p 3.2s ease-in-out infinite;
}

.psad .sb {
  transform-origin: 50% 100%;
  animation: psad-ball 3.2s ease-in-out infinite;
}

.psad .st {
  transform-origin: 50% 0;
  opacity: 0;
  animation: psad-tear 1.6s ease-in infinite;
}

@keyframes psad-p {
  0%,
  100% {
    transform: rotate(6deg) scale(1.02, 0.95);
  }
  50% {
    transform: rotate(9deg) scale(1.05, 0.91);
  }
  62% {
    transform: rotate(5deg) scale(1, 0.98);
  }
  74% {
    transform: rotate(8deg) scale(1.04, 0.93);
  }
}

@keyframes psad-tear {
  0% {
    transform: translateY(0) scale(0.2);
    opacity: 0;
  }
  22% {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  40% {
    transform: translateY(2px) scale(1);
    opacity: 1;
  }
  100% {
    transform: translateY(40px) scale(0.85);
    opacity: 0;
  }
}

@keyframes psad-ball {
  0%,
  44%,
  100% {
    transform: translateX(0) scale(1, 1);
  }
  56% {
    transform: translateX(-26px) scale(0.9, 1.08);
  }
  62% {
    transform: translateX(-30px) scale(0.84, 1.1);
  }
  74% {
    transform: translateX(-12px) scale(1, 1);
  }
  84% {
    transform: translateX(0) scale(1.06, 0.94);
  }
}

@media (prefers-reduced-motion: reduce) {
  .psad .sp,
  .psad .sb {
    animation: none;
  }
  .psad .st {
    animation: none;
    opacity: 1;
  }
}
</style>
