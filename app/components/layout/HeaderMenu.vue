<script setup lang="ts">
// 頁首選單:Esc、點外面、點連結後關閉,關閉時焦點回到按鈕
const route = useRoute()
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const menuBox = ref<HTMLElement | null>(null)

function closeMenu(focusButton: boolean) {
  if (!menuOpen.value) return
  menuOpen.value = false
  if (focusButton) menuButton.value?.focus()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') closeMenu(true)
}

function onPointerDown(e: PointerEvent) {
  if (menuBox.value && !menuBox.value.contains(e.target as Node)) closeMenu(false)
}

watch(menuOpen, (open) => {
  if (open) {
    document.addEventListener('keydown', onKeydown)
    document.addEventListener('pointerdown', onPointerDown)
  } else {
    document.removeEventListener('keydown', onKeydown)
    document.removeEventListener('pointerdown', onPointerDown)
  }
})

watch(
  () => route.fullPath,
  () => closeMenu(false),
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', onPointerDown)
})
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
      @click="menuOpen = !menuOpen"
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
    <ul v-show="menuOpen" id="site-menu" class="menu">
      <li><NuxtLink to="/about" @click="closeMenu(false)">收錄與下架</NuxtLink></li>
      <li><NuxtLink to="/disclaimer" @click="closeMenu(false)">免責聲明</NuxtLink></li>
    </ul>
  </div>
</template>

<style scoped>
.menu-wrap {
  position: relative;
}

.menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 10;
  min-width: 160px;
  margin: 0;
  padding: var(--s2);
  list-style: none;
  background: #fff;
  border-radius: var(--r-box);
  box-shadow: 0 10px 24px rgba(59, 32, 48, 0.16);
}

.menu a {
  display: block;
  padding: var(--s2) var(--s3);
  border-radius: 12px;
  color: var(--ink);
  font-family: var(--font-head);
  font-weight: 700;
  text-decoration: none;
}

.menu a:hover {
  background: var(--pri-soft);
}
</style>
