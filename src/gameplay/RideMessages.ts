import type { HintLevel } from '../core/progressStore';
import type { VoiceLine } from '../audio/voiceLines';
import type { GameContent } from '../content/schemas';

const sentences = new Intl.Segmenter('pl', { granularity: 'sentence' });

type Message = {
  line: VoiceLine;
  source: 'rule' | 'notice' | 'radio' | 'escort';
  speak?: boolean;
  repeatKey?: string;
};

/** All deadlines use the rule engine's simulation time, in seconds. */
export class RideMessages {
  private readonly occurrences = new Map<string, number>();
  private readonly lessons = new Set<string>();
  private readonly nextNotice = new Map<string, number>();
  private readonly pending: Message[] = [];
  private current?: Message;
  private until = 0;
  private nextVoice = 0;

  private hints: HintLevel = 'few';

  constructor(private readonly balance: GameContent['balans']['komunikaty']) {}

  setHints(level: HintLevel = 'few') {
    this.hints = level;
    if (level !== 'finish') return;
    this.radio();
    if (this.current?.source === 'rule') this.current = undefined;
    for (let i = this.pending.length - 1; i >= 0; i--)
      if (this.pending[i]!.source === 'rule') this.pending.splice(i, 1);
  }

  reset() {
    this.occurrences.clear();
    this.nextNotice.clear();
    this.lessons.clear();
    this.pending.length = 0;
    this.current = undefined;
    this.nextVoice = 0;
  }

  error(ruleId: string, line: VoiceLine, at = 0) {
    const count = (this.occurrences.get(ruleId) ?? 0) + 1;
    this.occurrences.set(ruleId, count);
    if (this.hints === 'finish') return count;
    if (count === 1) {
      this.lessons.add(line.id);
      // One sentence per caption. Only the first has a voice recording.
      for (const { index, segment } of sentences.segment(line.text))
        this.pending.push({
          source: 'rule',
          line: { id: index === 0 ? line.id : '', text: segment.trim() },
          repeatKey: index === 0 ? line.text : undefined,
        });
      this.nextNotice.set(line.text, Infinity);
    } else if (
      this.hints === 'many' &&
      at >= (this.nextNotice.get(line.text) ?? 0)
    ) {
      const first = sentences.segment(line.text).containing(0);
      if (first) {
        this.pending.push({
          source: 'rule',
          line: { id: '', text: first.segment.trim() },
          repeatKey: line.text,
        });
        this.nextNotice.set(line.text, Infinity);
      }
    }
    return count;
  }

  escort(text: string) {
    // Each arrival counts, even when the same rule recurs within the notice cooldown.
    if (this.current?.source !== 'escort') this.current = undefined;
    const index = this.pending.findIndex((item) => item.source !== 'escort');
    this.pending.splice(index < 0 ? this.pending.length : index, 0, {
      source: 'escort',
      line: { id: '', text },
    });
  }

  notice(at: number, line: VoiceLine) {
    if (at < (this.nextNotice.get(line.text) ?? 0)) return false;
    this.nextNotice.set(line.text, Infinity);
    this.pending.push({ source: 'notice', line });
    return true;
  }

  radio(line?: VoiceLine) {
    const index = this.pending.findIndex((item) => item.source === 'radio');
    if (index >= 0) this.pending.splice(index, 1);
    if (this.current?.source === 'radio') this.current = undefined;
    if (line && this.hints !== 'finish')
      this.pending.push({ source: 'radio', line });
  }

  // Hints at a checkpoint or failure share the ride's voice budget.
  lesson(at: number, line: VoiceLine) {
    if (this.lessons.has(line.id)) return false;
    this.lessons.add(line.id);
    return this.claimVoice(at);
  }

  private claimVoice(at: number) {
    if (at < this.nextVoice) return false;
    this.nextVoice = at + this.balance.odstep_lektora_s;
    return true;
  }

  update(at: number) {
    if (this.current && at < this.until) return this.current;
    const next = (this.current = this.pending.shift());
    if (!next) return;
    this.until = at + (next.source === 'radio' ? 6.5 : 3);
    const key = next.source === 'notice' ? next.line.text : next.repeatKey;
    if (key) this.nextNotice.set(key, at + this.balance.odstep_powtorki_s);
    // Never read a stale hint after the text has left the strip.
    next.speak = Boolean(next.line.id) && this.claimVoice(at);
    return next;
  }
}
