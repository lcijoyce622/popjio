<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<!-- 版面照 design/mockups/v1-visual.html 我的收藏、v1-desktop.html 我的收藏 -->
<script setup lang="ts">
import { LIST_BATCH_SIZE } from '#shared/constants/listing'
import { FAVORITES_DESCRIPTION } from '#shared/constants/seo'

usePageSeo({ title: '我的收藏', description: FAVORITES_DESCRIPTION })

const { status, listings, removedCount, dismissRemoved, builtAt } = useFavoriteListings()
const today = useToday(builtAt)
const { visible, hasMore, sentinel } = useInfiniteList(listings, LIST_BATCH_SIZE)
</script>

<template>
  <div class="fav-page">
    <h1 class="t-page">我的收藏</h1>
    <p class="notice info">
      <svg
        class="info-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.3"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5.5M12 7.6v.2" />
      </svg>
      <span>收藏只存在這個瀏覽器裡,不用登入。換手機、換瀏覽器或清除瀏覽資料後會不見。</span>
    </p>
    <div v-if="removedCount > 0" class="notice removed" aria-live="polite">
      <span>有 {{ removedCount }} 則收藏已經下架,已幫你從收藏移除</span>
      <button type="button" class="close" aria-label="關閉提示" @click="dismissRemoved">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.3"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
        </svg>
      </button>
    </div>

    <CommonListingsState
      v-if="status === 'loading' || status === 'error'"
      :status="status"
      loading-label="正在整理你的收藏…"
    />

    <div v-else-if="status === 'empty'" class="state state-empty">
      <CommonPopjioSad />
      <b class="t-dialog">還沒有收藏</b>
      <p class="t-body">在卡片或內容頁按愛心,就會出現在這裡。</p>
      <NuxtLink class="btn primary" to="/course">去逛逛</NuxtLink>
    </div>

    <template v-else>
      <div class="grid">
        <ListingCard v-for="item in visible" :key="item.id" :listing="item" :today="today" />
      </div>
      <div v-if="hasMore" ref="sentinel" class="sentinel" aria-hidden="true" />
    </template>
  </div>
</template>

<style scoped>
.fav-page {
  display: flex;
  flex-direction: column;
  gap: var(--s4);
  padding: var(--s2) 0 var(--s6);
}

.fav-page h1,
.fav-page .notice {
  margin: 0;
}

/* 說明前面的提醒圖示,跟第一行文字對齊 */
.info {
  display: flex;
  align-items: flex-start;
  gap: var(--s2);
}

.info-icon {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 2px;
}

/* 下架提示:用內文色,跟上面的說明區分開;右邊關閉按鈕(圖示照 design/mockups/v1-desktop.html 的 dClose) */
.removed {
  display: flex;
  align-items: center;
  gap: var(--s2);
  color: var(--ink);
}

.removed span {
  flex: 1;
}

.close {
  flex: none;
  /* 可點範圍 44px(專案手機按鈕下限,見 tests/e2e/shell.spec.ts 的 UI-18),用負邊距不撐高提示 */
  width: 44px;
  height: 44px;
  margin: -12px -12px -12px 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--sub);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.close svg {
  width: 18px;
  height: 18px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--s4);
}

.sentinel {
  height: 1px;
}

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

@media (max-width: 1099px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
