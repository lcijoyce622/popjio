<!-- 進站全畫面動畫:寫在每頁的 HTML 裡,第一次畫出畫面就開始播(不等程式);<html> 有 has-splash class 才顯示,
     class 由 nuxt.config.ts 的 <head> 內嵌程式加上(關掉 JavaScript、開減少動態效果的人不會有)。
     播放與淡出用 CSS 計時:頂球 1.5 秒,接著 0.3 秒淡出;播完(以實際動畫結束為準)或點一下就拿掉 class,之後站內換頁不會再出現 -->
<script setup lang="ts">
const el = ref<HTMLElement | null>(null)
// 全畫面動畫結束了沒:頁首 logo 等它變 true 才頂球(useSplashDone)
const splashDone = useSplashDone()

function done() {
  document.documentElement.classList.remove('has-splash')
  splashDone.value = true
}

// 等動畫真的播完(淡出結束)才拿掉 class;樣式晚到時動畫也晚開始,用實際動畫的結束時間才不會被提早切掉。
// 畫面接上互動時已經播完、或根本沒在播(沒有 has-splash),getAnimations 會是空的或已結束
onMounted(() => {
  const anims = el.value?.getAnimations() ?? []
  if (anims.length === 0) return done()
  void Promise.all(anims.map((a) => a.finished)).then(done, done)
})
</script>

<template>
  <div ref="el" class="splash" aria-hidden="true" @click="done">
    <CommonPopjioLogo class="splash-logo" play />
  </div>
</template>

<style scoped>
.splash {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 100;
  align-items: center;
  justify-content: center;
  background: linear-gradient(165deg, var(--bg-1) 0%, var(--bg-2) 50%, var(--bg-3) 100%);
  cursor: pointer;
  animation: splash-out 0.3s ease 1.5s forwards;
}

:global(html.has-splash .splash) {
  display: flex;
}

.splash-logo {
  width: 120px;
  height: 120px;
}

/* 淡出後連點擊都收不到(visibility: hidden 不接收點擊) */
@keyframes splash-out {
  to {
    opacity: 0;
    visibility: hidden;
  }
}
</style>
