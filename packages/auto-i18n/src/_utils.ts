export function resolveLocale(raw: string | undefined, availableLocales: string[]): string | undefined {
  if (!raw) {
    return
  }
  if (availableLocales.includes(raw)) {
    return raw
  }
  const base = raw.toLowerCase().split('-')[0]
  return availableLocales.find(locale => locale.toLowerCase().split('-')[0] === base)
}
