<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<!-- 版面照 design/mockups/v1-visual.html 列表(手機)、v1-desktop.html 列表(平板、電腦) -->
<script setup lang="ts">
import { LIST_BATCH_SIZE } from '#shared/constants/listing'
import { TYPE_DESCRIPTIONS } from '#shared/constants/seo'
import {
  EMPTY_FILTERS,
  filterListings,
  isFiltered,
  sortListings,
  toListQuery,
} from '#shared/rules/filter'
import { categoryLabel, countyLabel, toListingType, typeLabel } from '#shared/rules/labels'
import { listingPath } from '#shared/rules/links'
import type { Listing, ListFilters } from '#shared/types/listing'

const route = useRoute()
const router = useRouter()

definePageMeta({
  validate: (to) => toListingType(to.params.type) !== null,
})

const type = toListingType(route.params.type)
if (!type) throw createError({ statusCode: 404, statusMessage: '找不到這個入口' })
const title = typeLabel(type)

usePageSeo({ title, description: TYPE_DESCRIPTIONS[type] })

const { status, file, loaded } = useListings(type)
const nuxtApp = useNuxtApp()

// 打包時登記這一類每一則的詳情頁網址(資料要到 onServerPrefetch 才讀回來)
if (import.meta.prerender) {
  onServerPrefetch(async () => {
    await loaded
    const items = file.value?.items
    if (items) {
      // 詳情頁與自助刊登的圖片網址一起登記(打包工具只從網頁找要產生的網址)
      const routes = items.flatMap((i: Listing) => [
        listingPath(i.id),
        ...i.images.map((img) => img.src),
      ])
      nuxtApp.runWithContext(() => prerenderRoutes(routes))
    }
  })
}
const urlFilters = useListFilters(type)
const today = useToday(() => file.value?.builtAt)

// 剛送出、網址還沒換好的條件;連續點兩下時,第二下要接在第一下後面
const requested = shallowRef<ListFilters | null>(null)
const filters = computed(() => requested.value ?? urlFilters.value)

const results = computed(() =>
  sortListings(filterListings(file.value?.items ?? [], type, filters.value, today.value)),
)

const { visible: shown, hasMore, sentinel } = useInfiniteList(results, LIST_BATCH_SIZE)

const viewStatus = computed(() => {
  if (status.value !== 'ready') return status.value
  return results.value.length === 0 ? 'empty' : 'ready'
})

// 往下滑、篩選區捲出畫面後,頂端黏一條目前條件;按「改條件」捲回篩選區
const filtersBox = ref<{ $el: HTMLElement; focusSearch: () => void } | null>(null)
const filtersEl = computed(() => filtersBox.value?.$el ?? null)
const filtersOut = useScrolledPast(filtersEl)

const conditionParts = computed(() => {
  const f = filters.value
  const parts = [
    ...f.categories.map(categoryLabel),
    ...(f.county ? [countyLabel(f.county)] : []),
    ...(f.onlyNew ? ['只看本週新增'] : []),
  ]
  return parts.length > 0 ? parts : ['全部']
})

function editFilters() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  filtersEl.value?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  filtersBox.value?.focusSearch()
}

function onFilters(next: ListFilters) {
  requested.value = next
  router.replace({ query: toListQuery(next) }).finally(() => {
    if (requested.value === next) requested.value = null
  })
}

function clearFilters() {
  onFilters(EMPTY_FILTERS)
}
</script>

<template>
  <div class="list-page">
    <ListingConditionBar
      v-if="filtersOut"
      :title="title"
      :parts="conditionParts"
      @edit="editFilters"
    />
    <ListingFilters ref="filtersBox" :type="type" :filters="filters" @update:filters="onFilters" />

    <div class="list-head">
      <h1 class="t-page">{{ title }}</h1>
      <p class="summary t-body">
        <template v-if="status !== 'loading' && status !== 'error'"
          >共 {{ results.length }} 則</template
        >
        <button v-if="isFiltered(filters)" type="button" class="linkbtn" @click="clearFilters">
          清除篩選
        </button>
        <CommonShareButton v-if="status !== 'loading' && status !== 'error'" variant="text" />
      </p>
    </div>

    <CommonListingsState :status="viewStatus" loading-label="正在整理這週的貼文…" />

    <div v-if="viewStatus === 'empty'" class="state state-empty">
      <CommonPopjioSad />
      <b class="t-dialog">這個條件目前沒有刊登</b>
      <p class="t-body">換個類別或地區試試。資料每週更新一次。</p>
      <button type="button" class="btn primary" @click="clearFilters">清除篩選</button>
    </div>

    <template v-else-if="viewStatus === 'ready'">
      <div class="grid">
        <ListingCard
          v-for="item in shown"
          :key="item.id"
          :listing="item"
          :today="today"
          :focus="filters.categories"
        />
      </div>
      <div v-if="hasMore" ref="sentinel" class="sentinel" aria-hidden="true" />
    </template>
  </div>
</template>

<style scoped>
.list-page {
  display: flex;
  flex-direction: column;
  gap: var(--s4);
  padding: var(--s2) 0 var(--s6);
}

.list-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--s3);
}

.list-head h1 {
  margin: 0;
}

.summary {
  display: flex;
  gap: var(--s3);
  align-items: center;
  margin: 0;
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
