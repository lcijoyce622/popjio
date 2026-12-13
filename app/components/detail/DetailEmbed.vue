<!-- 樣式照 design/mockups/v1-visual.html:279-283(載不出來)、:209-232(嵌入框) -->
<script setup lang="ts">
const props = defineProps<{ permalink: string; excerpt: string }>()
const emit = defineEmits<{ leave: [url: string, el: HTMLElement] }>()

const box = ref<HTMLElement | null>(null)
const { status, reload } = useThreadsEmbed(box, () => props.permalink)

function openOriginal(event: MouseEvent) {
  // 這個函式只綁在 <button> 上,currentTarget 一定是該按鈕
  emit('leave', props.permalink, event.currentTarget as HTMLElement)
}
</script>

<template>
  <section class="embed" aria-label="原貼文">
    <p class="embed-note t-tiny">貼文裡的連結會直接離開揪學,聯絡前先看下方的防詐提醒</p>
    <!-- 載入中先顯示存下來的貼文開頭,避免空白卡片(使用者決定,2026-12-13) -->
    <div v-if="status === 'loading'" class="embed-loading">
      <p class="t-body">{{ excerpt }}</p>
      <span class="t-tiny">貼文載入中…</span>
    </div>
    <div v-show="status !== 'failed'" ref="box" class="embed-box" />
    <div v-if="status === 'failed'" class="embedfail">
      <b class="t-dialog">Threads 的貼文暫時顯示不出來</b>
      <span class="t-tiny"
        >可能是 Threads 那邊正在忙,或原作者剛把貼文刪掉了。下面是先前存的貼文開頭:</span
      >
      <p class="t-body">{{ excerpt }}</p>
      <div class="row">
        <button type="button" class="btn" @click="reload">重新載入</button>
        <button type="button" class="linkbtn" @click="openOriginal">直接到 Threads 看原貼文</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.embed {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

.embed-loading {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  padding: var(--s3) var(--s4);
  background: #fff;
  border-radius: var(--r-box);
}

.embed-loading p {
  margin: 0;
}

.embed-loading span {
  color: var(--sub);
}

.embed-note {
  margin: 0;
  color: var(--warn-ink);
}

.embedfail {
  background: rgba(255, 255, 255, 0.75);
  border: 2px dashed var(--line);
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

.embedfail p {
  margin: 0;
  padding: 8px 12px;
  background: #fff;
  border-radius: 12px;
}

.row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.embedfail .btn {
  height: 38px;
  padding: 0 16px;
}
</style>
