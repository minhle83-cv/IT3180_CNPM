// Chạy hàm này với một Playwright Page và npm run dev.
export default async function verifyNotificationsPage(page) {
  const origin = 'http://127.0.0.1:5173'
  const endpoint = new RegExp(`^${origin}/api/notifications(?:[/?]|$)`)
  const items = Array.from({ length: 22 }, (_, index) => ({
    id: 22 - index,
    message: `Thông báo kiểm thử ${22 - index}`,
    type: 'BUDGET_NEAR',
    read: index === 0,
    createdAt: '2026-12-01T18:00:00Z',
  }))
  const assert = (condition, message) => { if (!condition) throw new Error(message) }
  const visible = (locator) => locator.waitFor({ state: 'visible', timeout: 5000 })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const text = (value) => page.getByText(value, { exact: true })
  const bell = (count) => page.locator('header').getByRole('link', {
    name: count > 0 ? `Thông báo, ${count} chưa đọc` : 'Thông báo', exact: true,
  })
  const row = (id) => page.getByRole('listitem').filter({ has: text(`Thông báo kiểm thử ${id}`) })
  let failList = true
  let singleCalls = 0
  let allCalls = 0
  let holdCount = false
  let unlockList
  let unlockWrite
  let unlockCount
  const listGate = new Promise((resolve) => { unlockList = resolve })
  const writeGate = new Promise((resolve) => { unlockWrite = resolve })
  const countGate = new Promise((resolve) => { unlockCount = resolve })

  await page.addInitScript((appOrigin) => {
    if (location.origin !== appOrigin) return
    localStorage.setItem('fintrack-auth', JSON.stringify({
      version: 0,
      state: { token: 'notification-browser-test', user: { id: 1, role: 'USER', fullName: 'Người dùng kiểm thử' } },
    }))
  }, origin)

  await page.route(endpoint, async (route) => {
    const request = route.request()
    const { pathname, searchParams } = new URL(request.url())
    const ok = (data) => route.fulfill({ json: { data } })
    const fail = (message) => route.fulfill({ status: 503, json: { code: 'UNKNOWN', message } })
    if (request.headers().authorization !== 'Bearer notification-browser-test') {
      return route.fulfill({ status: 401, json: { code: 'UNAUTHENTICATED' } })
    }
    if (request.method() === 'GET' && pathname.endsWith('/unread-count')) {
      if (holdCount) await countGate
      return ok({ count: items.filter((item) => !item.read).length })
    }
    if (request.method() === 'GET' && pathname === '/api/notifications') {
      await listGate
      if (failList) return fail('Danh sách tạm thời không khả dụng')
      const page = Number(searchParams.get('page'))
      const size = Number(searchParams.get('size'))
      const selected = searchParams.get('unreadOnly') === 'true' ? items.filter((item) => !item.read) : items
      return ok({
        items: selected.slice(page * size, (page + 1) * size), page, size,
        totalItems: selected.length, totalPages: Math.ceil(selected.length / size),
      })
    }
    if (request.method() === 'PATCH' && pathname.endsWith('/1/read')) {
      singleCalls += 1
      if (singleCalls === 1) return fail('Chưa thể đánh dấu thông báo')
      await writeGate
      holdCount = true
      const item = items.find(({ id }) => id === 1)
      item.read = true
      return ok(item)
    }
    if (request.method() === 'PATCH' && pathname.endsWith('/read-all')) {
      allCalls += 1
      if (allCalls === 1) return fail('Chưa thể đánh dấu tất cả')
      const updated = items.filter((item) => !item.read).length
      items.forEach((item) => { item.read = true })
      return ok({ updated })
    }
    return route.fulfill({ status: 404 })
  })

  try {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(origin + '/dashboard', { waitUntil: 'domcontentloaded' })
    await visible(bell(21))
    await bell(21).click()
    await visible(text('Đang tải'))
    unlockList()
    await visible(text('Không tải được thông báo. Danh sách tạm thời không khả dụng'))
    failList = false
    await button('Thử lại').click()
    await visible(row(22).getByText('Đã đọc', { exact: true }))
    await visible(row(22).locator('time'))
    assert(await row(22).locator('time').innerText() === '01:00 02/12/2026', 'Sai giờ Việt Nam')

    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Trang tràn ngang ở ${width}px`)
    }
    await button('Chưa đọc').click()
    await visible(text('Trang 1/2'))
    assert(await row(22).count() === 0, 'Bộ lọc vẫn hiển thị thông báo đã đọc')
    await button('Sau').click()
    await visible(text('Trang 2/2'))
    const markOne = row(1).getByRole('button', { name: 'Đánh dấu đã đọc' })
    await markOne.click()
    await visible(text('Chưa thể đánh dấu thông báo'))
    await visible(bell(21))

    await markOne.evaluate((element) => {
      element.click()
      element.click()
    })
    await visible(row(1).getByRole('button', { busy: true }))
    unlockWrite()
    await visible(row(21))
    assert(singleCalls === 2, 'Một lần bấm lặp đã gửi nhiều PATCH')
    assert(await row(1).count() === 0, 'Mục đã đọc vẫn tồn tại trong bộ lọc')
    assert(await page.getByRole('navigation', { name: 'Phân trang' }).count() === 0, 'Trang cuối rỗng chưa được xử lý')
    await visible(bell(21))
    unlockCount()
    holdCount = false
    await visible(bell(20))

    const markAll = button('Đánh dấu tất cả là đã đọc')
    await markAll.click()
    await visible(text('Chưa thể đánh dấu tất cả'))
    await visible(bell(20))
    await markAll.click()
    await visible(bell(0))
    await visible(text('Bạn không có thông báo chưa đọc.'))
    await button('Tất cả').click()
    await visible(row(21).getByText('Đã đọc', { exact: true }))
    assert(await row(21).getByRole('button').count() === 0, 'Thông báo đã đọc vẫn có thao tác đánh dấu')
    await markAll.click()
    await visible(text('Tất cả thông báo đã được đọc'))
    await visible(bell(0))
    assert(allCalls === 3, 'Thiếu ca đánh dấu tất cả lặp lại')
    return 'PASS: phân trang, lọc, đọc một/tất cả, đồng bộ chuông, gọi lặp, tải/rỗng/lỗi, responsive 360/1440'
  } finally {
    unlockList()
    unlockWrite()
    unlockCount()
    await page.unroute(endpoint)
    await page.evaluate(() => localStorage.removeItem('fintrack-auth'))
  }
}
