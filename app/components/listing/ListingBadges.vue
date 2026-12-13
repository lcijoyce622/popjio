<script setup lang="ts">
import type { CardBadge } from '#shared/rules/listing-card'

defineProps<{ badges: CardBadge[] }>()
</script>

<template>
  <div class="tags">
    <span
      v-for="b in badges"
      :key="b.kind + b.text"
      class="badge"
      :class="{ new: b.kind === 'new', org: b.kind === 'org', cat: b.kind === 'category' }"
    >
      {{ b.text }}
    </span>
  </div>
</template>

<style scoped>
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
</style>
