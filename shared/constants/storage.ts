export const STORAGE_KEYS = {
  leaveConfirmedOn: 'popjio:leave-confirmed-on',
  favorites: 'popjio:favorites',
  seen: 'popjio:seen',
} as const

export type StoredIdsKey = typeof STORAGE_KEYS.favorites | typeof STORAGE_KEYS.seen
