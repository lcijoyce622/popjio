<script setup lang="ts">
const { toast } = useToast()
</script>

<template>
  <div class="toast-region" role="status" aria-live="polite">
    <p v-if="toast" :key="toast.seq" class="toast t-body">{{ toast.message }}</p>
  </div>
</template>

<style scoped>
.toast-region {
  position: fixed;
  left: 0;
  right: 0;
  bottom: var(--s6);
  display: flex;
  justify-content: center;
  pointer-events: none;
  z-index: 20;
}

.toast {
  margin: 0;
  padding: 10px 20px;
  background: #fff;
  color: var(--ink);
  border-radius: var(--r-pill);
  box-shadow: var(--sh-float);
  font-weight: 700;
  max-width: calc(100% - 2 * var(--s4));
}
</style>
