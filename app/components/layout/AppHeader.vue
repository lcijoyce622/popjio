<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<script setup lang="ts">
import logoUrl from '~/assets/images/popjio-logo.svg'
import { LISTING_TYPES, type ListingType, type ListingTypeIcon } from '#shared/constants/listing'
import { sharedQuery } from '#shared/rules/filter'
import { toListingType } from '#shared/rules/labels'

// 入口圖示路徑照 design/mockups/v1-desktop.html 的 EICON
const ENTRY_ICON_PATHS: Record<ListingTypeIcon, string[]> = {
  book: ['M3 6c3-1 6-1 9 1 3-2 6-2 9-1v12c-3-1-6-1-9 1-3-2-6-2-9-1z', 'M12 7v12'],
  hand: [
    'M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.5-1.6L8 14.5',
  ],
  ask: ['M4 5h16v11H9l-5 4z', 'M10 9.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3M12 14.3v.1'],
  home: ['M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z'],
}

// 在列表頁時,入口連結帶上共同條件(類別、縣市、關鍵字、只看本週新增)
const route = useRoute()
const currentType = computed(() => toListingType(route.params.type))
const listFilters = useListFilters(computed(() => currentType.value ?? 'course'))
const carried = computed(() => (currentType.value ? sharedQuery(listFilters.value) : {}))
const entryTo = (code: ListingType) => ({ path: `/${code}`, query: carried.value })
</script>

<template>
  <header class="hd">
    <NuxtLink class="logo" to="/">
      <img :src="logoUrl" alt="揪學 Popjio 首頁" width="40" height="40" />
      <b aria-hidden="true">揪學</b>
      <i aria-hidden="true">Popjio</i>
    </NuxtLink>
    <nav class="entries" aria-label="四個入口">
      <NuxtLink
        v-for="t in LISTING_TYPES"
        :key="t.code"
        :to="entryTo(t.code)"
        :aria-current="currentType === t.code ? 'page' : undefined"
      >
        <svg
          class="entry-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path v-for="d in ENTRY_ICON_PATHS[t.icon]" :key="d" :d="d" />
        </svg>
        {{ t.label }}
      </NuxtLink>
    </nav>
    <NuxtLink class="btn fav push" to="/favorites" aria-label="我的收藏">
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

.logo img {
  align-self: center;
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

.entry-icon {
  width: 18px;
  height: 18px;
  flex: none;
}

.fav svg {
  color: var(--pri);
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
    padding: var(--s1) 0;
    gap: var(--s1);
  }

  .entries a {
    flex: none;
    height: 34px;
  }
}
</style>
