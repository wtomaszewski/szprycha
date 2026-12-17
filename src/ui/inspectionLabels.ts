import { ui } from '../core/presentation';
import {
  parts,
  type Inspection,
  type Part,
} from '../gameplay/garage/Inspection';

// Inspection clears a fault as soon as the repair succeeds. Keep the distinction
// between a repair and a check for the lifetime of this dialog only.
export function inspectionLabels(inspection: Inspection) {
  const faults = new Set(
    parts.filter((part) => inspection.status(part) === 'fault'),
  );
  return (part: Part) => {
    const labels = ui.garage;
    const text = labels.parts[part];
    const state = inspection.status(part);
    let detail = text.ok;
    if (state === 'fault') detail = `${labels.fault} · ${text.fault}`;
    if (state === 'checked')
      detail = faults.has(part) ? labels.repaired : labels.checked;
    return [parts.indexOf(part) + 1, text.name, detail].join(' · ');
  };
}
