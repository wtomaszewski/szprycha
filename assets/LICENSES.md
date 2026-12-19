# Pochodzenie i licencje zasobów

## Zasoby zewnętrzne

| Plik                                            | Źródło                                                | Autor                                                | Licencja                                                  | Data pozyskania | URL                                                                |
| ----------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------- | --------------- | ------------------------------------------------------------------ |
| `fonts/press-start-2p/PressStart2P-Regular.ttf` | Google Fonts                                          | The Press Start 2P Project Authors (cody@zone38.net) | SIL Open Font License 1.1, `fonts/press-start-2p/OFL.txt` | 2026-11-23      | <https://github.com/google/fonts/tree/main/ofl/pressstart2p>       |
| `fonts/press-start-2p/*.woff2`                  | `@fontsource/press-start-2p@5.2.7`, latin i latin-ext | The Press Start 2P Project Authors                   | SIL Open Font License 1.1, `fonts/press-start-2p/OFL.txt` | 2026-11-23      | <https://www.npmjs.com/package/@fontsource/press-start-2p/v/5.2.7> |
| `fonts/vt323/VT323-Regular.ttf`                 | Google Fonts                                          | The VT323 Project Authors (peter.hull@oikoi.com)     | SIL Open Font License 1.1, `fonts/vt323/OFL.txt`          | 2026-11-23      | <https://github.com/google/fonts/tree/main/ofl/vt323>              |
| `fonts/vt323/*.woff2`                           | `@fontsource/vt323@5.2.7`, latin i latin-ext          | The VT323 Project Authors                            | SIL Open Font License 1.1, `fonts/vt323/OFL.txt`          | 2026-11-23      | <https://www.npmjs.com/package/@fontsource/vt323/v/5.2.7>          |

Gra używa lokalnych kopii fontów WOFF2, dołączonych do pamięci podręcznej PWA. Pliki TTF służą do walidacji glifów oraz generowania grafiki sklepowej. W `licenses/` są teksty dołączane do not o kodzie zewnętrznym. Plik `Apache-2.0.txt` pochodzi z Apache Software Foundation, a `phaser-3.90.0.txt` zawiera noty komponentów osadzonych w Phaserze i odnośniki do pochodzenia wymagającego weryfikacji. [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0)

### Nagrania lektora (`voice/pl/`)

| Pliki                                            | Dostawca i plan                                                                    | Głos                                                                                         | Data pozyskania | Warunki                                                                                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `voice/pl/*.ogg`, `voice/pl/*.m4a` (636 kwestii) | Microsoft Azure AI Speech, neuronowa synteza mowy, plan S0 (płatny), konto wydawcy | `pl-PL-ZofiaNeural`, standardowy głos z biblioteki Azure, bez klonowania głosu realnej osoby | 2026-11-24      | [Microsoft Product Terms — Azure](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/all), stan na 2026-11-24 |

