<!-- 前往 Google 表單前的提示框(T-017):全站一個,掛在 app/layouts/default.vue;外殼與焦點處理用 common/ConfirmDialog.vue -->
<script setup lang="ts">
import { FORM_LEAVE } from '#shared/constants/form'

const { leave, confirm, cancel } = useFormLeave()
const text = computed(() => FORM_LEAVE[leave.value.kind])
</script>

<template>
  <CommonConfirmDialog
    class="form-leave"
    :open="leave.state === 'open'"
    label-id="form-leave-title"
    tone="pri"
    :cancel-label="FORM_LEAVE.cancel"
    :go-label="FORM_LEAVE.go"
    @confirm="confirm"
    @cancel="cancel"
  >
    <template #title>
      <svg
        class="out"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M14 4h6v6" />
        <path d="M20 4l-9 9" />
        <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
      </svg>
      {{ text.title }}
    </template>
    <ul class="t-body">
      <li v-for="item in text.items" :key="item">{{ item }}</li>
    </ul>
    <p class="t-tiny">{{ FORM_LEAVE.note }}</p>
  </CommonConfirmDialog>
</template>

<style scoped>
.out {
  width: 22px;
  height: 22px;
  flex: none;
}
</style>
