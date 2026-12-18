import type { MissionDefinition } from '../content/missions';
import type { WorldModel } from '../rules/world/WorldModel';

const poi = 'training-first-aid';
export const aidApproach = 'training-aid-approach';

// Reuse the four choices and the forced event, without starting a campaign
// mission or granting its rewards. Only the location in the 112 call changes.
export function trainingFirstAid(
  world: WorldModel,
  missions: readonly MissionDefinition[],
): MissionDefinition | undefined {
  if (!world.pois.has(poi) || !world.triggers.has(aidApproach)) return;
  const source = missions.find(({ id }) => id === 'WRO-A3-05');
  const event = source?.zdarzenia_wymuszone.find(
    ({ typ }) => typ === 'po_zdarzeniu',
  );
  if (!source || !event) throw new Error('Missing first aid exercise');
  const choices = source.cele.filter((goal) => goal.typ === 'wybor');
  return {
    ...source,
    start: { poi },
    checkpointy: [],
    cele: choices.map((goal) => ({
      ...goal,
      poi,
      odpowiedzi: goal.odpowiedzi.map((answer, index) =>
        goal.regula === 'PP-02' && index === goal.poprawna
          ? 'driving.trainingCall'
          : answer,
      ),
    })),
    zdarzenia_wymuszone: [
      { ...event, przy: aidApproach, komunikat: 'driving.trainingAidHint' },
    ],
  };
}
