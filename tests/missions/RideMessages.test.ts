import { expect, it } from 'vitest';
import { RideMessages } from '../../src/gameplay/RideMessages';
import { localizedVoiceLine } from '../../src/audio/voiceLines';
import { balanceSchema } from '../../src/content/schemas';

const balance = { odstep_lektora_s: 18, odstep_powtorki_s: 10 };
const collision = localizedVoiceLine('driving.collision');
const slow = localizedVoiceLine('driving.slowDown');
const stop = { id: 'przepisy.ZNAK-STOP.feedback', text: 'STOP' };

it('displays each rule once, counts repetitions and resets on the next attempt', () => {
  const messages = new RideMessages(balance);
  expect(messages.error('ZNAK-STOP', stop)).toBe(1);
  const first = messages.update(0);
  expect(first).toMatchObject({ line: stop, speak: true });
  expect(messages.error('ZNAK-STOP', stop)).toBe(2);
  expect(messages.update(2.99)).toBe(first);
  expect(messages.update(3)).toBeUndefined();
  expect(messages.error('ZNAK-STOP', stop)).toBe(3);
  expect(messages.update(40)).toBeUndefined();
  expect(messages.lesson(40, stop)).toBe(false);
  messages.reset();
  expect(messages.error('ZNAK-STOP', stop)).toBe(1);
  expect(messages.update(0)?.speak).toBe(true);
});

it('queues one line at a time and measures notice cooldown per displayed text', () => {
  const messages = new RideMessages(balance);
  messages.error('ZNAK-STOP', stop);
  expect(messages.notice(0, collision)).toBe(true);
  expect(messages.notice(0, slow)).toBe(true);
  expect(messages.notice(0.1, collision)).toBe(false);
  expect(messages.update(0)?.line).toStrictEqual(stop);
  expect(messages.update(3)?.line).toBe(collision);
  expect(messages.update(6)?.line).toBe(slow);
  expect(messages.update(9)).toBeUndefined();
  expect(messages.notice(12.99, { ...collision, id: 'alias' })).toBe(false);
  expect(messages.notice(13, collision)).toBe(true);
  expect(messages.notice(13, slow)).toBe(false);
  expect(messages.notice(16, slow)).toBe(true);
});

it.each([15, 18, 20])(
  'shares a %i s simulation clock across radio, rules and notices',
  (seconds) => {
    const messages = new RideMessages({
      ...balance,
      odstep_lektora_s: seconds,
    });
    messages.radio(slow);
    expect(messages.update(0)?.speak).toBe(true);
    messages.error('ZNAK-STOP', stop);
    const caption = messages.update(6.5);
    expect(caption?.line).toStrictEqual(stop);
    expect(caption?.speak).toBeFalsy();
    messages.notice(seconds, collision);
    expect(messages.update(seconds)?.speak).toBe(true);
    messages.radio(slow);
    expect(messages.update(2 * seconds - 0.01)?.speak).toBeFalsy();
    messages.radio();
    expect(messages.update(2 * seconds)).toBeUndefined();
  },
);

it('rejects short text cooldowns and voice intervals outside the issue limits', () => {
  for (const override of [
    { odstep_powtorki_s: 9 },
    { odstep_lektora_s: 14 },
    { odstep_lektora_s: 21 },
  ])
    expect(
      balanceSchema.shape.komunikaty.safeParse({ ...balance, ...override })
        .success,
    ).toBe(false);
});

it('does not repeat spoken checkpoint hints or let them bypass the global interval', () => {
  const messages = new RideMessages(balance);
  messages.notice(0, collision);
  expect(messages.update(0)?.speak).toBe(true);
  expect(messages.lesson(2, stop)).toBe(false);
  expect(messages.lesson(22, stop)).toBe(false);
  expect(messages.lesson(22, slow)).toBe(true);
  expect(messages.lesson(42, slow)).toBe(false);
});

it('shows the full first explanation one sentence at a time with a single recording', () => {
  const messages = new RideMessages(balance);
  const line = { id: 'rule', text: 'First. Second!' };
  messages.error('rule', line);
  messages.error('rule', line);
  expect(messages.update(0)).toMatchObject({
    line: { id: line.id, text: 'First.' },
    speak: true,
  });
  expect(messages.update(20)).toMatchObject({
    line: { text: 'Second!' },
    speak: false,
  });
  expect(messages.update(23)).toBeUndefined();
});

it('repeats only text in many mode, with a cooldown from display and no extra voice', () => {
  const messages = new RideMessages(balance);
  messages.setHints('many');
  messages.error('stop', stop, 0);
  expect(messages.update(4)?.speak).toBe(true);
  messages.error('stop', stop, 13.99);
  expect(messages.update(13.99)).toBeUndefined();
  messages.error('stop', stop, 14);
  messages.error('stop', stop, 32);
  expect(messages.update(32)).toMatchObject({
    line: { text: stop.text },
    speak: false,
  });
  expect(messages.update(36)).toBeUndefined();
  expect(messages.lesson(40, stop)).toBe(false);
});

it('removes queued tips at the finish-only setting without losing counts or safety notices', () => {
  const messages = new RideMessages(balance);
  messages.error('stop', stop);
  messages.radio(slow);
  messages.setHints('finish');
  expect(messages.error('stop', stop, 20)).toBe(2);
  messages.radio(slow);
  expect(messages.update(22)).toBeUndefined();
  expect(messages.notice(23, collision)).toBe(true);
  expect(messages.update(23)?.line).toBe(collision);
  messages.setHints('few');
  messages.error('another', slow, 48);
  expect(messages.update(48)?.speak).toBe(true);
});

it('shows each escort arrival even while the original lesson is on screen', () => {
  const messages = new RideMessages(balance);
  messages.error('ZNAK-STOP', stop);
  expect(messages.update(0)?.source).toBe('rule');
  messages.escort('A');
  messages.escort('B');
  expect(messages.update(0.5)).toMatchObject({
    line: { text: 'A' },
    speak: false,
  });
  expect(messages.update(3.5)?.line.text).toBe('B');
  expect(messages.update(6.5)).toBeUndefined();
});
