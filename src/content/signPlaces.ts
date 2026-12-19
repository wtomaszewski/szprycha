const alleySuffix = '/aleja';

/** Album hint place for a board in the Aleja znaków on the given map. */
export function alleyPlace(map: string) {
  return `${map}${alleySuffix}`;
}

/** The map of an album hint place and whether it is an Aleja znaków board. */
export function placeMap(place: string) {
  const alley = place.endsWith(alleySuffix);
  return {
    map: alley ? place.slice(0, -alleySuffix.length) : place,
    alley,
  };
}
