<script setup lang="ts">
import type { ListingsStatus } from '#shared/rules/listings-view'

defineProps<{ status: ListingsStatus; loadingLabel: string }>()

function reload() {
  window.location.reload()
}
</script>

<template>
  <CommonPopjioLoading v-if="status === 'loading'" :label="loadingLabel" />
  <div v-else-if="status === 'error'" class="state state-error">
    <CommonPopjioSad />
    <b class="t-dialog">資料暫時讀不到</b>
    <p class="t-body">可能是網路不穩,或我們這邊出了狀況。</p>
    <button type="button" class="btn primary" @click="reload">重新整理</button>
  </div>
</template>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s2);
  padding: var(--s6) 0;
  text-align: center;
}

.state p {
  margin: 0;
  color: var(--sub);
}
</style>
