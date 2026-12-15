<script setup lang="ts">
import type { ListingImage } from '#shared/types/listing'

// start:一打開就停在第幾張(從 0 起算),放大檢視從縮圖點進來時用
const props = withDefaults(defineProps<{ images: ListingImage[]; start?: number }>(), { start: 0 })

const track = ref<HTMLElement | null>(null)
// 目前看到第幾張(從 0 起算),由捲動位置算出來
const current = ref(0)

function onScroll() {
  const el = track.value
  if (!el || el.clientWidth === 0) return
  current.value = Math.min(
    props.images.length - 1,
    Math.max(0, Math.round(el.scrollLeft / el.clientWidth)),
  )
}

onMounted(() => {
  const el = track.value
  if (!el || props.start === 0) return
  el.scrollTo({ left: props.start * el.clientWidth, behavior: 'auto' })
  current.value = props.start
})

function go(step: number) {
  const el = track.value
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollTo({
    left: (current.value + step) * el.clientWidth,
    behavior: reduce ? 'auto' : 'smooth',
  })
}
</script>

<template>
  <div class="gallery">
    <div
      ref="track"
      class="gallery-track"
      role="group"
      aria-label="刊登者提供的圖片"
      tabindex="0"
      @scroll.passive="onScroll"
    >
      <img
        v-for="(img, i) in images"
        :key="img.src"
        :src="img.src"
        :width="img.width"
        :height="img.height"
        :alt="`刊登者提供的圖片(第 ${i + 1} 張)`"
        :loading="i > 0 ? 'lazy' : undefined"
      />
    </div>
    <div v-if="images.length > 1" class="gallery-nav">
      <button
        type="button"
        class="iconbtn"
        aria-label="上一張"
        :disabled="current === 0"
        @click="go(-1)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.3"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M14.5 5.5L8 12l6.5 6.5" />
        </svg>
      </button>
      <span class="gallery-count t-tiny" aria-live="polite"
        >{{ current + 1 }} / {{ images.length }}</span
      >
      <button
        type="button"
        class="iconbtn"
        aria-label="下一張"
        :disabled="current === images.length - 1"
        @click="go(1)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.3"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M9.5 5.5L16 12l-6.5 6.5" />
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.gallery {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

.gallery-track {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
}

.gallery-track img {
  flex: 0 0 100%;
  scroll-snap-align: center;
  width: 100%;
  height: auto;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 12px;
}

.gallery-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--s3);
}

.gallery-nav .iconbtn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
