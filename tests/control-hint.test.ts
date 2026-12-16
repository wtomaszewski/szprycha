import { expect, test } from 'vitest';
import { controlHintRows } from '../src/ui/ControlHint';
import { ui } from '../src/core/presentation';
import { touchSymbols } from '../src/ui/TouchLayout';

const labels = ui.controlHint;
for (const device of ['keyboard', 'touch', 'gamepad'] as const) {
  for (const walking of [false, true]) {
    for (const handlebar of [false, true]) {
      test(`${device} walking=${walking} handlebar=${handlebar}`, () => {
        const rows = controlHintRows(
          device,
          'simple',
          handlebar,
          walking,
          false,
        );
        const key = {
          keyboard: 'X',
          touch: touchSymbols.dismount,
          gamepad: 'A',
        }[device];
        const texts = rows.map(([, label]) => label);
        expect(rows).toContainEqual([
          key,
          walking ? labels.mount : labels.dismount,
        ]);
        expect(texts).not.toContain(walking ? labels.dismount : labels.mount);
        expect(texts).toContain(walking ? labels.walk : labels.direction);
        for (const label of [
          ui.driving.brake,
          ui.driving.bell,
          ui.driving.lights,
          labels.signals,
        ])
          expect(texts.includes(label)).toBe(!walking);
        if (!walking)
          expect(texts.indexOf(labels.dismount)).toBe(
            texts.indexOf(ui.driving.brake) + 1,
          );
        expect(texts.includes(labels.pan)).toBe(
          handlebar && device !== 'gamepad',
        );
        expect(texts.includes(labels.lookAround)).toBe(
          handlebar && device === 'keyboard',
        );
        if (handlebar && device === 'keyboard')
          expect(rows).toContainEqual(['← →', labels.lookAround]);
        if (device === 'gamepad')
          expect(rows).toContainEqual(['Y', ui.driving.look]);
      });
    }
  }
}
test('classic walking and yard restrictions', () => {
  expect(
    controlHintRows('keyboard', 'classic', false, true, false),
  ).toContainEqual(['W ↑', labels.walk]);
  expect(
    controlHintRows('keyboard', 'classic', false, false, true),
  ).not.toContainEqual(['X', labels.dismount]);
});
