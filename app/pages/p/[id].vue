<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<!-- 版面照 design/mockups/v1-visual.html 詳情(手機)、v1-desktop.html 詳情(平板、電腦) -->
<script setup lang="ts">
import { describeDetail } from '#shared/rules/detail'
import { typeLabel } from '#shared/rules/labels'
import { contactLinks, reportLink } from '#shared/rules/links'

const route = useRoute()
const router = useRouter()
const id = String(route.params.id)

const { status, listing, builtAt } = useListing(id)
const today = useToday(builtAt)
const leave = useLeaveConfirm()
const seen = useSeen()

// 下架或打錯編號:交給全站錯誤頁顯示「這則已下架」
watch(
  status,
  (s) => {
    if (s === 'missing') {
      showError(createError({ statusCode: 404, statusMessage: '這則已下架', fatal: true }))
    }
  },
  { immediate: true },
)

// 詳情資料讀到才記看過(讀不到、已下架不算)
onMounted(() =>
  watch(
    status,
    (s) => {
      if (s === 'ready') seen.markSeen(id)
    },
    { immediate: true },
  ),
)

const stateStatus = computed(() => (status.value === 'error' ? 'error' : 'loading'))

const text = computed(() => (listing.value ? describeDetail(listing.value, today.value) : null))
const links = computed(() => (listing.value ? contactLinks(listing.value) : null))
const reportUrl = reportLink(useRuntimeConfig().public.formUrlReport)

useHead({
  title: computed(() => (listing.value ? typeLabel(listing.value.type) + ' 刊登內容' : '刊登內容')),
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
})

function goBack() {
  if (window.history.state?.back) router.back()
  else void navigateTo('/' + (listing.value?.type ?? ''))
}
</script>

<template>
  <div class="detail">
    <CommonListingsState
      v-if="status === 'loading' || status === 'error'"
      :status="stateStatus"
      loading-label="正在讀取這則內容…"
    />

    <template v-else-if="listing && text && links">
      <div class="bar">
        <button type="button" class="iconbtn" aria-label="回列表" @click="goBack">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M14.5 5.5L8 12l6.5 6.5" />
          </svg>
        </button>
        <h1 class="t-dialog">刊登內容</h1>
      </div>

      <!-- 一張卡片包住標籤、費用與貼文(使用者決定,2026-12-13);右上角是分享與收藏 -->
      <section class="post-card">
        <div class="card-actions">
          <CommonShareButton variant="icon" />
          <ListingFavoriteButton :id="listing.id" />
        </div>
        <DetailFields class="fields" :text="text" />
        <DetailSelfPost v-if="text.isSelf" :excerpt="listing.excerpt" />
        <DetailEmbed
          v-else-if="links.post"
          :permalink="links.post"
          :excerpt="listing.excerpt"
          @leave="leave.request"
        />
        <div class="card-foot t-tiny">
          <span v-if="text.account" class="account">@{{ text.account }}</span>
          <span class="ago">{{ text.ago }}</span>
        </div>
      </section>

      <DetailContact :links="links" @leave="leave.request" />
      <DetailScamNotice />

      <div v-if="reportUrl" class="report">
        <a class="linkbtn" :href="reportUrl" target="_blank" rel="noopener noreferrer"
          >檢舉／這是我的貼文,申請下架</a
        >
      </div>

      <DetailLeaveDialog
        :open="leave.state.value === 'open'"
        @confirm="leave.confirm"
        @cancel="leave.cancel"
      />
    </template>
  </div>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: var(--s4);
  max-width: 640px;
  margin: 0 auto;
  padding: var(--s2) 0 var(--s6);
}

.bar {
  display: flex;
  align-items: center;
  gap: var(--s2);
}

.bar h1 {
  margin: 0;
}

.post-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--s3);
  padding: var(--s4);
  background: var(--card);
  border-radius: var(--r-card);
  box-shadow: var(--sh-card);
}

.card-actions {
  position: absolute;
  top: var(--s2);
  right: var(--s2);
  display: flex;
  gap: var(--s1);
}

/* 讓出右上角兩顆按鈕的位置,標籤換行時不壓到按鈕 */
.fields {
  padding-right: 84px;
}

/* 卡片底部:左邊對方帳號、右邊幾天前收錄(使用者決定,2026-12-13) */
.card-foot {
  display: flex;
  justify-content: space-between;
  gap: var(--s2);
}

.account {
  font-weight: 700;
  word-break: break-all;
}

.ago {
  margin-left: auto;
  color: var(--sub);
  flex: none;
}

.report {
  display: flex;
  justify-content: flex-end;
}
</style>
