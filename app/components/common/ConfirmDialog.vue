<!-- 離開前確認的對話框外殼(T-017 從離站提醒抽出):標題、內文用插槽,兩顆按鈕「取消」「前往」 -->
<!-- 離站提醒(detail/DetailLeaveDialog.vue)與前往表單提示框(common/FormLeaveDialog.vue)共用;焦點處理與外觀只在這裡改 -->
<script setup lang="ts">
const props = defineProps<{
  open: boolean
  // 標題元素的 id,給 aria-labelledby 用
  labelId: string
  // 標題顏色:warn 用警示色(離站提醒),pri 用主題色(前往表單)
  tone: 'warn' | 'pri'
  cancelLabel: string
  goLabel: string
}>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()

const dialogEl = ref<HTMLDialogElement | null>(null)
const goBtn = ref<HTMLButtonElement | null>(null)

watch(
  () => props.open,
  (open) => {
    if (open) {
      // 用鍵盤打開的,焦點直接移到「前往」;手指、滑鼠點開的,焦點放在對話框本身,
      // 不然手機 Safari 會把程式移過去的焦點也畫出黑框(T-015)
      const byKeyboard = document.activeElement?.matches(':focus-visible') ?? false
      dialogEl.value?.showModal()
      if (byKeyboard) goBtn.value?.focus()
      else dialogEl.value?.focus()
    } else if (dialogEl.value?.open) {
      dialogEl.value.close()
    }
  },
)

// Esc:交給使用的地方關窗與還焦點
function onCancel(event: Event) {
  event.preventDefault()
  emit('cancel')
}
</script>

<template>
  <dialog
    ref="dialogEl"
    class="confirm"
    tabindex="-1"
    :aria-labelledby="labelId"
    @cancel="onCancel"
  >
    <h3 :id="labelId" class="wt t-dialog" :class="tone">
      <slot name="title" />
    </h3>
    <slot />
    <div class="row">
      <button type="button" class="btn" @click="emit('cancel')">{{ cancelLabel }}</button>
      <button ref="goBtn" type="button" class="btn primary" @click="emit('confirm')">
        {{ goLabel }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
/* 對話框本身取得焦點時不畫框(焦點框留給裡面的按鈕) */
.confirm:focus-visible {
  outline: none;
}

.confirm {
  width: min(420px, calc(100% - 32px));
  border: 0;
  border-radius: var(--r-panel);
  padding: var(--s5);
  background: #fff;
  color: var(--ink);
  box-shadow: var(--sh-float);
}

.confirm[open] {
  display: flex;
  flex-direction: column;
  gap: var(--s3);
}

.confirm::backdrop {
  background: rgba(0, 0, 0, 0.35);
}

.wt {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
}

.wt.warn {
  color: var(--warn-title);
}

.wt.pri {
  color: var(--pri-text);
}

.row {
  display: flex;
  justify-content: flex-end;
  gap: var(--s2);
}

/* 內文(插槽)的清單與附註:兩種對話框同一套 */
.confirm :slotted(ul) {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

.confirm :slotted(p) {
  margin: 0;
}
</style>
