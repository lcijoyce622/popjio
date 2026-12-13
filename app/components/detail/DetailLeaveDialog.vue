<!-- 文字與排法照 design/mockups/v1-visual.html:483-494 -->
<script setup lang="ts">
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()

const dialogEl = ref<HTMLDialogElement | null>(null)
const goBtn = ref<HTMLButtonElement | null>(null)

watch(
  () => props.open,
  (open) => {
    if (open) {
      // 用鍵盤選到聯絡按鈕打開的,焦點直接移到「我知道了,前往」;手指、滑鼠點開的,焦點放在對話框本身,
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

// Esc:由 composable 關窗與還焦點
function onCancel(event: Event) {
  event.preventDefault()
  emit('cancel')
}
</script>

<template>
  <dialog
    ref="dialogEl"
    class="leave"
    tabindex="-1"
    aria-labelledby="leave-title"
    @cancel="onCancel"
  >
    <h3 id="leave-title" class="wt t-dialog">
      <CommonWarnIcon />
      要離開揪學了,小心詐騙
    </h3>
    <ul class="warnlist t-body">
      <li>要你<b>先匯訂金、先轉帳</b>才保留名額的,先停一下</li>
      <li>要你<b>加 LINE 才肯談</b>、不願意在原平台回覆的,要小心</li>
      <li>價格低得不合理、一直催你馬上決定的,多半有問題</li>
    </ul>
    <p class="t-tiny note">
      揪學只整理公開資訊,沒有查證對方身分。覺得可疑,回來按「檢舉」告訴我們。這個提醒一天只出現一次,內容頁的黃色警語會一直在。
    </p>
    <div class="row">
      <button type="button" class="btn" @click="emit('cancel')">先不要</button>
      <button ref="goBtn" type="button" class="btn primary" @click="emit('confirm')">
        我知道了,前往
      </button>
    </div>
  </dialog>
</template>

<style scoped>
/* 對話框本身取得焦點時不畫框(焦點框留給裡面的按鈕) */
.leave:focus-visible {
  outline: none;
}

.leave {
  width: min(420px, calc(100% - 32px));
  border: 0;
  border-radius: var(--r-panel);
  padding: var(--s5);
  background: #fff;
  color: var(--ink);
  box-shadow: var(--sh-float);
}

.leave[open] {
  display: flex;
  flex-direction: column;
  gap: var(--s3);
}

.leave::backdrop {
  background: rgba(0, 0, 0, 0.35);
}

.wt {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: var(--warn-title);
}

.warnlist {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: var(--s2);
}

.note {
  margin: 0;
}

.row {
  display: flex;
  justify-content: flex-end;
  gap: var(--s2);
}
</style>
