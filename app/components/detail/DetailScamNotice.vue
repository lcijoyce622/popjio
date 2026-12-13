<!-- 文字與圖示照 design/mockups/v1-visual.html:441 -->
<template>
  <section class="warn" aria-labelledby="scam-title">
    <b id="scam-title" class="wt">
      <CommonWarnIcon />
      小心詐騙,聯絡前先看
    </b>
    <ul>
      <li>對方可能已經找到人或額滿了,先看原貼文的日期和最新留言</li>
      <li>點進對方 IG,看帳號開多久、有沒有持續的作品和客人互動</li>
      <li>還沒見面或看過環境前,不要先匯訂金</li>
      <li>對方要求<b>先加 LINE 才肯談</b>的,要特別小心</li>
      <li>課程、租約談好的內容請留下文字紀錄</li>
    </ul>
    <span class="t-tiny">本站只整理公開貼文的連結,沒有查證刊登者身分,也不介入交易。</span>
    <NuxtLink class="linkbtn" to="/disclaimer">看完整免責聲明</NuxtLink>
  </section>
</template>

<style scoped>
.warn {
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  padding: 12px 14px;
  background: var(--warn-bg);
  border: 2px solid var(--warn-line);
  border-radius: 16px;
  color: var(--warn-ink);
  font-size: 0.8125rem;
  line-height: 1.7;
}

.wt {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9375rem;
  color: var(--warn-title);
}

ul {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: var(--s2);
  font-size: 0.875rem;
  line-height: 1.5;
}

.t-tiny {
  color: var(--warn-title);
}

.linkbtn {
  align-self: flex-start;
}
</style>
