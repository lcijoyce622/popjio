<!-- 收錄與下架:文字照 design/mockups/v1-visual.html:446-458;收錄標準照 docs/product.md「帳號檢查」 -->
<script setup lang="ts">
import { ABOUT_DESCRIPTION } from '#shared/constants/seo'
import { reportLink } from '#shared/rules/links'

usePageSeo({ title: '收錄與下架', description: ABOUT_DESCRIPTION })

// 刊登表單網址由設定提供,只收 https;沒設定或不合格就不顯示按鈕。
// 下架、修改、檢舉只從每則貼文右上角的「⋯」進(T-017),這頁不放表單按鈕
const postUrl = reportLink(useRuntimeConfig().public.formUrlPost)
// 點了先跳「要前往刊登表單」提示框
const formLeave = useFormLeave()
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
      <p>到那則貼文右上角的「⋯」，選「申請下架這則」或「申請修改這則」，我們會盡快處理。</p>
      <ul>
        <li>想下架：我們會直接下架。</li>
        <li>自己刊登的想修改：在表單寫要改成什麼，我們幫你改。</li>
        <li>我們整理收錄的貼文想修改：沒辦法直接改，請先申請下架，再用自助刊登表單自己刊登。</li>
      </ul>
    </InfoCard>

    <InfoCard title="我想自己刊登">
      <p>
        填表選類型、類別、地區，寫一段簡短說明，留下你的 Threads 或 IG 帳號，可以附最多 5
        張圖。我們看過後才會上架，通常在每週更新時出現。
      </p>
      <a
        v-if="postUrl"
        class="btn primary"
        :href="postUrl"
        target="_blank"
        rel="noopener noreferrer"
        @click="formLeave.request($event, postUrl, 'post')"
        >填寫刊登表單</a
      >
    </InfoCard>

    <InfoCard title="看到可疑內容">
      <p>到那則貼文右上角的「⋯」，選「檢舉這則內容」告訴我們，確認後我們會直接下架。</p>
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

.info-page ul {
  margin: 0;
  padding-left: 1.2em;
}
</style>
