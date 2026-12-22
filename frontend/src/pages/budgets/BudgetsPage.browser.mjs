// Chạy hàm này với một Playwright Page và npm run dev.
export default async function verifyBudgetsPage(page) {
  const origin = 'http://127.0.0.1:5173'
  const endpoint = new RegExp(`^${origin}/api/`)
  const food = { id: 17, name: 'Ăn uống', icon: 'utensils' }
  const travel = { id: 18, name: 'Đi lại', icon: 'bus' }
  const health = { id: 19, name: 'Sức khỏe', icon: 'heart-pulse' }
  const target = { month: 1, year: 2027 }
  const makeBudget = (id, category, limitAmount, spent, percent, level) => ({
    ...target, id, category, limitAmount, spent, percent, remaining: limitAmount - spent, level,
  })
  const assert = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const visible = (locator) => locator.waitFor({ state: 'visible', timeout: 5000 })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const dialog = (name) => page.getByRole('dialog', { name, exact: true })
  const text = (value) => page.getByText(value, { exact: true })
  const calls = []
  let budgets = []
  let failList = true
  let failCategories = true
  let copyAttempts = 0
  let editAttempts = 0
  let deleteAttempts = 0
  let startList
  const listGate = new Promise((resolve) => { startList = resolve })

  await page.addInitScript(() => {
    localStorage.setItem('fintrack-auth', JSON.stringify({
      version: 0,
      state: { token: 'budget-browser-test', user: { id: 1, role: 'USER', fullName: 'Người dùng kiểm thử' } },
    }))
  })

  await page.route(endpoint, async (route) => {
    const request = route.request()
    const { pathname, searchParams } = new URL(request.url())
    const method = request.method()
    const body = request.postDataJSON()
    const ok = (data, status = 200) => route.fulfill({ status, json: { data } })
    const fail = (status, code, message, errors = {}) => route.fulfill({ status, json: { code, message, errors } })
    const matchesTarget = (month, year) => Number(month) === target.month && Number(year) === target.year
    calls.push({ method, pathname, body, auth: request.headers().authorization })

    if (pathname === '/api/categories') {
      if (failCategories) return fail(503, 'UNKNOWN', 'Danh mục tạm thời không khả dụng')
      if (searchParams.get('type') !== 'EXPENSE') return fail(400, 'VALIDATION_ERROR', 'Sai loại danh mục')
      return ok([
        ...[food, travel, health].map((category) => ({ ...category, type: 'EXPENSE', hidden: false })),
        { id: 20, name: 'Đã ẩn', type: 'EXPENSE', hidden: true },
        { id: 21, name: 'Lương', type: 'INCOME', hidden: false },
      ])
    }
    if (pathname === '/api/notifications/unread-count') return ok({ count: 1 })
    if (pathname === '/api/budgets' && method === 'GET') {
      await listGate
      if (failList) return fail(503, 'UNKNOWN', 'Máy chủ tạm thời không khả dụng')
      return ok(matchesTarget(searchParams.get('month'), searchParams.get('year')) ? budgets : [])
    }
    if (pathname === '/api/budgets/copy' && method === 'POST' && matchesTarget(body.month, body.year)) {
      copyAttempts += 1
      if (copyAttempts === 1) return fail(503, 'UNKNOWN', 'Tạm thời không thể sao chép')
      if (budgets.length) return ok({ budgets: [], alerts: [] }, 201)
      budgets = [
        makeBudget(1, null, 100_000, 25_000, 25, 'NORMAL'),
        makeBudget(2, food, 100_000, 80_000, 80, 'NEAR'),
        makeBudget(3, travel, 100_000, 125_000, 125, 'OVER'),
      ]
      return ok({ budgets, alerts: [] }, 201)
    }
    if (pathname === '/api/budgets' && method === 'POST' && matchesTarget(body.month, body.year)) {
      if (body.categoryId === food.id) return fail(409, 'BUDGET_EXISTS', 'Ngân sách đã tồn tại')
      if (body.categoryId !== health.id || body.limitAmount !== 300_000) {
        return fail(400, 'VALIDATION_ERROR', 'Sai dữ liệu ngân sách')
      }
      const budget = makeBudget(4, health, body.limitAmount, 0, 0, 'NORMAL')
      budgets = [...budgets, budget]
      return ok({ budget, alerts: [] }, 201)
    }
    if (pathname === '/api/budgets/4' && method === 'PUT') {
      editAttempts += 1
      if (editAttempts === 1) {
        return fail(400, 'VALIDATION_ERROR', 'Dữ liệu không hợp lệ', { limitAmount: 'Hạn mức bị API từ chối' })
      }
      if (body.limitAmount !== 200_000 || Object.keys(body).length !== 1) {
        return fail(400, 'VALIDATION_ERROR', 'Sai payload sửa ngân sách')
      }
      const budget = makeBudget(4, health, body.limitAmount, 170_000, 85, 'NEAR')
      budgets = budgets.map((item) => item.id === budget.id ? budget : item)
      return ok({ budget, alerts: [{ budgetId: 4, level: 'NEAR', message: 'Sức khỏe sắp chạm hạn mức' }] })
    }
    if (pathname === '/api/budgets/4' && method === 'DELETE') {
      deleteAttempts += 1
      if (deleteAttempts === 1) return fail(503, 'UNKNOWN', 'Tạm thời không thể xóa')
      budgets = budgets.filter((item) => item.id !== 4)
      return route.fulfill({ status: 204 })
    }
    return fail(404, 'NOT_FOUND', 'Không tìm thấy dữ liệu')
  })

  try {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(origin + '/budgets', { waitUntil: 'domcontentloaded' })
    await visible(text('Đang tải'))
    startList()
    await visible(text('Không tải được ngân sách. Máy chủ tạm thời không khả dụng'))
    failList = false
    await button('Thử lại').click()
    await visible(text('Tháng này chưa có ngân sách.'))
    await page.getByLabel('Năm').fill('10000')
    await button('Xem ngân sách').click()
    await visible(text('Nhập năm từ 1 đến 9999.'))
    await page.getByLabel('Năm').fill('2027')
    await page.getByLabel('Tháng', { exact: true }).selectOption('1')
    await button('Xem ngân sách').click()
    await visible(page.getByRole('heading', { name: 'Tháng 1/2027' }))

    await button('Sao chép tháng trước').click()
    const copy = dialog('Sao chép tháng trước')
    await visible(copy.getByText(/tháng 12\/2026 sang tháng 1\/2027/))
    await copy.getByRole('button', { name: 'Sao chép', exact: true }).click()
    await visible(copy.getByText('Tạm thời không thể sao chép', { exact: true }))
    await copy.getByRole('button', { name: 'Sao chép', exact: true }).click()
    for (const label of ['Bình thường', 'Gần chạm hạn mức', 'Đã đạt hoặc vượt hạn mức']) await visible(text(label))
    const progress = page.getByRole('progressbar')
    assert(await progress.count() === 3, 'Thiếu thanh tiến độ')
    const colors = await progress.evaluateAll((bars) => bars.map((bar) => getComputedStyle(bar.firstElementChild).backgroundColor))
    assert(new Set(colors).size === 3, 'Ba mức phải có ba màu khác nhau')
    const over = page.getByRole('progressbar', { name: 'Tiến độ Đi lại' })
    assert(await over.getAttribute('aria-valuenow') === '100', 'Thanh tiến độ vượt quá giới hạn')
    assert(await over.getAttribute('aria-valuetext') === '125%, Đã đạt hoặc vượt hạn mức', 'Mất phần trăm thực khi vượt hạn mức')
    await visible(text('Đã vượt 25.000 đ'))
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Trang tràn ngang ở ${width}px`)
    }
    await button('Sao chép tháng trước').click()
    await copy.getByRole('button', { name: 'Sao chép', exact: true }).click()
    await visible(text('Không có ngân sách mới để sao chép'))

    await button('Tạo ngân sách').click()
    const create = dialog('Tạo ngân sách')
    const createSubmit = create.getByRole('button', { name: 'Tạo ngân sách', exact: true })
    await visible(create.getByText(/Không tải được danh mục chi/))
    failCategories = false
    await create.getByRole('button', { name: 'Tải lại danh mục' }).click()
    const category = create.getByLabel('Danh mục')
    await visible(category)
    await category.selectOption('17')
    assert(await category.locator('option').count() === 4, 'Danh mục Thu hoặc đã ẩn lọt vào danh sách')
    await create.getByLabel('Hạn mức (đồng)').fill('1.5')
    await createSubmit.click()
    await visible(text('Nhập số nguyên từ 1 đến 999.999.999.999 đồng.'))
    assert(!calls.some((call) => call.method === 'POST' && call.pathname === '/api/budgets'), 'Đã gửi hạn mức không hợp lệ')
    await create.getByLabel('Hạn mức (đồng)').fill('300000')
    await createSubmit.click()
    await visible(create.getByText('Ngân sách đã tồn tại', { exact: true }))
    await category.selectOption('19')
    await createSubmit.click()
    await visible(page.getByRole('heading', { name: 'Sức khỏe', exact: true }))

    await button('Sửa Sức khỏe').click()
    const edit = dialog('Sửa ngân sách')
    assert(await edit.getByLabel('Danh mục').count() === 0, 'Form sửa cho đổi danh mục')
    const limit = edit.getByLabel('Hạn mức (đồng)')
    assert(await limit.inputValue() === '300000', 'Hạn mức cũ không được điền sẵn')
    await limit.fill('200000')
    await edit.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await visible(edit.getByText('Hạn mức bị API từ chối', { exact: true }))
    await edit.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await visible(text('Sức khỏe sắp chạm hạn mức'))
    await visible(page.getByRole('progressbar', { name: 'Tiến độ Sức khỏe' }))
    assert(calls.some((call) => call.pathname === '/api/notifications/unread-count'), 'Không làm mới số thông báo')

    await button('Xóa Sức khỏe').click()
    const confirmDelete = dialog('Xóa ngân sách')
    await confirmDelete.getByRole('button', { name: 'Hủy', exact: true }).click()
    assert(deleteAttempts === 0, 'Hủy vẫn gửi yêu cầu xóa')
    await button('Xóa Sức khỏe').click()
    await confirmDelete.getByRole('button', { name: 'Xóa ngân sách', exact: true }).click()
    await visible(text('Tạm thời không thể xóa'))
    await button('Xóa Sức khỏe').click()
    await confirmDelete.getByRole('button', { name: 'Xóa ngân sách', exact: true }).click()
    await page.getByRole('heading', { name: 'Sức khỏe', exact: true }).waitFor({ state: 'hidden', timeout: 5000 })
    await visible(text('Đã xóa ngân sách'))
    assert(calls.every((call) => call.auth === 'Bearer budget-browser-test'), 'API client thiếu header xác thực')
    return 'PASS: CRUD, sao chép, cảnh báo, validation, tải/rỗng/lỗi, responsive 360/1440'
  } finally {
    await page.unroute(endpoint)
  }
}
