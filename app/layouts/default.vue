<template>
  <div class="site">
    <CommonSplash />
    <div class="wrap">
      <LayoutAppHeader />
      <main>
        <slot />
      </main>
      <LayoutAppFooter />
    </div>
    <CommonFormLeaveDialog />
    <CommonToast />
  </div>
</template>

<style scoped>
.site {
  min-height: 100vh;
  overflow: clip;
}

.wrap {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 var(--s6);
}

/* 斷點數字對應 shared/constants/layout.ts(手機 767 以下) */
@media (max-width: 767px) {
  .wrap {
    padding: 0 var(--s4);
  }
}
</style>
