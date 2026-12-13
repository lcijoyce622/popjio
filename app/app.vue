<script setup lang="ts">
import { HOME_DESCRIPTION, SITE_NAME } from '#shared/constants/seo'

// 全站預設的標題、描述與分享預覽;各頁再用 usePageSeo 蓋掉自己的
usePageSeo({ title: SITE_NAME, description: HOME_DESCRIPTION })
</script>

<template>
  <NuxtLayout><NuxtPage /></NuxtLayout>
</template>
