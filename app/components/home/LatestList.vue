<script setup lang="ts">
import { EMPTY_FILTERS, toListQuery } from '#shared/rules/filter'

const latest = useListings('latest')
const today = useToday(() => latest.file.value?.builtAt)
const allNewTo = { path: '/course', query: toListQuery({ ...EMPTY_FILTERS, onlyNew: true }) }
</script>

<template>
  <section class="latest">
    <div class="sec">
      <h2>本週新收錄</h2>
      <NuxtLink class="linkbtn push" :to="allNewTo">看全部</NuxtLink>
    </div>
    <CommonListingsState :status="latest.status.value" loading-label="正在整理這週的貼文…" />
    <div v-if="latest.status.value === 'ready' || latest.status.value === 'empty'" class="grid">
      <ListingCard
        v-for="item in latest.file.value?.items ?? []"
        :key="item.id"
        :listing="item"
        :today="today"
      />
    </div>
  </section>
</template>

<style scoped>
.sec {
  display: flex;
  align-items: center;
  margin: var(--s3) 0 14px;
}

.sec h2 {
  font-size: 1.25rem;
  margin: 0;
}

.push {
  margin-left: auto;
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--s4);
}

/* 平板:卡片兩欄 */
@media (max-width: 1099px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* 手機:卡片一欄 */
@media (max-width: 767px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
