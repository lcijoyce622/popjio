<!-- 頁首「我要刊登」:電腦版加號 + 文字,1099 以下只留加號(跟收藏同尺寸);點了先跳「要前往刊登表單」提示框(T-017) -->
<!-- 白底與按鈕外觀吃 AppHeader.vue 的頁首 .btn 樣式(元件根節點帶頁首的 scoped 屬性);按鈕裡的圖示大小頁首管不到,在這裡設;是否顯示由頁首決定 -->
<!-- 斷點數字對應 shared/constants/layout.ts:電腦 min-width 1100 -->
<script setup lang="ts">
const props = defineProps<{ url: string }>()
const formLeave = useFormLeave()
</script>

<template>
  <a
    class="btn post"
    :href="url"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="我要刊登"
    @click="formLeave.request($event, props.url, 'post')"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
    <span class="post-text" aria-hidden="true">我要刊登</span>
  </a>
</template>

<style scoped>
.post svg {
  width: 20px;
  height: 20px;
  flex: none;
  color: var(--pri);
}

.post-text {
  white-space: nowrap;
}

@media (max-width: 1099px) {
  .post {
    width: 42px;
    padding: 0;
    gap: 0;
  }

  .post-text {
    display: none;
  }
}
</style>
