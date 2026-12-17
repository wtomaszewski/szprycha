import type { Verdict } from '../../rules/types.ts';
import { orderSeed } from '../procedural/seed.ts';

export const garageRules = {
  helmet: 'KASK-01',
  brake: 'WYP-01',
  bell: 'WYP-02',
  reflector: 'WYP-03',
  tires: 'KONTROLA-01',
  chain: 'KONTROLA-01',
  saddle: 'KONTROLA-01',
} as const;
export type Part = keyof typeof garageRules;
export const parts = Object.keys(garageRules) as Part[];
export type Action = 'repair' | 'leave' | 'triangle';

export class Inspection {
  private readonly faults = new Set<Part>();
  private readonly checked = new Set<Part>();

  constructor(seed: number, tutorial = false, focus?: string) {
    // The tutorial always demonstrates both safety-critical failures.
    const draw = (pool: Part[], count: number) => {
      const ranked = pool.map((part) => ({
        part,
        rank: orderSeed(`${seed}/${part}`),
      }));
      for (const { part } of ranked
        .sort((a, b) => a.rank - b.rank)
        .slice(0, count))
        this.faults.add(part);
    };
    if (tutorial) {
      this.faults.add('helmet');
      this.faults.add('brake');
      draw(['bell', 'reflector'], 1);
    } else {
      const equipment: Part[] = ['helmet', 'brake', 'bell', 'reflector'];
      const required = equipment.find((part) => garageRules[part] === focus);
      if (required) this.faults.add(required);
      draw(
        equipment.filter((part) => part !== required),
        2 - this.faults.size,
      );
    }
    draw(['tires', 'chain', 'saddle'], 1 + (seed & 1));
  }

  status(part: Part) {
    return this.checked.has(part)
      ? 'checked'
      : this.faults.has(part)
        ? 'fault'
        : 'ok';
  }

  get remaining() {
    return parts.length - this.checked.size;
  }

  private verdict(
    part: Part,
    kind: Verdict['kind'],
    action: Action | 'depart',
  ) {
    const ruleId = garageRules[part];
    return {
      ruleId,
      kind,
      at: 0,
      pos: { x: 0, y: 0 },
      evidence: { part, action, faulty: this.faults.has(part) },
      feedbackKey: `przepisy.${ruleId}.feedback`,
    } satisfies Verdict;
  }

  inspect(part: Part, action: Action) {
    if (this.checked.has(part)) return;
    if (action !== (this.faults.has(part) ? 'repair' : 'leave'))
      return this.verdict(part, 'minor', action);
    const result = this.verdict(part, 'good', action);
    this.faults.delete(part);
    this.checked.add(part);
    return result;
  }

  departureError() {
    const missing = parts.find(
      (part) => this.faults.has(part) && garageRules[part] !== 'KONTROLA-01',
    );
    if (missing) return this.verdict(missing, 'major', 'depart');
    const skipped = parts.find((part) => !this.checked.has(part));
    if (skipped) return this.verdict(skipped, 'minor', 'depart');
  }
}
