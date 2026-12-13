<!-- 免責聲明:六段文字照 design/mockups/v1-visual.html:460-470;正式條文上線前請專業人士確認 -->
<script setup lang="ts">
import { DISCLAIMER_DESCRIPTION } from '#shared/constants/seo'

usePageSeo({ title: '免責聲明', description: DISCLAIMER_DESCRIPTION })
</script>

<template>
  <div class="info-page">
    <h1 class="t-page">免責聲明</h1>

    <InfoCard title="一、平台的角色">
      <p>本站只提供資訊整理與連結,不是交易的任何一方,不介入聯絡、報名、付款與租約。</p>
    </InfoCard>

    <InfoCard title="二、內容來源與真實性">
      <p>
        內容由刊登者自行提供,或整理自公開貼文的連結與摘要;平台不保證正確、即時或完整。刊登者可能已經找到人、額滿或改了條件,請以對方最新的說法為準。
      </p>
    </InfoCard>

    <InfoCard title="三、交易風險自負">
      <p>課程品質、證照真偽、訂金與租約糾紛,由當事人自行確認與承擔。</p>
    </InfoCard>

    <InfoCard title="四、按摩、整復類特別說明">
      <p>本站刊登不代表具醫療資格,相關內容不得宣稱療效。</p>
    </InfoCard>

    <InfoCard title="五、檢舉與下架">
      <p>
        發現不實、冒用或不當內容,或你是原貼文作者想下架,可在每則刊登下方申請,也可以到「<NuxtLink
          class="linkbtn"
          to="/about"
          >收錄與下架</NuxtLink
        >」填表,平台會在三天內處理。
      </p>
    </InfoCard>

    <InfoCard title="六、個人資料">
      <p>本站不顯示電話、LINE 與住址;聯絡一律導向刊登者公開的 Threads 或 IG。</p>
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
</style>
