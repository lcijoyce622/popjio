<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<!-- 版面照 design/mockups/v1-visual.html 首頁(手機)、v1-desktop.html 首頁(平板、電腦);泡泡反光照 design/design-system.html:129-138 -->
<script setup lang="ts">
import { CATEGORIES } from '#shared/constants/listing'
import { formatUpdatedOn } from '#shared/rules/date'
import { EMPTY_FILTERS, toListQuery } from '#shared/rules/filter'
import { reportLink } from '#shared/rules/links'

const meta = useListings('meta')
const updatedText = computed(() => formatUpdatedOn(meta.file.value?.updatedOn ?? null))

const categoryTo = (code: (typeof CATEGORIES)[number]['code']) => ({
  path: '/course',
  query: toListQuery({ ...EMPTY_FILTERS, categories: [code] }),
})

// 依類別逛那排在窄畫面左右滑;電腦上也能用滑鼠滾輪與拖曳滑
const chipsRow = ref<HTMLElement | null>(null)
useHorizontalScroll(chipsRow)

// 刊登表單網址由設定提供,只收 https;沒設定或不合格就不顯示刊登那一行
const postUrl = reportLink(useRuntimeConfig().public.formUrlPost)

// 大圖背景的類別圖示磁磚,圖示跟「依類別逛」同一套
const heroPattern = heroPatternUrl(CATEGORIES.map((c) => CATEGORY_ICON_PATHS[c.code]))
</script>

<template>
  <div class="home">
    <section class="hero" :style="{ '--hero-pattern': heroPattern }">
      <div class="intro">
        <h1 class="t-hero">想學一門手藝,<br />先來揪學逛一圈</h1>
        <p class="lead">
          老師、練習模特、合租空間,每週從 Threads 整理好放在這裡,不用自己大海撈針。
        </p>
        <p v-if="updatedText" class="updated t-tiny">本週更新於 {{ updatedText }}・每週一更新</p>
      </div>

      <HomeEntryGrid />

      <section class="browse">
        <h2>依類別逛</h2>
        <div ref="chipsRow" class="chips">
          <NuxtLink v-for="c in CATEGORIES" :key="c.code" class="chip" :to="categoryTo(c.code)">
            <ListingCategoryBlob :code="c.code" size="sm" />
            {{ c.label }}
          </NuxtLink>
        </div>
        <HomePostCta v-if="postUrl" :form-url="postUrl" />
      </section>
    </section>

    <HomeLatestList />

    <p class="notice">
      本站內容由刊登者提供,平台不保證真實性,交易前請自行確認。
      <NuxtLink class="linkbtn" to="/disclaimer">看完整免責聲明</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
.home {
  padding-bottom: var(--s6);
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 540px;
  grid-template-areas:
    'intro bubbles'
    'browse bubbles';
  column-gap: var(--s6);
  align-items: center;
  padding: 28px 0 var(--s5);
  position: relative;
  isolation: isolate;
}

/* 大圖背景:類別圖示散落的白色磁磚,往四周淡出(使用者選,2026-12-15) */
.hero::before {
  content: '';
  position: absolute;
  inset: -20px -40px;
  z-index: -1;
  pointer-events: none;
  background-image: var(--hero-pattern);
  background-size: 260px 260px;
  mask-image: radial-gradient(70% 80% at 60% 45%, #000 40%, transparent 100%);
}

.intro {
  grid-area: intro;
  align-self: end;
}

.intro h1 {
  margin: 0 0 14px;
  letter-spacing: 1px;
}

.lead {
  font-size: 1.125rem;
  color: var(--sub);
  margin: 0 0 var(--s5);
  max-width: 30em;
  text-wrap: balance;
}

.updated {
  display: inline-block;
  background: rgba(255, 255, 255, 0.7);
  border-radius: var(--r-pill);
  padding: var(--s1) 14px;
  margin: 0 0 var(--s4);
}

.browse {
  grid-area: browse;
  align-self: start;
}

.browse h2 {
  font-size: 1rem;
  margin: 0 0 10px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s2);
}

.chips .chip {
  text-decoration: none;
}

.bubbles {
  grid-area: bubbles;
}

.notice {
  margin: var(--s5) 0 0;
}

/* 平板:泡泡移到標語下方 */
@media (max-width: 1099px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'intro'
      'bubbles'
      'browse';
    padding-top: 14px;
  }
}

/* 手機:類別橫向捲動 */
@media (max-width: 767px) {
  .hero {
    padding-top: var(--s2);
  }

  /* 手機畫面窄,磁磚縮小,一個畫面才看得到夠多圖示 */
  .hero::before {
    background-size: 160px 160px;
  }

  .lead {
    font-size: 0.875rem;
    margin-bottom: var(--s3);
  }

  .chips {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-block: var(--s1);
    margin-top: calc(-1 * var(--s1));
  }

  .chips .chip {
    flex: none;
  }
}
</style>
