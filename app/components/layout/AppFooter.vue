<template>
  <footer class="ft">
    <b>揪學 Popjio</b>
    <NuxtLink class="linkbtn push" to="/about">收錄與下架</NuxtLink>
    <NuxtLink class="linkbtn" to="/disclaimer">免責聲明</NuxtLink>
  </footer>
</template>

<style scoped>
.ft {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
  padding: 28px 0 36px;
  color: var(--sub);
  font-size: 13px;
}

.push {
  margin-left: auto;
}

.linkbtn {
  color: var(--pri-text);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
