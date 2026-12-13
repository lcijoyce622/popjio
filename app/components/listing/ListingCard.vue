<script setup lang="ts">
import { describeListing } from '#shared/rules/listing-card'
import type { Listing } from '#shared/types/listing'

const props = defineProps<{ listing: Listing; today: string }>()

const text = computed(() => describeListing(props.listing, props.today))
</script>

<template>
  <article class="post">
    <NuxtLink class="post-link" :to="'/p/' + listing.id">
      <div class="top">
        <ListingCategoryBlob v-if="listing.categories[0]" :code="listing.categories[0]" size="md" />
        <div class="tags">
          <span
            v-for="b in text.badges"
            :key="b.kind + b.text"
            class="badge"
            :class="{ new: b.kind === 'new', org: b.kind === 'org' }"
          >
            {{ b.text }}
          </span>
        </div>
      </div>
      <p class="snip t-body">{{ listing.excerpt }}</p>
      <p class="t-tiny">
        {{ text.place }}・{{ text.ago }}<template v-if="text.isSelf">・自助刊登</template>
      </p>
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
</style>
