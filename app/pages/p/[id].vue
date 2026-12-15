<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767、平板 768~1099、電腦 min-width 1100 -->
<!-- 版面照 design/mockups/v1-visual.html 詳情(手機)、v1-desktop.html 詳情(平板、電腦) -->
<script setup lang="ts">
import { describeDetail } from '#shared/rules/detail'
import { typeLabel } from '#shared/rules/labels'
import {
  accountLinks,
  contactLinks,
  listingPath,
  reportLink,
  type AccountLink,
} from '#shared/rules/links'
import { absoluteUrl } from '#shared/rules/seo'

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
const accounts = computed(() => (listing.value ? accountLinks(listing.value) : []))
const ACCOUNT_LABEL = { threads: 'Threads 帳號', ig: 'IG 帳號' } as const

// 帳號連結跟其他外部連結一樣先跳離站提醒;只綁在 <a> 上,currentTarget 一定是該連結
function openAccount(event: MouseEvent, account: AccountLink) {
  event.preventDefault()
  leave.request(account.href, event.currentTarget as HTMLElement)
}
const reportUrl = reportLink(useRuntimeConfig().public.formUrlReport)

// 有圖的自助刊登用第一張當分享預覽圖;沒圖的不設,沿用 app.vue 的全站預設
const siteUrl = useRuntimeConfig().public.siteUrl
const cover = computed(() => listing.value?.images[0])
useSeoMeta({
  ogImage: () => (cover.value ? absoluteUrl(siteUrl, cover.value.src) : undefined),
  ogImageWidth: () => cover.value?.width,
  ogImageHeight: () => cover.value?.height,
})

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
          <DetailMoreMenu
            v-if="reportUrl"
            :form-url="reportUrl"
            :listing-url="absoluteUrl(siteUrl, listingPath(listing.id))"
          />
        </div>
        <DetailFields class="fields" :text="text" />
        <DetailSelfPost
          v-if="text.isSelf"
          :excerpt="listing.excerpt"
          :images="listing.images"
          :has-post="Boolean(links.post)"
        />
        <DetailEmbed
          v-if="links.post"
          :permalink="links.post"
          :excerpt="listing.excerpt"
          @leave="leave.request"
        />
        <div class="card-foot">
          <div v-if="accounts.length" class="accounts">
            <a
              v-for="a in accounts"
              :key="a.kind"
              class="account"
              :href="a.href"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="`${ACCOUNT_LABEL[a.kind]} ${a.name}`"
              @click="openAccount($event, a)"
            >
              <CommonBrandIcon :kind="a.kind" />
              <span>{{ a.name }}</span>
            </a>
          </div>
          <span class="posted">{{ text.postedOn }}</span>
        </div>
      </section>

      <DetailContact :links="links" @leave="leave.request" />
      <DetailScamNotice />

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
  /* 毛玻璃:白色 70% 透明、背景模糊、半透明白邊(使用者決定,2026-12-15) */
  background: rgba(255, 255, 255, 0.7);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: var(--r-card);
  box-shadow: var(--sh-card);
}

.card-actions {
  position: absolute;
  top: var(--s2);
  right: var(--s2);
  display: flex;
  gap: 0;
}

/* 三顆圖示按鈕靠緊一點(使用者決定,2026-12-15):按鈕寬 34px、不留間距 */
.card-actions :deep(.iconbtn) {
  width: 34px;
}

/* 讓出右上角三顆按鈕的位置,標籤換行時不壓到按鈕 */
.fields {
  padding-right: 112px;
}

/* 卡片底部:左邊對方帳號(官方標誌+帳號,12px、粗體、無底線)、右邊發文日 11px(使用者決定,2026-12-15) */
.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s2);
}

.accounts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px var(--s3);
  min-width: 0;
}

.account {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--ink);
  text-decoration: none;
  word-break: break-all;
}

.posted {
  margin-left: auto;
  font-size: 11px;
  color: var(--sub);
  flex: none;
}
</style>
