<!-- 詳情頁卡片右上角「⋯」:檢舉、申請下架、申請修改,開下架與檢舉表單並預填是哪一則與申請類型 -->
<script setup lang="ts">
import { REPORT_FORM, type ReportKind } from '#shared/constants/form'
import { reportFormLink } from '#shared/rules/links'

const props = defineProps<{ formUrl: string; listingUrl: string }>()

const { open, button, box, toggle, close } = usePopupMenu()
// 點了先關選單,再跳「要前往申請表單」提示框
const formLeave = useFormLeave()
function go(event: MouseEvent, href: string | undefined) {
  close(false)
  if (href) formLeave.request(event, href, 'report', button.value)
}

const ICONS: Record<ReportKind, string[]> = {
  report: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
  takedown: ['M12 4v12', 'M7 11l5 5 5-5', 'M5 20h14'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'],
}

const items = computed(() =>
  REPORT_FORM.menu.map((item) => ({
    ...item,
    href: reportFormLink(props.formUrl, props.listingUrl, item.kind) ?? undefined,
  })),
)
</script>

<template>
  <div ref="box" class="more-wrap">
    <button
      ref="button"
      type="button"
      class="iconbtn"
      aria-label="這則的更多選項"
      :aria-expanded="open"
      aria-controls="detail-more-menu"
      @click="toggle"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="5" r="1.9" />
        <circle cx="12" cy="12" r="1.9" />
        <circle cx="12" cy="19" r="1.9" />
      </svg>
    </button>
    <ul v-show="open" id="detail-more-menu" class="menu popmenu">
      <li v-for="item in items" :key="item.kind">
        <a
          :href="item.href"
          target="_blank"
          rel="noopener noreferrer"
          @click="go($event, item.href)"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path v-for="d in ICONS[item.kind]" :key="d" :d="d" />
          </svg>
          <span>{{ item.label }}</span>
        </a>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.more-wrap {
  position: relative;
}

/* 選單外觀用全站共用的 .popmenu(app/assets/css/base.css);這裡只加圖示與較寬的版面 */
.menu {
  min-width: 200px;
}

.menu a {
  display: flex;
  gap: var(--s2);
  align-items: center;
  white-space: nowrap;
}

.menu svg {
  width: 18px;
  height: 18px;
  flex: none;
}
</style>
