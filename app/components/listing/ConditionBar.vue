<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<script setup lang="ts">
defineProps<{ title: string; parts: readonly string[] }>()
const emit = defineEmits<{ edit: [] }>()
</script>

<template>
  <div class="bar" role="region" aria-label="目前條件">
    <p class="text">
      <b class="title">{{ title }}</b>
      <span v-for="part in parts" :key="part">・{{ part }}</span>
    </p>
    <button type="button" class="edit" @click="emit('edit')">改條件</button>
  </div>
</template>

<style scoped>
/* 固定在畫面最上方,寬度跟頁面內容區(.wrap 去掉左右留白)一樣 */
.bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  width: calc(100% - 2 * var(--s6));
  max-width: 1360px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: var(--s3);
  padding: 10px 16px;
  border-radius: 0 0 var(--r-box) var(--r-box);
  background: rgba(255, 240, 245, 0.92);
  backdrop-filter: blur(8px);
  box-shadow: 0 4px 12px rgba(240, 80, 127, 0.15);
  font-size: 14px;
  font-weight: 700;
}

.text {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.title {
  color: var(--pri-text);
}

.edit {
  flex: none;
  height: 32px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--r-pill);
  background: #fff;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
}

@media (max-width: 767px) {
  .bar {
    width: calc(100% - 2 * var(--s4));
  }
}
</style>
