import { expect, type Page } from '@playwright/test';
import pl from '../../../i18n/pl.json' with { type: 'json' };

export const garage = (page: Page) =>
  page.getByRole('dialog', { name: pl.garage.title, exact: true });

export async function inspectBike(
  page: Page,
  input: 'click' | 'tap' | 'keyboard' = 'click',
) {
  const panel = garage(page);
  for (const [index, part] of Object.values(pl.garage.parts).entries()) {
    const target = panel.getByRole('button', {
      name: new RegExp(` · ${part.name} · `),
    });
    const label = await target.getAttribute('aria-label');
    const fix = label?.includes(part.fault);
    const name = `${index + 1} · ${part.name} · `;
    await expect(target).toHaveAccessibleName(
      name + (fix ? `${pl.garage.fault} · ${part.fault}` : part.ok),
    );
    if (input === 'keyboard') {
      await expect(target).toBeFocused();
      await page.keyboard.press('Enter');
    } else await target[input]();
    const choice = panel.getByRole('button', {
      name: fix ? part.repair : pl.garage.leave,
      exact: true,
    });
    if (input === 'keyboard') {
      if (fix) {
        if (part.name === pl.garage.parts.reflector.name)
          await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
      }
      await expect(choice).toBeFocused();
      await page.keyboard.press('Space');
    } else await choice[input]();
    await expect(target).toBeDisabled();
    await expect(target).toHaveAccessibleName(
      name + (fix ? pl.garage.repaired : pl.garage.checked),
    );
  }
  const done = panel.getByRole('button', {
    name: new RegExp(`^(${pl.garage.depart}|${pl.garage.finish})$`),
  });
  if (input === 'keyboard') {
    await expect(done).toBeFocused();
    await page.keyboard.press('Enter');
  } else await done[input]();
  await expect(panel).toBeHidden();
}
