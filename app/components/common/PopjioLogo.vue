<!-- logo:漸層果凍 P + 小球;play 為真時播一次「頂球」。SVG 與動畫照 design/design-system.html:88-94、:316(跟 app/assets/images/popjio-logo.svg 同一份圖) -->
<script setup lang="ts">
defineProps<{ play?: boolean }>()

const id = useId()
const P_PATH =
  'M53 10C73 10 88 25 88 44C88 63 73 76 54 76C51 76 48.5 75.7 46 75V83C46 90.5 41 96 34 96C27 96 22 90.5 22 83V42C22 23 35 10 53 10Z'
</script>

<template>
  <svg class="plogo" :class="{ play }" viewBox="0 0 110 110" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}g`" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stop-color="#FF9DB9" />
        <stop offset="0.55" stop-color="#F0507F" />
        <stop offset="1" stop-color="#FF8A3D" />
      </linearGradient>
      <radialGradient :id="`${id}s`" cx="0.35" cy="0.25" r="0.9">
        <stop offset="0.5" stop-color="#000" stop-opacity="0" />
        <stop offset="1" stop-color="#7a0f3a" stop-opacity="0.22" />
      </radialGradient>
      <radialGradient :id="`${id}l`" cx="0.35" cy="0.22" r="0.55">
        <stop offset="0" stop-color="#fff" stop-opacity="0.5" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="`${id}b`" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stop-color="#FFD9A8" />
        <stop offset="0.6" stop-color="#FF9E4F" />
        <stop offset="1" stop-color="#F07A2B" />
      </radialGradient>
      <clipPath :id="`${id}c`"><path :d="P_PATH" /></clipPath>
    </defs>
    <g transform="translate(4 4)">
      <g class="pp">
        <path :d="P_PATH" :fill="`url(#${id}g)`" />
        <path :d="P_PATH" :fill="`url(#${id}l)`" />
        <path :d="P_PATH" :fill="`url(#${id}s)`" />
        <g :clip-path="`url(#${id}c)`">
          <path
            :d="P_PATH"
            fill="none"
            stroke="#fff"
            stroke-opacity=".28"
            stroke-width="5"
            transform="translate(2.2 2.6)"
          />
        </g>
        <ellipse
          cx="38"
          cy="27"
          rx="9"
          ry="4.5"
          fill="#fff"
          opacity=".75"
          transform="rotate(-32 38 27)"
        />
        <circle cx="28" cy="38" r="2.2" fill="#fff" opacity=".7" />
        <ellipse cx="55" cy="43" rx="11.5" ry="11" fill="#fff" opacity=".95" />
        <ellipse
          cx="55"
          cy="44"
          rx="11.5"
          ry="11"
          fill="none"
          stroke="#C93467"
          stroke-opacity=".25"
          stroke-width="1.5"
        />
      </g>
      <g class="pb">
        <circle cx="92" cy="86.5" r="9.5" :fill="`url(#${id}b)`" />
        <ellipse
          cx="88.7"
          cy="82.7"
          rx="2.85"
          ry="1.6"
          fill="#fff"
          opacity=".8"
          transform="rotate(-30 88.7 82.7)"
        />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.plogo {
  overflow: visible;
  flex: none;
}

.pp,
.pb {
  transform-box: fill-box;
  transform-origin: 50% 100%;
}

.play .pp {
  animation: plogo-p 1.5s cubic-bezier(0.35, 0.1, 0.35, 1) both;
}

.play .pb {
  animation: plogo-ball 1.5s cubic-bezier(0.35, 0.1, 0.35, 1) both;
}

@keyframes plogo-ball {
  0% {
    transform: translate(0, 0) scale(1, 1);
  }

  7% {
    transform: translate(0, 0) scale(1.2, 0.76);
  }

  24% {
    transform: translate(-18px, -108px) scale(0.94, 1.06);
  }

  38% {
    transform: translate(-37px, -72px) scale(1.14, 0.84);
  }

  54% {
    transform: translate(-28px, -128px) scale(0.93, 1.08);
  }

  72% {
    transform: translate(0, 0) scale(1.24, 0.74);
  }

  82% {
    transform: translate(0, -14px) scale(0.98, 1.02);
  }

  91% {
    transform: translate(0, 0) scale(1.1, 0.9);
  }

  100% {
    transform: translate(0, 0) scale(1, 1);
  }
}

@keyframes plogo-p {
  0%,
  32% {
    transform: scale(1, 1);
  }

  38% {
    transform: scale(1.15, 0.83);
  }

  48% {
    transform: scale(0.91, 1.12);
  }

  58% {
    transform: scale(1.06, 0.94);
  }

  68% {
    transform: scale(0.97, 1.03);
  }

  78%,
  100% {
    transform: scale(1, 1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .play .pp,
  .play .pb {
    animation: none;
  }
}
</style>
