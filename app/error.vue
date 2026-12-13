<script setup lang="ts">
import type { NuxtError } from '#app'
import { isListingPath } from '#shared/rules/links'

const props = defineProps<{ error: NuxtError }>()
const route = useRoute()

type Kind = 'gone' | 'notFound' | 'error'

const kind = computed<Kind>(() => {
  if (props.error.statusCode === 404) {
    return isListingPath(route.path) ? 'gone' : 'notFound'
  }
  return 'error'
})

// 讀不到資料的畫面由 CommonListingsState 負責,這裡只管下架與找不到頁面
const content = computed(() => {
  if (kind.value === 'gone') {
    return {
      title: '這則已下架',
      body: '原作者刪文或申請下架後,就不會再顯示。',
      action: '看其他內容',
    }
  }
  if (kind.value === 'notFound') {
    return {
      title: '找不到這個頁面',
      body: '網址可能打錯了,或這個頁面已經不在。',
      action: '回首頁',
    }
  }
  return null
})

useHead({ title: computed(() => content.value?.title ?? '資料暫時讀不到') })
</script>

<template>
  <NuxtLayout>
    <CommonListingsState v-if="kind === 'error'" status="error" loading-label="" />
    <div v-else-if="content" class="state">
      <CommonPopjioSad />
      <b class="t-dialog">{{ content.title }}</b>
      <p class="t-body">{{ content.body }}</p>
      <button type="button" class="btn primary" @click="clearError({ redirect: '/' })">
        {{ content.action }}
      </button>
    </div>
  </NuxtLayout>
</template>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--s2);
  padding: var(--s6) 0;
  text-align: center;
}

.state p {
  margin: 0;
  color: var(--sub);
}
</style>
