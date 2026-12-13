<script setup lang="ts">
import { CATEGORIES, type CategoryCode } from '#shared/constants/listing'

const props = defineProps<{ code: CategoryCode; size: 'sm' | 'md' }>()

// 圖示路徑照 design/design-system.html 的 ICON(美甲在 T-005 換新版,設計規範同步改)
const ICON_PATHS: Record<CategoryCode, string[]> = {
  // 美甲:側面斜放的手指,長指甲蓋住指尖,右上一顆亮點(T-005 使用者選 E-4,2026-12-13)
  nail: [
    'M20.0 16.2L15.1 11.2',
    'M14.4 21.8L6.2 13.7A4 4 0 0 1 6.0 8.3',
    'M12.0 14.3C13.2 14.2 15.8 11.7 14.8 9.8L8.9 3.9Q7.5 2.5 5.7 4.4Q3.8 6.2 5.2 7.6Z',
    'M18.5 3.5v3M17 5h3',
  ],
  lash: ['M3 10c3 4.5 15 4.5 18 0', 'M6 13l-1.5 2.5M10 14.5l-.6 3M14 14.5l.6 3M18 13l1.5 2.5'],
  massage: [
    'M12 4c2.2 2.7 2.2 6.3 0 9.5-2.2-3.2-2.2-6.8 0-9.5z',
    'M4 10c3.2 0 6.2 1.6 8 5.2-3.6.6-7-1-8-5.2z',
    'M20 10c-3.2 0-6.2 1.6-8 5.2 3.6.6 7-1 8-5.2z',
    'M6 19.5h12',
  ],
  skincare: [
    'M12 3c3 4 5.5 7 5.5 10.5a5.5 5.5 0 0 1-11 0C6.5 10 9 7 12 3z',
    'M9.8 14a2.4 2.4 0 0 0 2 2.4',
  ],
  brow: [
    'M3 8.5c4-4 12-4 18-1',
    'M5 15c3-3.6 11-3.6 14 0-3 3.6-11 3.6-14 0z',
    'M10.4 15a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0',
  ],
  wax: ['M19 5C12 5 7 9 7 15v2', 'M19 5c0 7-4 11-10 11H7', 'M4.5 20.5L12 13'],
  makeup: ['M9.5 12V7.5l4-3.5v8', 'M8.5 12h6v4h-6z', 'M7.5 16h8v5h-8z'],
}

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
      <path v-for="d in ICON_PATHS[code]" :key="d" :d="d" />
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

.blob.sm {
  width: 30px;
  height: 30px;
}

.blob.sm svg {
  width: 17px;
  height: 17px;
}
</style>
