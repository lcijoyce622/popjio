<script setup lang="ts">
import { describeListing } from '#shared/rules/listing-card'
import type { CategoryCode } from '#shared/constants/listing'
import type { Listing } from '#shared/types/listing'

const props = defineProps<{
  listing: Listing
  today: string
  focus?: readonly CategoryCode[]
}>()

const text = computed(() => describeListing(props.listing, props.today, props.focus))
</script>

<template>
  <article class="post">
    <NuxtLink class="post-link" :to="'/p/' + listing.id">
      <p class="t-tiny meta">
        <span>{{ text.place }}<template v-if="text.isSelf">・自助刊登</template></span>
        <span class="ago">{{ text.ago }}</span>
      </p>
      <div class="top">
        <ListingCategoryBlob v-if="text.mainCategory" :code="text.mainCategory" size="md" />
        <div class="tags">
          <span
            v-for="b in text.badges"
            :key="b.kind + b.text"
            class="badge"
            :class="{ new: b.kind === 'new', org: b.kind === 'org', cat: b.kind === 'category' }"
          >
            {{ b.text }}
          </span>
        </div>
      </div>
      <p class="snip t-body">{{ listing.excerpt }}</p>
    </NuxtLink>
  </article>
</template>

<style scoped>
.post {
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

/* 鍵盤焦點框畫在整張卡片外(跟著圓角),內層連結不再自己畫方框 */
.post:focus-within {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}

.post-link:focus-visible {
  outline: none;
}

.post-link {
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: inherit;
  text-decoration: none;
}

.top {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  flex: 1;
  padding-top: 2px;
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
