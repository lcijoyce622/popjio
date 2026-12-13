<script setup lang="ts">
import { formatBuiltAt } from '#shared/rules/date'

const { file } = useListings('meta')
const builtAt = computed(() => (file.value ? formatBuiltAt(file.value.builtAt) : null))
</script>

<template>
  <footer class="ft">
    <b>揪學 Popjio</b>
    <span v-if="builtAt" class="t-tiny">網站最後更新:{{ builtAt }}</span>
    <span class="links push">
      <NuxtLink class="linkbtn" to="/about">收錄與下架</NuxtLink>
      <NuxtLink class="linkbtn" to="/disclaimer">免責聲明</NuxtLink>
    </span>
  </footer>
</template>

<style scoped>
.ft {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
  padding: 28px 0 36px;
  color: var(--sub);
  font-size: 13px;
}

.links {
  display: flex;
  gap: 20px;
}

.push {
  margin-left: auto;
}

.ft .linkbtn {
  font-size: 0.8125rem;
}
</style>
