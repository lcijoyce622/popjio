<script setup lang="ts">
defineProps<{ variant: 'icon' | 'text' }>()

const { share } = useShare()
</script>

<template>
  <button v-if="variant === 'icon'" type="button" class="iconbtn" aria-label="分享" @click="share">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M11 6.5H8A3 3 0 0 0 5 9.5v6.5a3 3 0 0 0 3 3h6.5a3 3 0 0 0 3-3v-3" />
      <path d="M14.5 4.5h5v5" />
      <path d="M19 5l-7 7" />
    </svg>
  </button>
  <button v-else type="button" class="linkbtn" @click="share">分享這個結果</button>
</template>
