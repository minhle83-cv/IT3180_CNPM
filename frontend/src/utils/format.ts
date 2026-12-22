const moneyFormat = new Intl.NumberFormat('vi-VN')

/** 1500000 → "1.500.000 đ" */
export const formatMoney = (amount: number) => `${moneyFormat.format(amount)} đ`

/** "2026-11-05" → "05/11/2026". Tách chuỗi thay vì dùng Date để không lệch múi giờ. */
export const formatDate = (isoDate: string) => isoDate.slice(0, 10).split('-').reverse().join('/')

/** Thời điểm UTC từ API → giờ Việt Nam, vd. "08:30 05/11/2026" */
export function formatDateTime(isoInstant: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(isoInstant))
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('hour')}:${get('minute')} ${get('day')}/${get('month')}/${get('year')}`
}

/** Hôm nay theo giờ Việt Nam, dạng yyyy-MM-dd để gửi lên API. */
export const todayIso = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now)
