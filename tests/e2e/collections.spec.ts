import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import bank from '../../content/pytania.json' with { type: 'json' };
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity, startAt } from './city-picker';
import { readProfile } from './progress-profile';
import { seedProgress } from './helpers/profile';

const cases = [
  {
    city: 'warszawa',
    x: 2128,
    y: 350,
    id: 'syrenka-3',
    field: 'mermaids',
    label: pl.driving.mermaidQuestion,
    question: 'Q025',
    total: 10,
  },
  {
    city: 'wroclaw',
    x: 3024,
    y: 2016,
    id: 'dzwoneczek',
    field: 'gnomes',
    label: pl.driving.gnomeQuestion,
    question: 'Q001',
    total: 100,
  },
] as const;

for (const mobile of [false, true])
  test.describe(mobile ? 'phone' : 'desktop', () => {
    if (mobile)
      test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });
    for (const item of cases)
      test(`collect and restore • ${item.city}`, async ({
        page,
        baseURL,
      }, info) => {
        test.setTimeout(60_000);
        await seedProgress(page, baseURL, { minimap: true });
        await startAt(page, item.city, item.x - (mobile ? 14 : 48), item.y);
        await page.goto('/');
        const dialog = page.getByRole('dialog', { name: item.label });
        const counter = page.getByRole('status', {
          name: pl.driving[item.field],
          exact: true,
        });
        const q = bank.pytania.find((q) => q.id === item.question)!;
        const screenshot = async (name: string) => {
          const path = info.outputPath(
            `${item.city}-${mobile ? 'phone' : 'desktop'}-${name}.png`,
          );
          await page.screenshot({ path, animations: 'disabled' });
          await info.attach(name, { path, contentType: 'image/png' });
        };
        const audit = async () => {
          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(results.violations).toEqual([]);
        };
        const approach = async () => {
          await chooseCity(page, item.city);
          await expect(dialog).toBeHidden();
          await expect(counter).toHaveText(
            `${pl.driving[item.field]} 0/${item.total}`,
          );
          if (mobile)
            await page
              .getByRole('button', { name: pl.driving.dismount, exact: true })
              .tap();
          else {
            await page.keyboard.press('KeyX');
            await page.keyboard.down('ArrowUp');
            try {
              await expect(dialog).toBeVisible();
            } finally {
              await page.keyboard.up('ArrowUp');
            }
          }
          await expect(dialog).toHaveAccessibleDescription(q.pytanie);
          await expect(
            dialog.getByText(q.pytanie, { exact: true }),
          ).toBeFocused();
          await expect(dialog.getByRole('button')).toHaveCount(
            q.odpowiedzi.length,
          );
        };
        await approach();
        await screenshot('question');
        await audit();
        const answer = (i: number) =>
          dialog.getByRole('button', { name: q.odpowiedzi[i], exact: true });
        const resume = dialog.getByRole('button', {
          name: pl.progression.continue,
        });
        const result = async (text: string) => {
          await expect(dialog.getByRole('status')).toHaveText(text);
          await expect(resume).toBeFocused();
          await expect(resume).toHaveAccessibleDescription(text);
        };
        if (!mobile) {
          const before = await readProfile(page);
          await answer((q.poprawna + 1) % q.odpowiedzi.length).press('Enter');
          await result(`${pl.driving.collectionMiss} ${q.wyjasnienie}`);
          await page.keyboard.press('Enter');
          await expect(counter).toContainText(`0/${item.total}`);
          const after = await readProfile(page);
          expect(after.mastery).toEqual(before.mastery);
          expect(after[item.field]).toBeUndefined();
          await page.reload();
          await approach();
        }
        if (mobile) await answer(q.poprawna).tap();
        else {
          for (let i = 0; i <= q.poprawna; i++)
            await page.keyboard.press('Tab');
          await expect(answer(q.poprawna)).toBeFocused();
          await page.keyboard.press('Enter');
        }
        const explanation =
          item.field === 'mermaids'
            ? pl.driving.mermaidFacts[item.id]
            : q.wyjasnienie;
        await result(`${pl.quiz.correct} ${explanation}`);
        await screenshot('answer');
        await audit();
        await resume.click();
        await expect
          .poll(async () => (await readProfile(page))[item.field])
          .toEqual([item.id]);
        await page.reload();
        await page
          .getByRole('button', { name: pl.m5c.album, exact: true })
          .click();
        const album = page.getByRole('dialog', { name: pl.m5c.album });
        for (const { field, total } of cases) {
          await expect(album).toContainText(
            `${pl.driving[field]} ${field === item.field ? 1 : 0}/${total}`,
          );
        }
        await audit();
        if (!mobile) await screenshot('album');
        await page.keyboard.press('Escape');
        await chooseCity(page, item.city);
        await expect(counter).toContainText(`1/${item.total}`);
        await expect(
          page.locator('.minimap .collection-marks'),
        ).toHaveAttribute('d', /^M/);
        await screenshot('map');
      });
  });
for (const item of cases)
  test(`handlebar • ${item.city}`, async ({ page, baseURL }, info) => {
    await seedProgress(page, baseURL, { cameraMode: 'always' });
    await startAt(page, item.city, item.x - 112, item.y);
    await page.goto('/');
    await chooseCity(page, item.city);
    await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
    await page.screenshot({
      path: info.outputPath(`${item.city}-handlebar.png`),
    });
  });
