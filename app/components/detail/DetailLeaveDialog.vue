<!-- 離站提醒:按聯絡、帳號連結先跳出,提醒小心詐騙;外殼與焦點處理用 common/ConfirmDialog.vue -->
<script setup lang="ts">
defineProps<{ open: boolean }>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
</script>

<template>
  <CommonConfirmDialog
    class="leave"
    :open="open"
    label-id="leave-title"
    tone="warn"
    cancel-label="先不要"
    go-label="我知道了,前往"
    @confirm="emit('confirm')"
    @cancel="emit('cancel')"
  >
    <template #title>
      <CommonWarnIcon />
      要離開揪學了,小心詐騙
    </template>
    <ul class="warnlist t-body">
      <li>要你<b>先匯訂金、先轉帳</b>才保留名額的,先停一下</li>
      <li>要你<b>加 LINE 才肯談</b>、不願意在原平台回覆的,要小心</li>
      <li>價格低得不合理、一直催你馬上決定的,多半有問題</li>
    </ul>
    <p class="t-tiny note">
      揪學只整理公開資訊，沒有查證對方身分。覺得可疑，回來按右上角「⋯」檢舉。這個提醒一天只出現一次，內容頁的黃色警語會一直在。
    </p>
  </CommonConfirmDialog>
</template>
