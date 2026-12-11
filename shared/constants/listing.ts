export const LISTING_TYPES = [
  { code: 'course', label: '我想學', icon: 'book' },
  { code: 'model', label: '徵模特', icon: 'hand' },
  { code: 'seeking', label: '有人想學', icon: 'ask' },
  { code: 'space', label: '找空間', icon: 'home' },
] as const

export type ListingType = (typeof LISTING_TYPES)[number]['code']
export type ListingTypeIcon = (typeof LISTING_TYPES)[number]['icon']
