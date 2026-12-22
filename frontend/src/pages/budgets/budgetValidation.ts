export function parseBudgetLimit(value: string) {
  const input = value.trim()
  const limit = Number(input)
  return /^\d+$/.test(input) && limit > 0 && limit <= 999_999_999_999 ? limit : null
}

export function parseBudgetYear(value: string) {
  const input = value.trim()
  const year = Number(input)
  return /^\d{1,4}$/.test(input) && year > 0 ? year : null
}
