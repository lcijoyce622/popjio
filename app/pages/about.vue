<!-- 收錄與下架:文字照 design/mockups/v1-visual.html:446-458;收錄標準照 docs/product.md「帳號檢查」 -->
<script setup lang="ts">
import { ABOUT_DESCRIPTION } from '#shared/constants/seo'
import { reportLink } from '#shared/rules/links'

usePageSeo({ title: '收錄與下架', description: ABOUT_DESCRIPTION })

// 表單網址由設定提供,只收 https;沒設定或不合格就不顯示按鈕
const config = useRuntimeConfig().public
const reportUrl = reportLink(config.formUrlReport)
const postUrl = reportLink(config.formUrlPost)
</script>

<template>
  <div class="info-page">
    <h1 class="t-page">收錄與下架</h1>

    <InfoCard title="這裡的資料怎麼來的">
      <p>
        本站每週整理 Threads 上公開的貼文,卡片上只放貼文開頭一小段,點進去用 Threads
        官方的方式顯示整則。也接受本人填表刊登,審核後才會上架。
      </p>
    </InfoCard>

    <InfoCard title="收錄標準">
      <p>帳號存在、開了一段時間,而且有作品或持續發文;貼文要寫清楚類型、類別和地區。</p>
    </InfoCard>

    <InfoCard title="我們不收錄的">
      <p>
        要求先匯款的、沒有作品或剛開的帳號、非正規服務的廣告;以及主要在宣傳服務、只順帶提到教學的貼文。
      </p>
    </InfoCard>

    <InfoCard title="這是我的貼文,我想下架或修改">
      <p>填表後我們會在三天內處理。</p>
      <a v-if="reportUrl" class="btn" :href="reportUrl" target="_blank" rel="noopener noreferrer"
        >填寫下架／修改申請</a
      >
    </InfoCard>

    <InfoCard title="我想自己刊登">
      <p>
        填表選類型、類別、地區,寫一段簡短說明,留下你的 Threads 或 IG
        帳號。我們看過後才會上架,通常在下次更新時出現。
      </p>
      <a
        v-if="postUrl"
        class="btn primary"
        :href="postUrl"
        target="_blank"
        rel="noopener noreferrer"
        >填寫刊登表單</a
      >
    </InfoCard>

    <InfoCard title="看到可疑內容">
      <p>每則內容下方都有「檢舉」,也可以用上面的下架申請表單告訴我們。</p>
    </InfoCard>
  </div>
</template>

<style scoped>
.info-page {
  display: flex;
  flex-direction: column;
  gap: var(--s4);
  max-width: 720px;
  margin: 0 auto;
  padding: var(--s2) 0 var(--s6);
}

.info-page h1 {
  margin: 0;
}

.btn {
  align-self: flex-start;
}
</style>
