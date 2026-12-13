<!-- 愛心收藏按鈕:卡片與詳情頁共用;按下彈一下(照 design/mockups/v1-visual.html 的 btn-pop) -->
<script setup lang="ts">
const props = defineProps<{ id: string }>()

const fav = useFavorites()
const on = computed(() => fav.isFavorite(props.id))

// 每按一次重播動畫:先拿掉 class,下一個畫面再加回去
const popping = ref(false)
function onClick() {
  fav.toggle(props.id)
  popping.value = false
  void nextTick(() => {
    popping.value = true
  })
}
</script>

<template>
  <button
    type="button"
    class="iconbtn fav-btn"
    :class="{ pop: popping }"
    aria-label="收藏"
    :aria-pressed="on ? 'true' : 'false'"
    @click="onClick"
    @animationend="popping = false"
  >
    <svg
      viewBox="0 0 24 24"
      :fill="on ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="2.3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        d="M12 20c-.4 0-.8-.2-1.1-.4C7.6 17.3 4 14.3 4 10.4 4 7.9 5.9 6 8.3 6c1.5 0 2.8.7 3.7 1.9C12.9 6.7 14.2 6 15.7 6 18.1 6 20 7.9 20 10.4c0 3.9-3.6 6.9-6.9 9.2-.3.2-.7.4-1.1.4z"
      />
    </svg>
  </button>
</template>

<style scoped>
.fav-btn {
  color: var(--pri);
}

.pop {
  animation: btn-pop 0.42s cubic-bezier(0.3, 1.3, 0.5, 1);
}

@keyframes btn-pop {
  0% {
    transform: scale(0.95, 0.91);
  }

  40% {
    transform: scale(1.06, 1.09);
  }

  68% {
    transform: scale(0.98, 0.97);
  }

  100% {
    transform: scale(1, 1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pop {
    animation: none;
  }
}
</style>
