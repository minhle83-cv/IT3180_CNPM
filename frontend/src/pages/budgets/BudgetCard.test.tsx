import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Budget } from '../../types/common'
import BudgetCard from './BudgetCard'

const total: Budget = {
  id: 1, month: 2, year: 2027, category: null, limitAmount: 100_000,
  spent: 100_000, remaining: 0, percent: 100, level: 'OVER',
}

function renderBudget(budget: Budget) {
  return renderToStaticMarkup(<BudgetCard budget={budget} onEdit={() => {}} onDelete={() => {}} />)
}

it('hiển thị mức OVER đúng khi vừa chạm hạn mức và định dạng tiền theo VND', () => {
  const html = renderBudget(total)
  expect(html).toContain('aria-valuetext="100%, Đã đạt hoặc vượt hạn mức"')
  expect(html).toContain('100.000 đ')
  expect(html).toContain('Còn lại 0 đ')
})

it('ghi rõ khi số tiền đã chi và chênh lệch không thể hiển thị chính xác', () => {
  const html = renderBudget({
    ...total, spent: 9_007_199_254_740_994, remaining: -9_007_199_254_740_992, limitAmount: 2,
  })
  expect(html).toContain('Số tiền đã chi vượt phạm vi hiển thị chính xác')
  expect(html).toContain('Chênh lệch vượt phạm vi hiển thị chính xác')
  expect(html).not.toContain('9.007.199.254.740.')
  expect(html).toContain('/ 2 đ')
})

it('ẩn phần trăm đã mất độ chính xác nhưng giữ số tiền hợp lệ và thanh OVER ở 100%', () => {
  // JSON từ API chứa 9007199254741033, sau khi parse number thành 9007199254741032.
  const { percent }: Pick<Budget, 'percent'> = JSON.parse('{"percent":9007199254741033}')
  const html = renderBudget({
    ...total, percent, limitAmount: 3, spent: 270_215_977_642_231, remaining: -270_215_977_642_228,
  })
  expect(html).toContain('Tỷ lệ vượt phạm vi hiển thị chính xác')
  expect(html).not.toContain('9007199254741032')
  expect(html).toContain('270.215.977.642.231 đ')
  expect(html).toContain('aria-valuenow="100"')
})
