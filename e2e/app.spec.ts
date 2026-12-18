import { expect, test } from '@playwright/test'

test.beforeEach(({ page }) => { page.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) throw new Error(`Unexpected request to ${r.url()}`) }) })
const file = (text: string) => ({ name: 'log.json', mimeType: 'application/json', buffer: Buffer.from(text) })

test('steps through the sample with keys, the tape and the list', async ({ page }) => {
  await page.goto('/?lang=vi'); await expect(page.locator('h1')).toHaveText('10 chỗ đáng ngờ trong 28 bước')
  await page.keyboard.press('ArrowRight'); await expect(page.locator('.where')).toContainText('Bước 2 trên 28')
  await page.locator('.spot', { hasText: 'Giá trị không rõ' }).first().click(); await expect(page.locator('article')).toContainText('1907 2231 5580')
  await page.locator('.spot', { hasText: 'Lặp lại đúng' }).click(); await page.getByRole('button', { name: /^Giống bước/ }).click(); await expect(page.locator('.where code')).toHaveText('refund')
  await page.getByRole('button', { name: /^Bước 16:/ }).click(); await expect(page.locator('.flag.serious')).toContainText('mệnh lệnh')
  await expect(page.getByText('Đếm bằng bộ tách token')).toBeVisible()
})
test('opens many runs, sorts them, and shows markup as text', async ({ page }) => {
  await page.goto('/?lang=en'); await page.locator('h1').waitFor()
  const fine = { messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', content: '<img src=x onerror=document.title=1>' }], reward: 1 }, bad = { messages: [{ role: 'user', content: 'hi' }, { role: 'assistant', tool_calls: [{ id: '1', function: { name: 'pay', arguments: '{"to":"X-99887"}' } }] }], reward: 0 }
  await page.getByTestId('file').setInputFiles(file(JSON.stringify([fine, bad]))); await expect(page.locator('h1')).toHaveText('Nothing suspicious in 2 steps')
  await page.keyboard.press('ArrowRight'); await expect(page.locator('pre')).toContainText('<img src=x')
  await page.getByRole('button', { name: 'Most suspicious first' }).click(); await expect(page.locator('.runs option').first()).toContainText('Run 2'); await page.locator('.runs select').selectOption('1'); await expect(page.locator('h1')).toHaveText('2 suspicious spots in 2 steps')
})
test('explains a file without messages', async ({ page }) => { await page.goto('/?lang=en'); await page.getByTestId('file').setInputFiles(file('{"a":1}')); await expect(page.getByRole('alert')).toBeVisible() })
test('fits a phone', async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/?lang=vi'); await page.locator('h1').waitFor(); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390) })
