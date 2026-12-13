<!-- 框樣式同 design/mockups/v1-visual.html:229 的嵌入框 -->
<script setup lang="ts">
defineProps<{ excerpt: string }>()
</script>

<template>
  <section class="self" aria-label="刊登內容">
    <span class="from t-tiny">自助刊登</span>
    <p class="text t-body">{{ excerpt }}</p>
    <p class="t-tiny note">這則是刊登者本人填寫、經審核後上架的文字,本站沒有查證內容。</p>
  </section>
</template>

<style scoped>
.self {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.15);
  border-radius: 16px;
  color: var(--ink);
}

.from {
  align-self: flex-end;
}

.text {
  margin: 0;
  white-space: pre-line;
}

.note {
  margin: 0;
}
</style>
