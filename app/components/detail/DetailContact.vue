<!-- 排法照 design/mockups/v1-visual.html:723 -->
<script setup lang="ts">
import { contactButtons, type ContactLinks } from '#shared/rules/links'

const props = defineProps<{ links: ContactLinks }>()
const emit = defineEmits<{ leave: [url: string, el: HTMLElement] }>()

function onLeave(event: MouseEvent, href: string) {
  event.preventDefault()
  // 這個函式只綁在 <a> 的 click 上,currentTarget 一定是該連結
  emit('leave', href, event.currentTarget as HTMLElement)
}

const MAIN_TEXT = {
  post: '看原貼文,在 Threads 聯絡對方',
  threads: '到對方的 Threads 聯絡',
} as const

const buttons = computed(() => contactButtons(props.links))
</script>

<template>
  <section class="contact" aria-label="聯絡">
    <a
      v-if="buttons.main"
      class="btn primary"
      :href="buttons.main.href"
      target="_blank"
      rel="noopener noreferrer"
      @click="onLeave($event, buttons.main.href)"
      >{{ MAIN_TEXT[buttons.main.kind] }}</a
    >
    <div v-if="buttons.threads || buttons.ig" class="row">
      <a
        v-if="buttons.threads"
        class="btn"
        :href="buttons.threads"
        target="_blank"
        rel="noopener noreferrer"
        @click="onLeave($event, buttons.threads)"
        >對方的 Threads</a
      >
      <a
        v-if="buttons.ig"
        class="btn"
        :href="buttons.ig"
        target="_blank"
        rel="noopener noreferrer"
        @click="onLeave($event, buttons.ig)"
        >對方的 IG</a
      >
    </div>
  </section>
</template>

<style scoped>
.contact {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

a.btn {
  text-decoration: none;
  justify-content: center;
}

.row {
  display: flex;
  gap: var(--s2);
}

.row .btn {
  flex: 1;
}
</style>
