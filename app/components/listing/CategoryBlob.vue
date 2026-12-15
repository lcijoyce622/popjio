<script setup lang="ts">
import { CATEGORIES, type CategoryCode } from '#shared/constants/listing'

const props = defineProps<{ code: CategoryCode; size: 'sm' | 'md' }>()

const colors = computed(
  () => CATEGORIES.find((c) => c.code === props.code)?.colors ?? ['#ccc', '#999'],
)
</script>

<template>
  <span
    class="blob"
    :class="size"
    :style="{ '--c1': colors[0], '--c2': colors[1] }"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path v-for="d in CATEGORY_ICON_PATHS[code]" :key="d" :d="d" />
    </svg>
  </span>
</template>

<style scoped>
.blob {
  width: 46px;
  height: 46px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  border-radius: 46% 54% 58% 42% / 52% 44% 56% 48%;
  background: linear-gradient(145deg, var(--c1), var(--c2));
  box-shadow:
    inset -4px -5px 9px rgba(0, 0, 0, 0.1),
    inset 4px 4px 8px rgba(255, 255, 255, 0.35);
}

.blob svg {
  width: 24px;
  height: 24px;
}

.blob.md {
  width: 40px;
  height: 40px;
}

.blob.md svg {
  width: 21px;
  height: 21px;
}

.blob.sm {
  width: 30px;
  height: 30px;
}

.blob.sm svg {
  width: 17px;
  height: 17px;
}
</style>
