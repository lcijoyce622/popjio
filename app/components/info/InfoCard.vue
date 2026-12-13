<!-- 說明頁的一段:白色卡片,標題加內文(照 design/mockups/v1-visual.html:320 說明頁每段一張白色卡片) -->
<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="info-card">
    <h2 class="t-dialog">{{ title }}</h2>
    <div class="t-body body"><slot /></div>
  </section>
</template>

<style scoped>
.info-card {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  padding: var(--s4) var(--s5);
  background: var(--card);
  border-radius: var(--r-card);
  box-shadow: var(--sh-card);
}

.info-card h2 {
  margin: 0;
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

.body :deep(p) {
  margin: 0;
}

/* 斷點數字對應 shared/constants/layout.ts(手機 767 以下) */
@media (max-width: 767px) {
  .info-card {
    padding: var(--s4);
  }
}
</style>
