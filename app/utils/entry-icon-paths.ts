import type { ListingTypeIcon } from '#shared/constants/listing'

// 入口圖示路徑(24x24 畫布)照 design/mockups/v1-desktop.html 的 EICON
export const ENTRY_ICON_PATHS: Record<ListingTypeIcon, string[]> = {
  book: ['M3 6c3-1 6-1 9 1 3-2 6-2 9-1v12c-3-1-6-1-9 1-3-2-6-2-9-1z', 'M12 7v12'],
  hand: [
    'M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5V4a1.5 1.5 0 0 1 3 0v7m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.5-1.6L8 14.5',
  ],
  ask: ['M4 5h16v11H9l-5 4z', 'M10 9.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3M12 14.3v.1'],
  home: ['M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z'],
}