Teksty kwestii są autorskie (`content/`, `i18n/pl.json`). Audio wygenerował lokalnie `tools/voice/render.ts`, a FFmpeg zakodował je do Opus/OGG i AAC/M4A. Klucz API nie trafia do repozytorium. Potwierdzenie wydawcy dotyczące komercyjnej dystrybucji offline (web, Google Play, App Store), treści dla dzieci i praw do nagrań po zakończeniu subskrypcji jest w [#7](https://github.com/wtomaszewski/szprycha/issues/7).

## Zasoby własne projektu

W M22 (#282) komunikaty i powtórki korzystają z własnego portretu Turbo w pozie „worried” (`src/render/portraitArt.ts`) oraz klatek jazdy i prowadzenia roweru (`src/render/riderGenerator.ts`). Generator projektu tworzy też arkusz aut `traffic-car.png`. Scena `src/render/RivalArt.ts` pokazuje kolejkę aut ze światłami hamowania, barwi rowerzystę i dodaje imię. Bez logotypów i oznaczeń służb.

| Pliki i elementy                                                                        | Kod źródłowy                                                                                                                                                                             |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Zdarzenia M14 w `generated/street-events.png` oraz zrzuty `docs/screenshots/220-*`      | Własna grafika z `tools/street-art.ts` i `tools/gen-placeholders.ts`. Zrzuty z lokalnej gry w Chromium.                                                                                  |
| Symbole faz sygnalizacji i strzałki S-2 (#221)                                          | Własna grafika pikselowa generowana z prostokątów w `tools/signal-symbols.ts` dla obu widoków.                                                                                           |
| Kierownica, osprzęt, tekstury ulic i elewacji, sprite’y ruchu i drzew (#191, #202)      | Autorskie rysunki generowane przez `src/render/handlebar/art.ts` i `Streets.ts` oraz ilustracje z `tools/sign-art.ts`. Bez marek i zasobów z innych gier.                                |
| Paleta i manifest, kafelki, dachy, ściany, detale dachów i rekwizyty w `generated/`     | `palette.hex`, `manifest.json`, `tools/gen-placeholders.ts`, `tools/city-art.ts`                                                                                                         |
| Portrety w `generated/portraits/`                                                       | `src/render/portraitArt.ts`, `tools/portrait-art.ts`, `tools/gen-placeholders.ts`                                                                                                        |
| Kraul, upadek i rower na brzegu w `generated/rider-water.png`                           | `tools/sprite-art.ts`, `tools/gen-placeholders.ts`. Plusk i parskanie generuje `src/audio/effects.ts`.                                                                                   |
| Autokar przy Zoo (#288)                                                                 | Własny sprite autobusu z `tools/sprite-art.ts`, światła rysowane kodem, sygnał z `src/audio/effects.ts`. Zrzut `docs/screenshots/288-autokar.png` z Playwright.                          |
| Złoty dzwonek (#274)                                                                    | Własna synteza w `src/audio/effects.ts` i generator ikony w `src/render/workshopArt.ts`. Zrzuty `docs/screenshots/274-*.png` z Playwright.                                               |
| Kuba w WRO-A2-06 (#286)                                                                 | Własny atlas `generated/rider.png` z `src/render/riderGenerator.ts`, strój bez logo i napisów. Zrzuty Playwright `docs/screenshots/286-*.png`.                                           |
| Garaż (#240) — rower, rowerzysta i usterki                                              | Własny generator `src/render/workshopArt.ts` z paletą i wzorami M15. Portret Kazika z gry. Zrzuty `docs/screenshots/240-*.png` z Playwright.                                             |
| Warsztat (#236) — naklejki, ślady opon i awatary                                        | Własne generatory `src/render/decals.ts`, `TireTrail.ts`, `workshopArt.ts` i `portraitArt.ts`. Zrzuty z gry w `docs/screenshots/236-*` wykonane w Playwright.                            |
| Warsztat (#232) — kolory ramy, wzory kasku, kierownica i dzwonki                        | Własne generatory `src/render/riderGenerator.ts`, `src/render/handlebar/art.ts` i synteza `src/audio/effects.ts`. Bez próbek zewnętrznych.                                               |
| Hulajnoga elektryczna AI w `generated/traffic-escooter.png` i widoku z kierownicy       | Autorskie grafiki z palety projektu. `tools/sprite-art.ts`, `tools/gen-placeholders.ts` i `src/render/handlebar/art.ts`.                                                                 |
| Rower, oświetlenie roweru, piesi i pojazdy w `generated/`                               | `tools/sprite-art.ts`, `tools/gen-placeholders.ts`                                                                                                                                       |
| Stożki świateł, poświaty, opady, wiatr i gradient mgły w `generated/city-effects.png`   | `tools/effect-art.ts`, `tools/gen-placeholders.ts`                                                                                                                                       |
| Przyciemnienie mapy, kałuże, plamy gołoledzi, nakładka kamizelki i tylnego odblasku     | `src/render/NightLighting.ts`, `src/render/CityAtmosphere.ts`, `tools/sprite-art.ts`. Autorskie efekty proceduralne.                                                                     |
| Ilustracje Albumu i quizu w `generated/signs/`                                          | `tools/sign-art.ts`. Własne rysunki oparte na wzorach z załącznika nr 2 do rozporządzenia o szczegółowych warunkach technicznych dla znaków i sygnałów drogowych (Dz.U. 2019 poz. 2311). |
| Ikony PWA, ikona Apple i ekrany startowe w `dist/pwa/`                                  | `tools/app-icons.ts`. Autorska grafika koła i szprych w palecie projektu, generowana lokalnie podczas budowania.                                                                         |
| Ikony HUD (m.in. dłoń, oko, ustąp, STOP) i rzadkie naklejki w `generated/ui-icons.png`  | `tools/ui-art.ts`, `tools/gen-placeholders.ts`                                                                                                                                           |
| Oprawa menu i mapa wyboru miasta                                                        | `src/scenes/MainMenu.ts`, `src/scenes/CityPicker.ts`                                                                                                                                     |
| Figurki M19 i znacznik (16 i 64 px), zrzuty `docs/screenshots/249-*`                    | `tools/collection-art.ts` → `generated/collections-16.png`, `generated/collections-64.png`. Własne wzory syrenki i krasnali bez odwzorowania rzeźb.                                      |
| Sylwetki budynków, dekoracje, oznakowanie drogowe, figurki krasnali i wyposażenie placu | `src/render/`, generatory map w `tools/`                                                                                                                                                 |
| Reguły, pytania, dialogi i teksty interfejsu                                            | `content/`, `i18n/`. Przepisy opisane własnymi słowami. Źródła aktów prawnych w `docs/zrodla_i_stan_prawny.md`.                                                                          |
| Efekty dźwiękowe, także dzwonki i neutralna syrena                                      | `src/audio/effects.ts`. Własny generator przebiegów, obwiedni i szumu z ustalonym ziarnem. Próbki powstają w pamięci podczas gry.                                                        |
| Radio Szprycha FM 2.0 i próbki odsłuchowe                                               | `src/audio/radio/`, `tools/radio/generate.ts` i `src/audio/Radio.ts`. Własna synteza muzyki i dżingli (`generated/radio/*.mp3`) oraz próbek OGG. Bez zewnętrznych sampli i plików MIDI.  |
| Teksty lektora i porady Dzwonek Talk                                                    | `voice/manifest.json`, `content/`, `i18n/pl.json`. Własne teksty gry.                                                                                                                    |

Skróty M21a we Wrocławiu (#275) powstają w `tools/gen-wroclaw-map.ts` i `tools/wroclaw-scenery.ts` z własnych kafelków, brył i znaków gry. Zrzuty `docs/screenshots/275-*.png` pochodzą z lokalnej gry uruchomionej w Chromium przez Playwright.

Naklejka Sezonu `generated/season-crown.png` powstaje w `tools/ui-art.ts` i `tools/gen-placeholders.ts`. Podobnie jak zrzuty `docs/screenshots/234-*.png` z lokalnej gry w Playwright jest zasobem własnym na licencji projektu.

Sylwetka Giewontu w `generated/giewont.png` pochodzi z `tools/zakopane-art.ts` i `tools/gen-placeholders.ts`. Drewniane wille, mostki i mur oporowy Zakopanego generują `tools/gen-zakopane-map.ts`, `tools/zakopane-scenery.ts`, `src/render/BlockArt.ts` i `src/render/MapDecorations.ts`. Zrzuty `docs/screenshots/141-*` pochodzą z lokalnej gry uruchomionej przez Playwright. Wszystkie te elementy są zasobami własnymi na warunkach licencji projektu.

Obwarzanki, bursztyny, szyszki, rogale, szpulki i drewniane świerki rysuje `src/render/CityCollectibles.ts` z autorskich masek pikselowych. Zrzuty kampanii z #106 i ujęcia `docs/screenshots/audyt/{przed,po}/181-*.png` pochodzą z lokalnej gry uruchomionej przez Playwright (`tests/visual/art-audit.spec.ts`). Grafika i zrzuty są zasobami własnymi na warunkach licencji projektu.

W #109 generator `src/render/LandmarkArt.ts` rysuje Stadion Narodowy, odbicie Pałacu na Wodzie, dach i przeszklenia Afrykarium, pergolę Hali Stulecia oraz rabaty. Dekoracje korzystają też z istniejącego arkusza `generated/props.png` i rozmieszczenia z `tools/gen-warsaw-map.ts` oraz `tools/wroclaw-scenery.ts`. To autorskie rysunki projektu bez logotypów, zdjęć i plików zewnętrznych. Zrzuty `docs/screenshots/109/` pochodzą z lokalnej gry uruchomionej przez Playwright.

Listy w `content/zleceniodawcy.yaml` są autorskie. Gra komponuje portrety i sprite’y fikcyjnych klientów przy użyciu `src/render/portraitArt.ts` i `src/render/dailyClientArt.ts`. Galerię tworzy `tools/client-gallery.ts`. Pozostałe zrzuty `docs/screenshots/103-*` pochodzą z lokalnej gry.

Listy słów w `content/nicki.json` są autorskie. Strefa Rodzica korzysta z istniejących kolorów kasku i lokalnego fontu. Zrzuty `docs/screenshots/80-*.png` wygenerował Playwright z działającej gry.

Wytwory projektu podlegają [LICENSE](../LICENSE). W bieżącej wersji gra nie dystrybuuje nagrań, sampli ani muzyki z zewnętrznych bibliotek.

Serwer M10b korzysta z istniejących list nicków i identyfikatorów awatarów. Licencje kodu i środowiska serwera opisano w [docs/LICENCJE.md](../docs/LICENCJE.md#serwer-rankingów).

Ekran rankingów M10c używa klatek rowerzysty z istniejącego generatora i lokalnego fontu. Zrzuty `docs/screenshots/82-*.png` pochodzą z testu Playwright z lokalnym serwerem.

Panel nauczyciela M10d używa systemowego fontu przeglądarki. Zrzuty `docs/screenshots/83-*.png` wygenerował Playwright z lokalnym serwerem i danymi testowymi.

Zrzuty sklepowe w `store/` i podglądy `docs/screenshots/90-*` pochodzą z lokalnego buildu gry w Playwright. Grafika promocyjna korzysta ze zrzutu gry, ikony z `tools/app-icons.ts` oraz lokalnych fontów OFL 1.1. Istniejące grafiki sprzed #133 zachowują wygląd Pixelify Sans, a generator używa lokalnych Press Start 2P i VT323. Ikona sklepowa powstaje z tego samego generatora M9.

W zestawie #258 `npm run store:assets` tworzy 44 kadry gry, w tym przegląd w Garażu i album z licznikami kolekcji. Rower, postać, portret Pana Kazika, ilustracje i zdjęcia znaków pochodzą z gry. Grafika promocyjna wykorzystuje aktualny kadr nocny. Zestaw korzysta z lokalnych fontów Press Start 2P i VT323 na SIL OFL 1.1. Bez nowych zasobów zewnętrznych.

W zestawie #262 `npm run store:assets` ponownie generuje kadry z lokalnej gry po zmianie nagłówków Albumu Znaków i Mapy Umiejętności na VT323 (#261). Kadr kolekcji w App Store wykorzystuje zagadkę Q025, ilustrację znaku C-13, portret Sierżant Oli i ciekawostkę przy figurce `syrenka-3` z gry. Fonty i ich licencje pozostają bez zmian. Nie dodano zewnętrznych zasobów.

## Kontrola M11–M16 · 17.12.2026 · #242

Uzupełnienie rejestru zasobów własnych na [licencji projektu](../LICENSE) dla `fb28c42`.

| Element                                                             | Generator i źródło                                                                                                     |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Dorożka z koniem, gołąb, paw, ekipa robót, zapory i tymczasowy znak | `tools/street-art.ts` i `tools/gen-placeholders.ts` → `generated/street-events.png`                                    |
| Piktogramy podpowiedzi i naklejki wyzwań dziennych i tygodniowych   | `tools/ui-art.ts` → `generated/ui-icons.png`. Osobno korona Sezonu → `generated/season-crown.png`                      |
| Symbole faz na światłach i strzałki                                 | `tools/signal-symbols.ts`, `src/render/TrafficSignalArt.ts` i `src/render/handlebar/art.ts`                            |
| Minimapa, grot, cel, punkt objazdu i linia trasy                    | `src/ui/Minimap.ts` i `src/gameplay/minimap.ts` tworzą geometrię SVG z mapy Tiled                                      |
| Podgląd Warsztatu, portrety Pana Kazika i DJ-a Dzwonka              | `src/render/workshopArt.ts`, `tools/portrait-art.ts` i `src/render/portraitArt.ts` → portrety w `generated/portraits/` |
| Zrzuty `docs/screenshots/242/`                                      | Lokalny Chromium, scenariusz wyboru profilu w `tests/e2e/accessibility.spec.ts`                                        |

Wszystkie 47 plików PNG z manifestu odtworzono lokalnie z identycznym wynikiem bajt po bajcie. W zmianach względem `535e26a` nie znaleziono pobranych grafik, logotypów ani oznaczeń firm lub instytucji. Opis arkusza pojazdów w manifeście wskazuje typy pojazdów. Na rysunkach nie ma napisów. Fonty i nagrania zewnętrzne pozostały bez zmian. Zakupy naklejek, śladów opon i portretów M15b są do sprawdzenia po scaleniu #238.

## Audyt oznaczeń w #63

Przejrzano arkusze PNG i font w `assets/`, procedury rysowania w `src/render/`, generatory i definicje scenerii w `tools/` oraz warstwę tekstową w `content/` i `i18n/`.

- Oznaczenie „M” przy Pałacu Kultury zastąpił piktogram schodów na turkusowej tablicy. Lokalne identyfikatory mapy opisują miejsce.
- Pojazdy służb rozróżniają sylwetki, kolory i belki świetlne. Tramwaje mają uproszczone malowania miejskie. Generatory nie rysują na tych pojazdach logotypów, herbów ani nazw przewoźników.
- Scenerie używają nazw miejsc i własnych brył budynków. Portrety oraz krasnale są fikcyjnymi projektami. W treści gry użyto nazw pospolitych takich jak „policjant” i opisów funkcji pojazdów. Odniesienia do stylistyki innych gier występują w dokumentacji roboczej.
- Do przeglądu przed wydaniem pozostały m.in. nazwy i wizerunki miejsc oraz podobieństwo malowań taboru. Lista jest w [NOTES_FOR_HUMAN.md](../NOTES_FOR_HUMAN.md).

## M20a — Warszawa (#266)

Autorskie grafiki pawia i kibiców w neutralnych szalikach pochodzą z generatora `tools/street-art.ts`. W arkuszu `generated/street-events.png` wykorzystano ponownie pawia z M14 i dodano grupę kibiców bez herbów ani napisów. Zrzuty `docs/screenshots/266-*.png` pochodzą z lokalnej gry w Chromium.

## M20b — Warszawa (#267)

Zrzuty `docs/screenshots/267-*.png` pochodzą z lokalnej gry w Chromium. Trasy korzystają z własnych grafik gry. Wejście na stację oznaczają schody, a planetarium ma srebrną kopułę bez nazwy i logotypu.

## M21b — Wieś i las oraz Łódź (#278)

Zrzut `docs/screenshots/278-kontrola-swiatel.png` pochodzi z lokalnego buildu gry w Chromium. Test Playwright `tests/e2e/wies.spec.ts` pokazuje komunikat przy starcie `WIE-B-03`.

## M24b — skróty w Łodzi, Poznaniu, Zakopanem i na Wsi (#294)

Generatory `tools/gen-{lodz,poznan,zakopane,wies}-map.ts` tworzą dojazdy, przejścia i pary znaków B-1 w odpowiadających im plikach `maps/*.tmj`. Oficyna, skwer i willa korzystają z własnych grafik budynków, drzew, ławek i latarni w generatorach scenerii. Nawierzchnie i znaki pochodzą z gry. Zrzuty `docs/screenshots/294/oficyna.png` i `docs/screenshots/294/lesniczowka.png` wykonano lokalnie w Chromium za pomocą Playwright.

## Audyt dostępności po M21–M23 (#290)

Zrzuty w `docs/screenshots/290/` wykonano lokalnie w Chromium za pomocą Playwright. Pokazują istniejące grafiki gry i lokalne fonty w podglądzie nocy oraz na ekranie wyników.

## M24a — skróty w Warszawie i Krakowie (#292)

Przejścia i znaki B-1 w `maps/warszawa.tmj` i `maps/krakow.tmj` powstały w generatorach `tools/gen-warsaw-map.ts` i `tools/gen-krakow-map.ts` z własnych kafelków i znaków gry. Zrzuty w `docs/screenshots/292/` wykonano lokalnie w Chromium za pomocą Playwright podczas misji WAW-A2-01 i KRA-A2-01.

## M24c — skróty we Wrocławiu i widoczność B-1 (#296)

Przejścia, znaki, zabudowa i punkty startowe w `maps/wroclaw.tmj` powstają w `tools/gen-wroclaw-map.ts`, `tools/wroclaw-scenery.ts` i `tools/wroclaw-missions.ts`. W Łodzi, Poznaniu i Zakopanem poprawiono kadr startowy w `tools/{lodz,poznan,zakopane}-scenery.ts` oraz nawierzchnie w `tools/gen-{lodz,zakopane}-map.ts`. Wszystkie mapy korzystają z własnych kafelków, brył i znaków gry. Zrzuty w `docs/screenshots/296/` wykonano lokalnie w Chromium przez Playwright.

## M25a — mini-rondo w Miasteczku (#298)

Mapa z generatora `tools/gen-training-map.ts` korzysta z własnych kafelków, znaków i obiektów gry. Zrzuty `docs/screenshots/298/rondo.png` oraz `docs/screenshots/298/kierownica.png` pochodzą z lokalnej gry w Chromium uruchomionej przez Playwright.

## M25b — Miasteczko Ruchu (#303)

Generator `tools/gen-training-map.ts` wykorzystuje istniejące kafelki, znaki i grafiki gry. Scenka używa portretu Sierżant Oli i pytań z WRO-A3-05. Zrzuty obu widoków w `docs/screenshots/303/` wykonano lokalnie w Chromium za pomocą Playwright.

## Wygląd postaci i Garaż (#306)

Rękawy w widoku z kierownicy rysuje lokalnie `src/render/handlebar/art.ts` z palety `riderPaint` w `src/render/riderGenerator.ts`. Zrzuty w `docs/screenshots/306/` wykonano w lokalnej grze w Chromium przez Playwright. Podgląd postaci i plansza Garażu korzystają z własnej grafiki z `src/render/workshopArt.ts`.

## Audyt po M25 (#309)

Jasne obramowanie przekreślenia D-41 w `src/render/TrainingRoad.ts` i `src/render/handlebar/art.ts` oraz piktogram roweru T-22 w widoku z kierownicy powstają z własnych figur geometrycznych i palety gry. Zrzuty w `docs/screenshots/309/` wykonano lokalnie w Chromium za pomocą Playwright. Korzystają wyłącznie z zasobów gry.

## Komentarz DJ-a po misjach (#305)

Komentarz używa istniejącego portretu `assets/generated/portraits/dj_dzwonek.png` z generatora. Teksty kwestii napisano w projekcie. Zrzuty w `docs/screenshots/305/` wykonano lokalnie w Chromium za pomocą Playwright. Nie dodano zasobów z zewnątrz ani zależności.

## Komplet Albumu Znaków (#311)

`tools/sign-art.ts` rysuje ilustracje 64×64 wszystkich 55 znaków z `content/znaki.yaml` w `generated/signs/`. Kształty, kolory i piktogramy powstają z własnych figur geometrycznych w palecie `assets/palette.hex`, wzorowanych na opisie znaków w rozporządzeniu (Dz.U. 2019 poz. 2311). Nie kopiowano grafik rozporządzenia ani plików z sieci. Napisy (STOP, STREFA, DROGA WEWNĘTRZNA, NIE DOTYCZY, 30) składa własny pikselowy krój 3×5 (Ę 3×6) z tego samego pliku. Zielona strzałka S-2 korzysta teraz z koloru palety. Arkusz kontaktowy `docs/screenshots/311/znaki.png` tworzy `npm run signs:sheet`, a zrzut `docs/screenshots/311/album.png` wykonano lokalnie w Chromium za pomocą Playwright. Podpowiedzi Albumu (`src/content/signLocations.json`) wylicza `npm run signs:locations` z map gry. Sylwetki nieznalezionych znaków to te same ilustracje z filtrem CSS. Bez nowych zależności.

## M26b — Aleja znaków w Miasteczku (#314)

Plansze Alei znaków rysuje `src/render/ExhibitBoards.ts` w kodzie gry: ciemny obrys, szeroką ramę w barwie drewna, papierowe okno, ciemny pas z kodem i nóżki, wszystko w kolorach z `assets/palette.hex`. Kody i napis tablic nagłówkowych („Aleja znaków” z `i18n/pl.json`) składa własny pikselowy krój z `src/render/pixelFont.ts`. W oknie planszy jest istniejąca ilustracja z `assets/generated/signs/` (M26a, #311), pomniejszona w grze do 16×13 pikseli, z kolorami przyciąganymi z powrotem do barw tej ilustracji. Nie dodano nowych plików graficznych, plików z sieci ani zależności. Rozmieszczenie plansz zapisuje generator `tools/gen-training-map.ts` w warstwie `exhibits` mapy `maps/miasteczko.tmj`. Zrzut `docs/screenshots/314/aleja.png` wykonano lokalnie w Chromium za pomocą Playwright, a `docs/screenshots/314/plansza.png` to jego powiększony wycinek.

## Wiadukty we Wrocławiu (#336)

Wiadukt kolejowy, wiadukt obwodnicy, filary i nasyp rysuje w kodzie gry `src/render/viaductArt.ts` (widok z góry, przez `src/render/BlockArt.ts`) oraz `src/render/handlebar/art.ts` i `src/render/handlebar/Streets.ts` (widok z kierownicy), w kolorach z `assets/palette.hex`. To goły beton, tłuczeń, podkłady, szyny, bariery i trawa, bez napisów, logotypów, barw ani oznaczeń przewoźników czy zarządcy kolei. Rozmieszczenie zapisuje `tools/wroclaw-viaducts.ts`: pomosty w warstwie `map_decorations`, filary i nasyp w warstwie `blocks`. Bez plików z sieci i nowych zależności. Zrzuty w `docs/screenshots/336/` wykonano lokalnie w Chromium za pomocą Playwright.

## Latarnik na Ostrowie Tumskim (#336)

Latarnika rysuje w kodzie gry `src/render/Lamplighter.ts` (widok z góry) oraz `src/render/handlebar/lamplighterArt.ts` (widok z kierownicy). To granatowy płaszcz, czapka z daszkiem i tyczka z płomykiem, w kolorach z `assets/palette.hex`. Poświata płomyka to istniejąca klatka `lamp` z `assets/generated/city-effects.png`. Trasę zapisuje `tools/wroclaw-scenery.ts` w warstwie `map_decorations`. Bez logotypów, nazw firm, plików z sieci i nowych zależności. Zrzuty w `docs/screenshots/336/` wykonano lokalnie w Chromium za pomocą Playwright.

## Audyt po M26 (#317)

Plansze Alei znaków rysuje teraz wspólny moduł `src/render/exhibitBoardArt.ts`, z którego korzystają `src/render/ExhibitBoards.ts` (widok z góry) i `src/render/handlebar/HandlebarCamera.ts` (widok z kierownicy). Pas z kodem ma barwę `#1a1c2c`, a kod `#f4f4f4`. Napis tablic nagłówkowych ma barwę `#1a1c2c`. Wszystkie te kolory pochodzą z `assets/palette.hex`. W widoku z kierownicy plansza ma dłuższe nóżki z tego samego rysunku. Sylwetki w Albumie to nadal ilustracje z `assets/generated/signs/` z filtrem CSS. Zrzuty w `docs/screenshots/317/` wykonano lokalnie w Chromium za pomocą Playwright. Bez nowych plików graficznych, plików z sieci i zależności.

## Plac zabaw na Pradze i scena na Wyspie Słodowej (#335)

Plac zabaw, scenę plenerową i grupki młodzieży rysuje w kodzie gry `src/render/ParkArt.ts` (widok z góry) oraz `src/render/handlebar/art.ts` (widok z kierownicy), w kolorach z `assets/palette.hex` i odcieniach używanych już przez rabaty i kładki z `src/render/LandmarkArt.ts` i `src/render/MapDecorations.ts`. Rozmieszczenie zapisują `tools/gen-warsaw-map.ts` i `tools/wroclaw-scenery.ts` w warstwie `map_decorations`. Bez logotypów, nazw firm, plików z sieci i nowych zależności. Zrzuty w `docs/screenshots/335/` wykonano lokalnie w Chromium za pomocą Playwright.
