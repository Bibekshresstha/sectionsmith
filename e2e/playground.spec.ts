import { expect, test, type Page } from '@playwright/test';

const preview = (page: Page) => page.frameLocator('iframe[title^="Live preview"]');

test('edit a section like the theme editor: settings, then blocks', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/sections/faq');
  const frame = preview(page);
  const heading = frame.locator('.ss-faq h2');
  const questions = frame.locator('details.ss-faq__item');
  await expect(heading).toHaveText('Questions, answered');
  await expect(questions).toHaveCount(4);

  // A text setting re-renders the preview.
  await page.getByLabel('Heading', { exact: true }).fill('Delivery and returns');
  await expect(heading).toHaveText('Delivery and returns');

  // A range setting flows into the section's CSS.
  await page.getByLabel('Top padding', { exact: true }).fill('24');
  await expect(frame.locator('.ss-faq')).toHaveCSS('padding-top', '24px');

  // Add a block: it appears in the preview and its settings open.
  await page.getByRole('button', { name: 'Add block' }).click();
  await expect(questions).toHaveCount(5);
  await expect(page.getByRole('heading', { name: 'Question settings' })).toBeVisible();
  await page.getByLabel('Question', { exact: true }).fill('Is assembly included?');
  await expect(frame.getByText('Is assembly included?')).toBeVisible();

  // Selecting a block fires shopify:block:select, which opens that question.
  await expect(questions.last()).toHaveAttribute('open', '');

  // Reorder: move the new question up one place.
  await page.getByRole('button', { name: 'Move Is assembly included? up' }).click();
  await expect(questions.nth(3).locator('summary')).toHaveText('Is assembly included?');

  // Remove it again.
  await page.getByRole('button', { name: 'Remove Is assembly included?' }).click();
  await expect(questions).toHaveCount(4);
  await expect(frame.getByText('Is assembly included?')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('visible_if fields, the code tab and the download', async ({ page }) => {
  await page.goto('/sections/comparison-table');
  const frame = preview(page);

  // Pick the "Delivered assembled" row; its text field only exists when "Text" is chosen.
  await page.getByRole('button', { name: /Delivered assembled/ }).first().click();
  await expect(page.getByLabel('Your column text', { exact: true })).toHaveCount(0);
  await page.getByLabel('Your column', { exact: true }).selectOption('text');
  const text = page.getByLabel('Your column text', { exact: true });
  await expect(text).toBeVisible();
  await text.fill('Same day');
  await expect(frame.locator('tbody tr').nth(2).locator('td').first()).toHaveText('Same day');

  // The code tab lists the section, its snippets, its assets and the locale strings.
  await page.getByRole('tab', { name: 'Code' }).click();
  const files = page.getByRole('tabpanel', { name: 'Code' });
  await expect(files.getByRole('button', { name: 'sections/ss-comparison-table.liquid' })).toBeVisible();
  await expect(files.getByRole('button', { name: 'snippets/ss-table-cell.liquid' })).toBeVisible();
  await expect(files.getByRole('region', { name: /Source of sections\/ss-comparison-table\.liquid/ })).toContainText('{% schema %}');

  const download = page.waitForEvent('download');
  await files.getByRole('link', { name: 'Download .zip' }).click();
  expect((await download).suggestedFilename()).toBe('ss-comparison-table.zip');
});
