<script setup lang="ts">
import type { ListingTypeIcon } from '#shared/constants/listing'

defineProps<{ icon: ListingTypeIcon }>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="d in ENTRY_ICON_PATHS[icon]" :key="d" :d="d" />
  </svg>
</template>
