import type { tiledMap } from './tiled-map.ts';
import { viaductParts } from '../src/render/viaductArt.ts';

/**
 * Wrocław viaducts (#336, docs/05 §4–§5). Each deck is a `map_decorations`
 * object hanging two floors over the street, so traffic and riders pass under
 * it. Only the pillars and the bypass embankment are solid `blocks`, all on
 * grass clear of roads, lanes, paths, sidewalks and crossings.
 */
export function wroclawViaducts({
  rect,
}: Pick<ReturnType<typeof tiledMap>, 'rect'>) {
  const deck = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    kind: 'rail' | 'road',
  ) =>
    rect(id, x, y, w, h, {
      kind: 'viaduct',
      deck: kind,
      elevation: 2,
      floors: 3,
    });
  const pillar = (id: string, x: number, y: number, w: number, h: number) =>
    rect(id, x, y, w, h, {
      height: 2,
      roof: 'stone',
      wall: 'viaduct',
      landmarkId: viaductParts.pillar,
    });
  const embankment = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    floors: number,
  ) =>
    rect(id, x, y, w, h, {
      height: floors,
      roof: 'stone',
      wall: 'embankment',
      landmarkId: viaductParts.embankment,
    });

  // §4 Południe: the railway leaves the east end of the main station's
  // platforms and crosses the street north of the Dworzec junction.
  const railY = 2512;
  const rail = deck('wiadukt-kolejowy-dworzec', 3904, railY, 928, 48, 'rail');
  const railPillars = [3936, 4128, 4320, 4448, 4752, 4800].map((x, i) =>
    pillar(`wiadukt-kolejowy-filar-${i + 1}`, x, railY + 4, 16, 40),
  );

  // §5 Zachód: the bypass south of the B-9 slip road runs on an embankment
  // and bridges the western avenue; the eastern ramp steps down to the field.
  const bypassY = 3296;
  const bypass = deck('wiadukt-obwodnicy', 816, bypassY, 288, 64, 'road');
  const bypassPillars = [852, 1052].map((x, i) =>
    pillar(`wiadukt-obwodnicy-filar-${i + 1}`, x, bypassY + 8, 16, 48),
  );
  const embankments = [
    embankment('nasyp-obwodnicy-zachod', 0, bypassY, 832, 64, 3),
    embankment('nasyp-obwodnicy-wschod', 1088, bypassY, 320, 64, 3),
    embankment('nasyp-obwodnicy-zjazd-1', 1408, bypassY, 112, 64, 2),
    embankment('nasyp-obwodnicy-zjazd-2', 1520, bypassY, 96, 64, 1),
  ];

  return {
    decks: [rail, bypass],
    blocks: [...railPillars, ...bypassPillars, ...embankments],
  };
}
