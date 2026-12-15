<script setup lang="ts">
// 頁首選單:Esc、點外面、點連結後關閉,關閉時焦點回到按鈕
const {
  open: menuOpen,
  button: menuButton,
  box: menuBox,
  toggle,
  close: closeMenu,
} = usePopupMenu()
</script>

<template>
  <div ref="menuBox" class="menu-wrap">
    <button
      ref="menuButton"
      type="button"
      class="iconbtn"
      aria-label="更多"
      :aria-expanded="menuOpen"
      aria-controls="site-menu"
      @click="toggle"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.3"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M5 12h.01M12 12h.01M19 12h.01" />
      </svg>
    </button>
    <ul v-show="menuOpen" id="site-menu" class="menu popmenu">
      <li><NuxtLink to="/about" @click="closeMenu(false)">收錄與下架</NuxtLink></li>
      <li><NuxtLink to="/disclaimer" @click="closeMenu(false)">免責聲明</NuxtLink></li>
    </ul>
  </div>
</template>

<style scoped>
.menu-wrap {
  position: relative;
}

/* 選單外觀用全站共用的 .popmenu(app/assets/css/base.css) */
</style>
