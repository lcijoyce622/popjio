<!-- 首頁「依類別逛」下方的刊登入口:會微微晃動的 P logo + 問句 + 免費刊登按鈕,按鈕新分頁開自助刊登表單 -->
<!-- 斷點數字對應 shared/constants/layout.ts:手機 max-width 767 -->
<script setup lang="ts">
const props = defineProps<{ formUrl: string }>()
// 點了先跳「要前往刊登表單」提示框
const formLeave = useFormLeave()
</script>

<template>
  <div class="post-cta">
    <p class="line">
      <CommonPopjioLogo idle class="mark" />
      <span class="ask">你也在招生、徵模特或出租空間？</span>
    </p>
    <a
      class="btn primary go"
      :href="formUrl"
      target="_blank"
      rel="noopener noreferrer"
      @click="formLeave.request($event, props.formUrl, 'post')"
    >
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        stroke-width="2.6"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      免費刊登
    </a>
  </div>
</template>

<style scoped>
.post-cta {
  display: flex;
  align-items: center;
  gap: var(--s3);
  flex-wrap: wrap;
  margin-top: var(--s5);
  padding-top: var(--s4);
  border-top: 1px dashed rgba(240, 80, 127, 0.25);
}

.line {
  display: inline-flex;
  align-items: center;
  gap: var(--s2);
  margin: 0;
}

.mark {
  width: 34px;
  height: 34px;
  position: relative;
  top: -2px;
}

.ask {
  font-family: var(--font-head);
  font-weight: 700;
  font-size: 16px;
}

.go {
  gap: 6px;
}

@media (max-width: 767px) {
  .post-cta {
    flex-direction: column;
    text-align: center;
  }

  .mark {
    width: 30px;
    height: 30px;
  }

  .ask {
    font-size: 15px;
  }
}
</style>
