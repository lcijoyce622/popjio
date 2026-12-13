<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<script setup lang="ts">
import {
  CATEGORIES,
  COUNTIES,
  COUNTY_REGIONS,
  KEYWORD_MAX_LENGTH,
  type CategoryCode,
  type ListingType,
} from '#shared/constants/listing'
import { filterSubtypes } from '#shared/rules/filter'
import { countyLabel } from '#shared/rules/labels'
import type { ListFilters } from '#shared/types/listing'

const props = defineProps<{ type: ListingType; filters: ListFilters }>()
const emit = defineEmits<{ 'update:filters': [filters: ListFilters] }>()

const subtypes = computed(() => filterSubtypes(props.type))

// 打字時自己記住輸入的字,等注音選完字才送出;外面的值跟自己的不同時才回填
const text = ref(props.filters.q)
watch(text, (value) => update({ q: value }))
watch(
  () => props.filters.q,
  (value) => {
    if (value !== text.value.trim()) text.value = value
  },
)

function update(patch: Partial<ListFilters>) {
  emit('update:filters', { ...props.filters, ...patch })
}

function toggleCategory(code: CategoryCode) {
  const has = props.filters.categories.includes(code)
  const picked = has
    ? props.filters.categories.filter((c) => c !== code)
    : [...props.filters.categories, code]
  update({ categories: CATEGORIES.map((c) => c.code).filter((c) => picked.includes(c)) })
}

// 讓外面(目前條件列的「改條件」)能把焦點放回搜尋框
const searchEl = ref<HTMLInputElement | null>(null)
defineExpose({ focusSearch: () => searchEl.value?.focus({ preventScroll: true }) })

function onCounty(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  update({ county: COUNTIES.find((c) => c.code === value)?.code ?? '' })
}

// 手機、平板時這幾排左右滑動;電腦上也能用滑鼠滾輪與拖曳滑
const subtypeRow = ref<HTMLElement | null>(null)
const categoryRow = ref<HTMLElement | null>(null)
const extraRow = ref<HTMLElement | null>(null)
useHorizontalScroll(subtypeRow)
useHorizontalScroll(categoryRow)
useHorizontalScroll(extraRow)
</script>

<template>
  <section class="filters" aria-label="篩選">
    <input
      ref="searchEl"
      v-model="text"
      class="input search"
      type="search"
      :maxlength="KEYWORD_MAX_LENGTH"
      placeholder="搜尋關鍵字,例如:證照班、時段制"
      aria-label="搜尋關鍵字"
    />

    <div v-if="subtypes.length > 0" ref="subtypeRow" class="row" role="group" aria-label="細項">
      <button
        type="button"
        class="chip"
        :aria-pressed="filters.subtype === ''"
        @click="update({ subtype: '' })"
      >
        全部
      </button>
      <button
        v-for="s in subtypes"
        :key="s.code"
        type="button"
        class="chip"
        :aria-pressed="filters.subtype === s.code"
        @click="update({ subtype: s.code })"
      >
        {{ s.label }}
      </button>
    </div>

    <div ref="categoryRow" class="row" role="group" aria-label="類別">
      <button
        v-for="c in CATEGORIES"
        :key="c.code"
        type="button"
        class="chip"
        :aria-pressed="filters.categories.includes(c.code)"
        @click="toggleCategory(c.code)"
      >
        <ListingCategoryBlob :code="c.code" size="sm" />
        {{ c.label }}
      </button>
    </div>

    <select class="input county" aria-label="縣市" :value="filters.county" @change="onCounty">
      <option value="">全部縣市</option>
      <optgroup v-for="r in COUNTY_REGIONS" :key="r.label" :label="r.label">
        <option v-for="code in r.counties" :key="code" :value="code">
          {{ countyLabel(code) }}
        </option>
      </optgroup>
    </select>

    <div ref="extraRow" class="row">
      <button
        type="button"
        class="chip"
        :aria-pressed="filters.onlyNew"
        @click="update({ onlyNew: !filters.onlyNew })"
      >
        只看本週新增
      </button>
    </div>
  </section>
</template>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  gap: var(--s3);
}

.row {
  display: flex;
  gap: var(--s2);
  flex-wrap: wrap;
}

/* 平板、電腦:搜尋與縣市同一排,其餘各占一整排 */
@media (min-width: 768px) {
  .filters {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 220px;
  }

  .filters > * {
    grid-column: 1 / -1;
    min-width: 0;
  }

  .filters > .search {
    grid-column: 1;
    grid-row: 1;
  }

  .filters > .county {
    grid-column: 2;
    grid-row: 1;
  }
}

/* 手機、平板:類別與細項那排不換行,只能左右滑動(捲軸樣式用全站的淺粉細條,base.css) */
@media (max-width: 1099px) {
  .row {
    flex-wrap: nowrap;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .row .chip {
    flex: none;
  }
}

/* 手機:標籤的可點範圍上下各多 4px,捲動容器上下留白補回來(用負邊界抵銷,版面不變) */
@media (max-width: 767px) {
  .row {
    padding-block: var(--s1);
    margin-block: calc(-1 * var(--s1));
  }
}
</style>
