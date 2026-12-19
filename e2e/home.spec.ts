import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Skip the preloader as a returning visitor would.
  await page.addInitScript(() => localStorage.setItem('gm-visited', '1'));
});

test('hero renders name and tagline', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gaurav Amol Mane');
  await expect(page.getByLabel('Building intelligent products and high-performance systems.')).toBeVisible();
});

test('page has all 11 sections in order', async ({ page }) => {
  await page.goto('/');
  const ids = await page.locator('main section[id]').evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual(['home', 'about', 'skills', 'projects', 'experience', 'education', 'achievements', 'leadership', 'gallery', 'testimonials', 'contact']);
});

test('testimonials show an empty state without data', async ({ page }) => {
  await page.goto('/#testimonials');
  await expect(page.getByText('Awaiting verified voices')).toBeVisible();
});

test('project card opens case study', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /ForgeSim/ }).first().click();
  await expect(page).toHaveURL(/\/projects\/forgesim/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ForgeSim');
});

test('contact form blocks an invalid email client-side', async ({ page }) => {
  await page.goto('/#contact');
  await page.getByLabel('Name').fill('Test');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Subject').fill('Hello');
  await page.getByLabel('Message').fill('This is a test message.');
  await page.getByRole('button', { name: /send message/i }).click();
  await expect(page.getByLabel('Email')).toHaveJSProperty('validity.valid', false);
});
