<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<script setup lang="ts">
import { LISTING_TYPES, type ListingType } from '#shared/constants/listing'
import { sharedQuery } from '#shared/rules/filter'
import { toListingType } from '#shared/rules/labels'
import { reportLink } from '#shared/rules/links'

// 在列表頁時,入口連結帶上共同條件(類別、縣市、關鍵字、只看本週新增)
const route = useRoute()
const currentType = computed(() => toListingType(route.params.type))
const listFilters = useListFilters(computed(() => currentType.value ?? 'course'))
const carried = computed(() => (currentType.value ? sharedQuery(listFilters.value) : {}))
const entryTo = (code: ListingType) => ({ path: `/${code}`, query: carried.value })

// 入口名稱後面的筆數;資料沒到或讀不到就是 undefined,不顯示
const { file } = useListings('meta')
const countOf = (code: ListingType) => file.value?.counts?.[code]
// 有筆數時,螢幕閱讀器讀成「找老師,209 則」
const entryLabel = (t: { code: ListingType; label: string }) => {
  const n = countOf(t.code)
  return n === undefined ? undefined : `${t.label},${n} 則`
}

// 首頁的頁首 logo 播一次頂球;整頁載入時等全畫面動畫結束才開始(站內回首頁時它早已結束,馬上播)
const splashDone = useSplashDone()
const playLogo = computed(() => route.path === '/' && splashDone.value)

// 刊登表單網址由設定提供,只收 https;沒設定或不合格、或在首頁(首頁有自己的刊登一行)就不顯示「我要刊登」
const postUrl = reportLink(useRuntimeConfig().public.formUrlPost)
const showPost = computed(() => !!postUrl && route.path !== '/')

// 手機上四個入口那排左右滑;電腦窄視窗也能用滑鼠滾輪與拖曳滑
const entriesEl = ref<HTMLElement | null>(null)
useHorizontalScroll(entriesEl)
</script>

<template>
  <header class="hd">
    <NuxtLink class="logo" to="/" aria-label="揪學 Popjio 首頁">
      <CommonPopjioLogo class="logo-mark" :play="playLogo" />
      <b aria-hidden="true">揪學</b>
      <i aria-hidden="true">Popjio</i>
    </NuxtLink>
    <nav ref="entriesEl" class="entries" aria-label="四個入口">
      <NuxtLink
        v-for="t in LISTING_TYPES"
        :key="t.code"
        :to="entryTo(t.code)"
        :aria-label="entryLabel(t)"
        :aria-current="currentType === t.code ? 'page' : undefined"
      >
        <CommonEntryIcon class="entry-icon" :icon="t.icon" />
        {{ t.label }}
        <span v-if="countOf(t.code) !== undefined" class="count" aria-hidden="true">{{
          countOf(t.code)
        }}</span>
      </NuxtLink>
    </nav>
    <LayoutHeaderPostButton v-if="showPost && postUrl" class="push" :url="postUrl" />
    <NuxtLink class="btn fav" :class="{ push: !showPost }" to="/favorites" aria-label="我的收藏">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.3"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M12 20c-.4 0-.8-.2-1.1-.4C7.6 17.3 4 14.3 4 10.4 4 7.9 5.9 6 8.3 6c1.5 0 2.8.7 3.7 1.9C12.9 6.7 14.2 6 15.7 6 18.1 6 20 7.9 20 10.4c0 3.9-3.6 6.9-6.9 9.2-.3.2-.7.4-1.1.4z"
        />
      </svg>
      <span class="fav-text" aria-hidden="true">我的收藏</span>
    </NuxtLink>
    <LayoutHeaderMenu />
  </header>
</template>

<style scoped>
.hd {
  height: 76px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo {
  display: flex;
  align-items: baseline;
  gap: var(--s2);
  margin-right: 22px;
  color: var(--ink);
  text-decoration: none;
}

.logo-mark {
  align-self: center;
  width: 40px;
  height: 40px;
}

.logo b {
  font-size: 26px;
  letter-spacing: 1px;
}

.logo i {
  font-style: normal;
  font-size: 14px;
  font-weight: 700;
  color: var(--pri-text);
}

.entries {
  display: flex;
  gap: var(--s1);
}

.entries a {
  height: 40px;
  padding: 0 var(--s4);
  border-radius: var(--r-pill);
  font-family: var(--font-head);
  font-size: 15px;
  font-weight: 700;
  color: var(--sub);
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 6px;
}

.count {
  margin-left: 2px;
  font-size: 11px;
  font-weight: 700;
  opacity: 0.65;
}

.entry-icon {
  width: 18px;
  height: 18px;
  flex: none;
}

.fav svg {
  color: var(--pri);
}

.fav {
  margin-left: var(--s2);
}

.entries a:hover {
  background: rgba(255, 255, 255, 0.6);
  color: var(--ink);
}

.entries a[aria-current='page'] {
  background: #fff;
  color: var(--pri-text);
  box-shadow: 0 4px 10px rgba(240, 80, 127, 0.15);
}

.btn {
  height: 42px;
  padding: 0 20px;
  border-radius: var(--r-pill);
  background: rgba(255, 255, 255, 0.85);
  color: var(--ink);
  font-weight: 700;
  font-size: 14px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.btn:hover {
  background: #fff;
}

.btn svg {
  width: 20px;
  height: 20px;
  flex: none;
}

.push {
  margin-left: auto;
}

/* 平板:768~1099 */
@media (max-width: 1099px) {
  .hd {
    gap: 6px;
  }

  .logo {
    margin-right: var(--s2);
  }

  .entries a {
    padding: 0 var(--s3);
    font-size: 14px;
  }

  .fav {
    width: 42px;
    padding: 0;
    gap: 0;
  }

  .fav-text {
    display: none;
  }

  .entry-icon {
    display: none;
  }
}

/* 手機:767 以下,頁首兩列 */
@media (max-width: 767px) {
  .hd {
    height: auto;
    flex-wrap: wrap;
    padding: var(--s2) 0 var(--s1);
  }

  .logo {
    order: 1;
  }

  .post,
  .fav,
  .menu-wrap {
    order: 2;
  }

  .entries {
    order: 3;
    flex: 1 0 100%;
    display: flex;
    overflow-x: auto;
    white-space: nowrap;
    padding: 5px 0;
    gap: var(--s1);
    /* 頁首只有四個入口,右邊被切到的就看得出能滑;不顯示全站的淺粉捲軸(使用者決定,2026-12-13) */
    scrollbar-width: none;
  }

  .entries::-webkit-scrollbar {
    display: none;
  }

  .entries a {
    position: relative;
    flex: none;
    height: 34px;
  }

  /* 可點範圍上下各多 5px,湊到 44px;橫向捲動容器的上下留白要夠才不會被切掉 */
  .entries a::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: -5px;
    bottom: -5px;
  }
}
</style>
