<script setup lang="ts">
import { HOME_DESCRIPTION, SITE_NAME } from '#shared/constants/seo'
import { pageTitle } from '#shared/rules/seo'

// 全站預設的標題、描述與分享預覽;各頁再用 usePageSeo 蓋掉自己的
usePageSeo({ title: SITE_NAME, description: HOME_DESCRIPTION })
// 沒呼叫 usePageSeo、只用 useHead 設標題的頁(詳情、錯誤頁)分頁標題也帶站名
useHead({ titleTemplate: (title) => (title ? pageTitle(title) : SITE_NAME) })
</script>

<template>
  <NuxtLayout><NuxtPage /></NuxtLayout>
</template>
