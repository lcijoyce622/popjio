import {
  CATEGORIES,
  COUNTIES,
  LISTING_SUBTYPES,
  LISTING_TYPES,
  type ListingType,
} from '../constants/listing'

// 代碼查中文名稱;查不到回空字串

export function typeLabel(code: string): string {
  return LISTING_TYPES.find((t) => t.code === code)?.label ?? ''
}

// 細項代碼在各入口之間不重複,直接全部找
export function subtypeLabel(code: string | null): string {
  if (!code) return ''
  const all: readonly { code: string; label: string }[] = Object.values(LISTING_SUBTYPES).flat()
  return all.find((s) => s.code === code)?.label ?? ''
}

export function categoryLabel(code: string): string {
  return CATEGORIES.find((c) => c.code === code)?.label ?? ''
}

export function countyLabel(code: string): string {
  return COUNTIES.find((c) => c.code === code)?.label ?? ''
}

// 不是四個入口之一就回 null
export function toListingType(value: unknown): ListingType | null {
  return LISTING_TYPES.find((t) => t.code === value)?.code ?? null
}
