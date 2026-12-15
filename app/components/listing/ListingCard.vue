<script setup lang="ts">
import { describeListing } from '#shared/rules/listing-card'
import { listingPath } from '#shared/rules/links'
import type { CategoryCode } from '#shared/constants/listing'
import type { Listing } from '#shared/types/listing'

const props = defineProps<{
  listing: Listing
  today: string
  focus?: readonly CategoryCode[]
}>()

const text = computed(() => describeListing(props.listing, props.today, props.focus))
// 自助刊登附的第一張圖(整理的貼文沒有圖)
const cover = computed(() => props.listing.images[0] ?? null)

// 點進詳情看過的卡片標「看過」並變淡
const seen = useSeen()
const isSeen = computed(() => seen.isSeen(props.listing.id))
</script>

<template>
  <article class="post" :class="{ seen: isSeen }">
    <NuxtLink class="post-link" :to="listingPath(listing.id)">
      <p class="t-tiny meta">
        <span>{{ text.place }}<template v-if="text.isSelf">・自助刊登</template></span>
        <span v-if="isSeen" class="badge seen-tag">看過</span>
        <span class="ago">{{ text.ago }}</span>
      </p>
      <div class="top">
        <ListingCategoryBlob v-if="text.mainCategory" :code="text.mainCategory" size="md" />
        <ListingBadges class="tags" :badges="text.badges" />
        <img
          v-if="cover"
          class="thumb"
          :src="cover.src"
          :width="cover.width"
          :height="cover.height"
          alt="刊登者提供的圖片(第 1 張)"
          loading="lazy"
        />
      </div>
      <p class="snip t-body">{{ listing.excerpt }}</p>
    </NuxtLink>
    <!-- 按鈕不能包在連結裡:放在連結外面,用格線對到標籤那一列最右邊(照設計規範) -->
    <ListingFavoriteButton :id="listing.id" class="card-fav" />
  </article>
</template>

<style scoped>
/* 三列(地區、標籤、說明)由卡片的格線決定,連結用 subgrid 沿用,愛心才能對到標籤那一列 */
.post {
  display: grid;
  grid-template-rows: auto auto auto;
  row-gap: 10px;
  background: var(--card);
  border-radius: var(--r-card);
  box-shadow: var(--sh-card);
  padding: 16px;
  border: 2px solid transparent;
  transition:
    transform 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

/* 滑過(有滑鼠的裝置):照 design/mockups/v1-desktop.html,上浮 2px、底色變白,陰影略深 */
@media (hover: hover) {
  .post:hover {
    transform: translateY(-2px);
    background: #fff;
    box-shadow:
      var(--sh-card),
      0 10px 22px rgba(240, 80, 127, 0.14);
  }
}

@media (prefers-reduced-motion: reduce) {
  .post {
    transition: none;
  }

  .post:hover {
    transform: none;
  }
}

/* 用鍵盤選到卡片連結時,焦點框畫在整張卡片外(跟著圓角);滑鼠點擊不畫(使用者回報,2026-12-13);愛心有自己的焦點框 */
.post:has(.post-link:focus-visible) {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}

.post-link:focus-visible {
  outline: none;
}

.post-link {
  grid-row: 1 / 4;
  grid-column: 1;
  display: grid;
  grid-template-rows: subgrid;
  color: inherit;
  text-decoration: none;
}

/* 右邊留位置給愛心 */
.top {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding-right: 36px;
}

.card-fav {
  grid-row: 2;
  grid-column: 1;
  justify-self: end;
  align-self: start;
  width: 32px;
  height: 32px;
}

.card-fav :deep(svg) {
  width: 21px;
  height: 21px;
}

/* 看過:底色變淡、拿掉陰影,文字顏色不變(維持對比) */
.post.seen {
  background: rgba(255, 255, 255, 0.55);
  box-shadow: none;
}

/* 沿用全站 .badge,只覆寫差異:白底細框、灰字、細字 */
.seen-tag {
  flex: none;
  margin-left: auto;
  line-height: 20px;
  border: 1px solid var(--line);
  color: var(--sub);
  background: #fff;
  font-weight: 400;
}

.tags {
  flex: 1;
  padding-top: 2px;
}

/* 排法 A:標籤那一列最右邊(愛心左邊)一張小方圖 */
.thumb {
  flex: none;
  width: 72px;
  height: 72px;
  object-fit: cover;
  border-radius: var(--r-card);
}

.snip {
  margin: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.t-tiny {
  margin: 0;
}

/* 地區靠左、幾天前收錄靠右 */
.meta {
  display: flex;
  justify-content: space-between;
  gap: var(--s2);
}

.ago {
  flex: none;
}
</style>
