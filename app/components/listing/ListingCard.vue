<script setup lang="ts">
import { describeListing } from '#shared/rules/listing-card'
import { accountLinks, listingPath } from '#shared/rules/links'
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
// 左下角帳號:跟詳情頁一樣前面放官方標誌(Threads 在前、IG 在後);卡片整張是連結,這裡只顯示不做連結(T-017)
const accounts = computed(() => accountLinks(props.listing))

// 點進詳情看過的卡片標「看過」並變淡
const seen = useSeen()
const isSeen = computed(() => seen.isSeen(props.listing.id))
</script>

<template>
  <article class="post" :class="{ seen: isSeen }">
    <NuxtLink class="post-link" :to="listingPath(listing.id)">
      <p class="t-tiny meta">
        <span>{{ text.place }}</span>
        <span v-if="isSeen" class="badge seen-tag">看過</span>
      </p>
      <ListingCategoryBlob
        v-if="text.mainCategory"
        class="cat-icon"
        :code="text.mainCategory"
        size="md"
      />
      <ListingBadges class="tags" :badges="text.badges" />
      <div class="body">
        <p class="snip t-body">{{ listing.excerpt }}</p>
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
      <p class="t-tiny foot">
        <span class="account">
          <template v-if="accounts.length">
            <span v-for="a in accounts" :key="a.kind" class="acc">
              <CommonBrandIcon :kind="a.kind" :size="13" />{{ a.name }}
            </span>
          </template>
          <template v-else>自助刊登</template>
        </span>
        <span class="posted">{{ text.postedOn }}</span>
      </p>
    </NuxtLink>
    <!-- 按鈕不能包在連結裡:放在連結外面,用格線對到地區那一列最右邊 -->
    <ListingFavoriteButton :id="listing.id" class="card-fav" />
  </article>
</template>

<style scoped>
/* 四列(地區、標籤、說明、帳號與發文日)由卡片的格線決定,連結用 subgrid 沿用,愛心才能對到地區那一列 */
/* 兩欄:左欄類別圖示跨地區、標籤兩列;右欄地區、標籤;說明、帳號與發文日橫跨兩欄(使用者選,2026-12-15) */
.post {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  /* 同一排卡片被拉高時,多的高度只給說明那列:地區和標籤不會被撐開,帳號與發文日貼齊卡片底 */
  grid-template-rows: auto auto 1fr auto;
  row-gap: 4px;
  background: var(--card);
  border-radius: var(--r-card);
  box-shadow: var(--sh-card);
  padding: 12px;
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
  grid-row: 1 / 5;
  grid-column: 1 / 3;
  display: grid;
  grid-template-rows: subgrid;
  grid-template-columns: subgrid;
  color: inherit;
  text-decoration: none;
}

/* 沒有類別時左欄是空的,間距放在圖示上,文字才不會空一格 */
.cat-icon {
  grid-row: 1 / 3;
  grid-column: 1;
  align-self: center;
  margin-right: 10px;
}

/* 愛心固定在右上角,標籤換幾行都不動 */
.card-fav {
  grid-row: 1;
  grid-column: 2;
  justify-self: end;
  align-self: center;
  width: 32px;
  height: 32px;
  /* 比地區那行高,上下各借一點,不把那列撐高 */
  margin-block: -8px;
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
  grid-row: 2;
  grid-column: 2;
  align-self: start;
}

/* 說明那列:有圖時 64px 小方圖放右邊、說明在左(使用者選 A,2026-12-15) */
.body {
  grid-row: 3;
  grid-column: 1 / 3;
  display: flex;
  gap: 10px;
  margin-top: 6px;
}

.thumb {
  flex: none;
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 12px;
}

.snip {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.t-tiny {
  margin: 0;
}

/* 地區靠左;右邊留位置給愛心 */
.meta {
  grid-row: 1;
  grid-column: 2;
  align-self: end;
  display: flex;
  justify-content: space-between;
  gap: var(--s2);
  padding-right: 38px;
}

/* 帳號靠左、發文日靠右;帳號太長截斷 */
.foot {
  grid-row: 4;
  grid-column: 1 / 3;
  display: flex;
  justify-content: space-between;
  gap: var(--s2);
  margin-top: 6px;
}

.account {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: var(--s3);
  overflow: hidden;
  white-space: nowrap;
}

.acc {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.posted {
  flex: none;
}
</style>
