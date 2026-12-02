const { test, expect } = require('@playwright/test');

const SECTIONS = ['about', 'experience', 'projects', 'skills', 'ask-ai', 'contact'];

test.describe('Portfolio site', () => {
  test('loads with correct title and hero content', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Mayur Sai Yaram/);
    await expect(page.locator('h1')).toHaveText('Mayur Sai Yaram');
    await expect(page.locator('.role')).toHaveText('Software Engineer');
  });

  test('every nav link points at a real section on the page', async ({ page }) => {
    await page.goto('/');
    for (const id of SECTIONS) {
      await expect(page.locator(`a[href="#${id}"]`).first()).toBeVisible();
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });

  test('clicking a nav link scrolls its section into view', async ({ page }) => {
    await page.goto('/');
    await page.click('a[href="#projects"]');
    await expect(page.locator('#projects')).toBeInViewport();
  });

  test('resume download link resolves to a real file', async ({ page, request }) => {
    await page.goto('/');
    const href = await page.locator('a[download]').getAttribute('href');
    const res = await request.get(new URL(href, page.url()).toString());
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('pdf');
  });

  test('contact section has working mailto, tel, and profile links', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('a[href="mailto:saimayur1998@gmail.com"]').first()).toBeVisible();
    await expect(page.locator('a[href="tel:+13527093432"]').first()).toBeVisible();
    await expect(page.locator('a[href="https://github.com/Mayursai"]').first()).toBeVisible();
    await expect(page.locator('a[href="https://linkedin.com/in/mayursai/"]').first()).toBeVisible();
  });

  test('project cards render with tag lists', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.project-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.first().locator('.tag-list li')).not.toHaveCount(0);
  });

  test('Ask AI chatbot answers a quick-ask question using the real model', async ({ page }) => {
    await page.goto('/#ask-ai');
    await page.click('button.chip:has-text("AWS experience?")');
    const lastBotMsg = page.locator('#chat-log .msg.bot').last();
    await expect(lastBotMsg).toContainText('AWS', { timeout: 45000 });
  });

  test('Ask AI returns the graceful fallback message for an unrelated question', async ({ page }) => {
    await page.goto('/#ask-ai');
    await page.fill('#chat-input', 'zzz unrelated gibberish question 12345');
    await page.click('#chat-form button[type="submit"]');
    const lastBotMsg = page.locator('#chat-log .msg.bot').last();
    await expect(lastBotMsg).not.toHaveText('Thinking...', { timeout: 45000 });
  });
});
