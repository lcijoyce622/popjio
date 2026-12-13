<!-- 詳情卡片上方:類型、類別標籤與地區、來源資訊標籤排一列,費用單獨一行(使用者決定,2026-12-13);幾天前收錄在卡片右下角,由頁面畫 -->
<script setup lang="ts">
import type { DetailText } from '#shared/rules/detail'

defineProps<{ text: DetailText }>()
</script>

<template>
  <div class="head">
    <div class="tags">
      <ListingBadges :badges="text.badges" />
      <span v-for="t in text.infoTags" :key="t" class="badge info">{{ t }}</span>
    </div>
    <p v-if="text.fee" class="fee">{{ text.fee }}</p>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  flex-direction: column;
  gap: var(--s3);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

/* 資訊標籤:跟類型、類別區分開,用白底細框、內文色 */
.badge.info {
  background: #fff;
  border: 1px solid var(--line);
  color: var(--ink);
  line-height: 20px;
  font-weight: 400;
}

/* 費用:深色粗體,比內文大一級 */
.fee {
  margin: 0;
  color: var(--ink);
  font-weight: 700;
  font-size: 1.125rem;
}
</style>
