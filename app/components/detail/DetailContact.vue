<!-- 排法照 design/mockups/v1-visual.html:723;帳號改放卡片底部,這裡只剩「看原貼文」(使用者決定,2026-12-15) -->
<script setup lang="ts">
import { contactButtons, type ContactLinks } from '#shared/rules/links'

const props = defineProps<{ links: ContactLinks }>()
const emit = defineEmits<{ leave: [url: string, el: HTMLElement] }>()

function onLeave(event: MouseEvent, href: string) {
  event.preventDefault()
  // 這個函式只綁在 <a> 的 click 上,currentTarget 一定是該連結
  emit('leave', href, event.currentTarget as HTMLElement)
}

const buttons = computed(() => contactButtons(props.links))
</script>

<template>
  <section v-if="buttons.main" class="contact" aria-label="聯絡">
    <a
      class="btn primary"
      :href="buttons.main.href"
      target="_blank"
      rel="noopener noreferrer"
      @click="onLeave($event, buttons.main.href)"
      >看原貼文,在 Threads 聯絡對方</a
    >
  </section>
</template>

<style scoped>
.contact {
  display: flex;
  flex-direction: column;
}

a.btn {
  text-decoration: none;
  justify-content: center;
}
</style>
