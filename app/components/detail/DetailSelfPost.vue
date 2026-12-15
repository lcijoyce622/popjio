<!-- 不加框、不加小標題;有附本人貼文時圖片改成一排縮圖、點了放大,沒附貼文用大圖左右滑(使用者決定,2026-12-15) -->
<script setup lang="ts">
import type { ListingImage } from '#shared/types/listing'

const props = defineProps<{ excerpt: string; images: ListingImage[]; hasPost: boolean }>()

// 縮圖一排:手機用手指滑、電腦按住拖曳,拖完放開不會誤開放大
const thumbsEl = ref<HTMLElement | null>(null)
useHorizontalScroll(thumbsEl)

const viewerEl = ref<HTMLDialogElement | null>(null)
// 放大檢視:null = 關著;數字 = 從第幾張開始看
const viewing = ref<number | null>(null)

async function openViewer(index: number) {
  viewing.value = index
  await nextTick()
  viewerEl.value?.showModal()
}

function closeViewer() {
  viewerEl.value?.close()
}

// 視窗內容包在 .viewer-body 裡、dialog 本身不留邊距,所以點到 dialog 自己就是點到遮罩
function onViewerClick(event: MouseEvent) {
  if (event.target === viewerEl.value) closeViewer()
}
</script>

<template>
  <section class="self" aria-label="刊登內容">
    <DetailGallery v-if="images.length && !hasPost" :images="images" />
    <p class="text t-body">{{ excerpt }}</p>
    <template v-if="images.length && hasPost">
      <div ref="thumbsEl" class="thumbs">
        <button
          v-for="(img, i) in images"
          :key="img.src"
          type="button"
          class="thumb"
          :aria-label="`放大第 ${i + 1} 張圖`"
          @click="openViewer(i)"
        >
          <img
            :src="img.src"
            :width="img.width"
            :height="img.height"
            :alt="`刊登者提供的圖片(第 ${i + 1} 張)`"
            loading="lazy"
          />
        </button>
      </div>
      <span class="t-tiny thumbs-note">附圖 {{ props.images.length }} 張・點圖放大</span>
    </template>
  </section>
  <dialog
    v-if="hasPost"
    ref="viewerEl"
    class="viewer"
    aria-label="刊登者附的圖片"
    @close="viewing = null"
    @click="onViewerClick"
  >
    <div class="viewer-body">
      <button type="button" class="linkbtn viewer-close" @click="closeViewer">關閉</button>
      <DetailGallery v-if="viewing !== null" :images="images" :start="viewing" />
    </div>
  </dialog>
</template>

<style scoped>
.self {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  color: var(--ink);
}

.text {
  margin: 0;
  white-space: pre-line;
}

/* 一排不換行,超出就左右滑;不顯示捲軸(同頁首入口列的寫法) */
.thumbs {
  display: flex;
  gap: var(--s2);
  overflow-x: auto;
  scrollbar-width: none;
}

.thumbs::-webkit-scrollbar {
  display: none;
}

.thumb {
  flex: none;
  width: 84px;
  height: 84px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
  cursor: zoom-in;
}

.thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumbs-note {
  margin: 0;
}

.viewer {
  width: min(720px, calc(100% - 24px));
  border: 0;
  border-radius: var(--r-panel);
  padding: 0;
  background: #fff;
  color: var(--ink);
  box-shadow: var(--sh-float);
}

.viewer-body {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  padding: var(--s4);
}

.viewer::backdrop {
  background: rgba(40, 20, 30, 0.6);
}

.viewer-close {
  align-self: flex-end;
}
</style>
