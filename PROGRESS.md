# Postęp projektu

Stan na 21.12.2026.

Zgłoszenie #342 — aktualizacja zależności npm bez zmian wersji głównych. Podniesiono `@capacitor/android`, `@capacitor/core`, `@capacitor/ios` i `@capacitor/cli` do 8.7.1 oraz `vite`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `eslint`, `typescript-eslint`, `eslint-config-prettier`, `globals`, `prettier`, `opentype.js`, `fake-indexeddb`, `tsx` i `@types/node`. Serwer pozostaje przy aktualnym `zod` 4.6.7.

Zgłoszenie #340 — hulajnogi elektryczne AI z M18 mają cichy, syntetyczny szum silnika (`escooter` w `src/audio/effects.ts`). Gra, gdy widoczna hulajnoga jest bliżej niż 160 px, najwyżej co 1,2 s i głośniej z bliska. Detektory zasad i ruch AI się nie zmieniają. Testy w `tests/audio/citySound.test.ts`.

Zgłoszenie #335 — [Praga](docs/05_mapy.md) ma plac zabaw na trawniku między parkingiem osiedla a ścieżką przy szkole, a [Wyspa Słodowa](docs/05_mapy.md) małą scenę plenerową i cztery grupki młodzieży na trawie. To wyłącznie dekoracje widoczne z góry i z kierownicy, w dzień i w nocy. Nie trafiają do `WorldModel` i nie zasłaniają jezdni, chodników, przejść ani ścieżek, co sprawdza test. [Zrzuty](docs/screenshots/335/).

M25b (#303) — [Miasteczko Ruchu](docs/05_mapy.md#ćwiczenia-w-miasteczku-m25b) ma [13/13 sytuacji i 7/7 modułów](docs/coverage.md#miasteczko-wspólny-hub). Doszły przejezdne pobocze, objazd przy B-9, kontrapas z B-2 i T-22 oraz ćwiczenie pierwszej pomocy w wolnej jeździe. Mapa nadal ma 80 × 60 kafli. Trzy porady czekają na nagranie.

Zgłoszenie #336, część 1 — [Wrocław](docs/05_mapy.md) ma wiadukt kolejowy przy dworcu (Południe, nad ulicą na północ od skrzyżowania Dworzec) i wiadukt obwodnicy na nasypie (Zachód, obok strefy B-9). Pomost to blok 2.5D zawieszony dwa piętra nad jezdnią: widać go z góry i z kierownicy, a pod spodem przejeżdżają rowery i auta. Kolizje mają tylko filary i nasyp, stojące na trawie poza jezdnią, pasami, chodnikami i przejściami, co sprawdza `tests/viaducts.test.ts`. Detektory zasad i ruch AI się nie zmieniają. [Zrzuty](docs/screenshots/336/).

Zgłoszenie #336, część 2 — na [Ostrowie Tumskim](docs/05_mapy.md) mieszka Latarnik. O zmierzchu wychodzi spod ławki przy katedrze, idzie chodnikiem i zapala pięć latarni gazowych, jedną po drugiej, a potem wraca. Widać go z góry i z kierownicy. Kolejność i czas wynikają wyłącznie z czasu od zmierzchu (`src/gameplay/lamplighter.ts`, test `tests/lamplighter.test.ts`). Pozostałe latarnie świecą po zmroku jak dotąd. Latarnik nie trafia do `WorldModel`, więc nie zmienia detektorów zasad ani ruchu AI. [Zrzuty](docs/screenshots/336/).

Wygląd postaci (#302) — Warsztat oferuje cztery bezpłatne warianty z podglądem. Profil v23 zapisuje wybór lokalnie. Garaż i jazda korzystają z tej samej palety.

M25a (#298) — [Miasteczko Ruchu](docs/05_mapy.md#ćwiczenia-w-miasteczku-m25a) ma mini-rondo, wspólną drogę przy szkole, strefę zamieszkania i wyjazd D-47. [Pokrycie](docs/coverage.md#miasteczko-wspólny-hub) wzrosło z 7 do 11 z 13 sytuacji. Mapa zachowała rozmiar 80 × 60 kafli i trasy samouczka. Sześć porad czeka na nagranie.

Statystyki tygodnia (#299) — Mapa Umiejętności pokazuje [statystyki tygodnia](docs/04_punktacja_rankingi.md) także offline. Profil v22 zachowuje jedno poprzednie podsumowanie. Migracja zachowuje rekordy i zaczyna liczyć od pierwszej aktywności po aktualizacji.

M24c (#296) — [Dwa nowe skróty we Wrocławiu](docs/03_misje.md#skróty-we-wrocławiu-m21a) podnoszą udział misji ze skrótem do 8/27. W WRO-A1-04 i WRO-A2-03 objazd oraz przeprowadzenie roweru dają po trzy gwiazdki. Przejazd pod B-1 skraca czas, ale obniża wynik z 1600 do 950 punktów. [Audyt dostępności](docs/AUDYT_DOSTEPNOSCI.md#skróty-po-m24) obejmuje wszystkie 11 nowych skrótów M24. Opis sklepu ostrzega przed skrótami we wszystkich miastach.

M24b (#294) — [Skróty przed odbiorem przesyłki](docs/03_misje.md#skróty-w-łodzi-poznaniu-zakopanem-i-na-wsi-m24b) zwiększają liczbę misji ze skrótem do 3/11 w Łodzi i Zakopanem oraz 3/10 w Poznaniu i na Wsi. Objazd i przeprowadzenie roweru pozwalają zdobyć trzy gwiazdki. Wjazd pod B-1 kończy próbę bez punktów. Katalogi Zleceń dnia i Sezonu zachowują dotychczasowe trasy.

M24a (#292) — [Skróty w Warszawie i Krakowie](docs/03_misje.md#skróty-w-warszawie-i-krakowie-m24a). Trzy nowe przejścia w Warszawie i dwa w Krakowie zwiększają liczbę misji ze skrótem do 8/27 i 6/18. W każdym z pięciu scenariuszy jazda przez B-1 skraca czas, ale kosztuje punkty, premię czasową i trzecią gwiazdkę. Porada o B-1 działa we wszystkich miastach.

M23 (#286) — [Pościg-pomoc](docs/03_misje.md#pościg-pomoc-we-wrocławiu-m23) w WRO-A2-06. Kuba jedzie DDR, czeka na zielone i na gracza, sygnalizuje skręt i pojawia się w powtórkach. Oddanie mapy wymaga zatrzymania obok niego po punkcie kontrolnym. Przejazd bez limitu i premii czasowej można ukończyć na trzy gwiazdki. Dwie zmienione kwestie Leny czekają na nagranie.

M22 (#282) — [Skróty Turbo](docs/03_misje.md#konsekwencje-skrótów-turbo-m22) kończą się korkiem na moście, zatrzymaniem przez Olę przy stadionie i nawrotem nad Odrą. Powtórka zachowuje ruch rywala i komunikat. Wyniki pokazują potrącenie za znak. Testy obejmują trzy wzorowe przejazdy i stratę czasu rywala. Sześć kwestii czeka na nagranie.

M21b (#278) — dziewięć misji [Wsi i lasu](docs/03_misje.md#zdarzenia-wymuszone-we-wsi-i-lesie-m21b) i łódzkie `LOD-B-02` mają wymuszone zdarzenia w istniejących punktach map. Jedynym wyjątkiem pozostają trzy zagadki z `WIE-A1-02`. Testy sprawdzają komplet gwiazdek na wszystkich 11 trasach oraz werdykty za błędy. [Raport pokrycia](docs/coverage.md) podaje liczbę misji ze zdarzeniami i wymienia wyjątki.

M21a (#275) — [sześć misji Wrocławia](docs/03_misje.md#skróty-we-wrocławiu-m21a) ma skróty z zakazem ruchu B-1, po dwa w każdym akcie. Testy porównują przejazdy na trzy gwiazdki z szybszą jazdą przez zakaz. Każdy skrót odbiera jedną gwiazdkę i premię za czas. Zdarzenia we Wsi i lesie oraz w LOD-B-02 pozostają w M21b.

M20b (#267) — [Warszawa ma komplet zadań pobocznych](docs/03_misje.md#poboczne-warszawa). Do siedmiu zleceń w SzprychaApp dochodzi kolekcja syrenek z M19. Nowe trasy obejmują dostawę na dwie stacje bez presji czasu, delikatną soczewkę i pięć okrążeń praskiego ronda. Testy sprawdzają wzorowe przejazdy i porażki bez nagród. Schemat zapisu pozostaje w wersji 21. Siedem kwestii czeka na nagranie.

M20a (#266) — [cztery poboczne zlecenia Warszawy](docs/03_misje.md#poboczne-warszawa) są dostępne po wybranych misjach aktów 1 i 2. Symulacja obejmuje dostawę z zapasem na światła, delikatny ładunek w Łazienkach, nocny kurs i prowadzenie roweru w tłumie. Zapis pozostaje w wersji 21. Dziewięć kwestii czeka na nagranie.

[#263 — dostępność hulajnóg](docs/AUDYT_DOSTEPNOSCI.md#uzupełnienie-audytu-w-263). Poprawiono komunikaty PIER-04 i GDZIE-08 oraz widoczność hulajnóg w obu kamerach. Kwestia PIER-04 czeka na ponowne nagranie.

M18 (#248) — [Hulajnogi elektryczne AI](docs/06_art_direction.md#stan-spriteów-uczestników-ruchu) korzystają z tras rowerowych, w tym z przejazdów z sygnalizacją. Udział hulajnóg zależy od dzielnicy startowej i pory dnia. Gracz otrzymuje takie same werdykty jak przy spotkaniu z rowerzystą. Dodano trzy stroje, widok z kierownicy i obsługę powtórek. Profil pozostaje w wersji 19. Opcjonalny dźwięk silnika odłożono.

M17b (#256) — [Zlecenia dnia](docs/03_misje.md#zlecenia-dnia) i Sezon dobierają przegląd u Pana Kazika do słabo opanowanych reguł wyposażenia. Pomyłki można poprawić bez utraty premii za czas jazdy. Profil v21 zachowuje kolekcje z M19 oraz rozpoczęte zestawy Sezonu wraz z identyfikatorami i stanem ukończenia.

M19 (#249) — [Kolekcje w wolnej jeździe](docs/03_misje.md#kolekcje-w-wolnej-jeździe-m19). Warszawa ma 10 syrenek z ciekawostkami, Wrocław 100 krasnali z zagadkami. Generatory przypisują pytania do miejsc, a walidator sprawdza legalne trasy. Album i znaczniki pokazują postęp profilu v20. Syreni Śpiew i Krasnologia przyznają nagrody raz, także za wcześniejszy komplet krasnali.

M17 (#240) — [Garaż Pana Kazika](docs/03_misje.md#garaż-pana-kazika-240) otwiera WAW-T-02 i jest dostępny jako trening w Warsztacie. Siedem miejsc na rysunku ćwiczy KASK-01, WYP-01..03 i KONTROLA-01. Postęp trafia do profilu v19.

Panel nauczyciela (#254) — [raport przepisów do powtórki](docs/09_prywatnosc_sklepy.md) pokazuje do 10 przepisów od 3 uczniów na przepis, bez nicków, z materiałami do lekcji. Serwer aktualizuje bazę SQLite przy starcie. Bez migracji profilu gracza. Przed publikacją pozostaje przegląd polityki przez Wojtka. [Komputer](docs/screenshots/254-raport-klasy-desktop.png) · [Telefon](docs/screenshots/254-raport-klasy-phone.png)

Osiągnięcia (#241) — Złoty Plac za złoty rekord całego placu przy tempie 100%, Turbo nawrócony za akt 3 w dowolnym mieście, Obywatel Dwóch Miast za kampanie Warszawy i Wrocławia oraz Legenda Szprychy za Licencję. Przy wczytaniu profil otrzymuje brakujące osiągnięcia, żetony i XP tylko raz.

Strefa Rodzica (#245) — [Postępy](docs/08_ux_sterowanie_audio.md) pokazują opanowanie ośmiu modułów, przepisy do powtórki i stan Licencji. Certyfikat można wydrukować lub zapisać jako PDF w przeglądarce. Raport działa lokalnie bez migracji profilu.

M16 (#234) — [Legenda Szprychy i Sezon](docs/04_punktacja_rankingi.md#legenda-szprychy-i-sezon-234). Po Licencji można wyświetlić tytuł przy nicku i jeździć w tygodniowych zestawach we wszystkich ośmiu miastach. Profil v19 zachowuje postępy z v17 i v18, w tym zakupy i aktywne dodatki Warsztatu, widoczność tytułu oraz zlecenia Sezonu. Serwer obsługuje opcjonalną flagę rangi. Bez nowych zależności i kwestii lektora.

M15b (#236) — [Warsztat](docs/08_ux_sterowanie_audio.md#warsztat-232) obsługuje naklejki na ramę, zdobyte nagrody, zanikające ślady opon i dwa portrety w wyborze profilu i rankingach. Profil v19 zachowuje dodatki przy wczytywaniu zapisów v17 i v18. Ślady wyłączają się przy ograniczeniu efektów i w trybie `lite`.

M15a (#232) — [Warsztat Pana Kazika](docs/08_ux_sterowanie_audio.md#warsztat-232) pozwala kupować za żetony kolory ramy, wzory kasku i brzmienia dzwonka. Zapis v18 rozdziela zakupy i aktywne dodatki między profilami.

HUD (#237) — [opcjonalna minimapa](docs/08_ux_sterowanie_audio.md#hud) pokazuje ulice, kierunek jazdy, trasę i punkt objazdu M14. Ustawienie jest domyślnie wyłączone i nie wymaga migracji profilu. Egzamin próbny i widok z kierownicy ukrywają mapę.

Zgłoszenie #228 — [Profile lokalne](docs/08_ux_sterowanie_audio.md#profile-lokalne-228) pozwalają czterem graczom korzystać z jednego urządzenia. Każdy ma osobny zapis v17, ustawienia rodzica i zgodę na rankingi. Dotychczasowy profil zachowuje postęp. Usuwanie wymaga bramki rodzica i potwierdzenia.

Zgłoszenie #224 — [Tempo gry](docs/08_ux_sterowanie_audio.md#tempo-gry-i-wyniki-224) pozwala zwolnić jazdę do 75% lub 50% w mieście i na placu. Profil v17 zapisuje wybór i osobną blokadę rodzica. Wolniejsze przejazdy zachowują pełną punktację lokalną i nie trafiają do rankingów online, lig ani porównań czasów.

Zgłoszenie #221 — tryb dla daltonistów dodaje symbole faz w obu widokach jazdy. Profil v16 zachowuje wcześniejsze ustawienia i zapisuje wybór trybu.

| Kamień | Zakres                                      | Status                                                                                       |
| ------ | ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| M0     | Szkielet, menu, treści, narzędzia i CI web  | Ukończony — kontrole lokalne i GitHub Actions zielone                                        |
| M1     | Jazda, testowa mapa, kamera, bloki 2.5D     | Grywalny prototyp; lokalne kontrole zielone, test fizycznego Androida pozostaje do wykonania |
| M2     | Silnik zasad v1                             | Scalony w `main` w PR #13                                                                    |
| M3     | Ruch drogowy AI i pozostałe detektory       | Scalony w `main`. Ostatni PR to #21.                                                         |
| M4     | Misje i fabuła                              | Akt 1 Warszawy grywalny od samouczka do finału M4d (#25).                                    |
| M5     | Punktacja, progresja, zapis                 | M5a (#44), M5b (#46) i M5c (#54) w `main`.                                                   |
| M6     | Mapy Warszawy i Wrocławia                   | M6a–d: dwie mapy, dwie kampanie i wybór miasta. Raport strict obejmuje oba miasta.           |
| M7     | Plac, quiz, egzamin                         | Ukończony. Plac (M7a), quiz (M7b) i egzamin z Licencją (M7c).                                |
| M8     | Audio i szlif                               | Ukończony. M8a (#71), M8b (#72) i M8c (#73) w `main`.                                        |
| M9     | PWA, Capacitor, Android/iOS                 | Ukończony (M9a–M9c). PWA offline, układ mobilny oraz projekty Android i iOS.                 |
| M10    | Rankingi online i panel klasy (opcjonalnie) | Ukończony technicznie                                                                        |

## M14 — zdarzenia losowe (#220)

- Przed robotami gracz widzi A-14 i może ominąć zapory albo pojechać za strzałką objazdu. Gra wybiera miejsce tylko wtedy, gdy graf pasów zapewnia inną trasę do kolejnego skrzyżowania. Na mapie „Wieś i las” nie ma takiego miejsca.
- Dorożka zwalnia przed uczestnikami ruchu na starówkach Warszawy, Wrocławia, Krakowa i Gdańska. Gołębie lub paw ustępują po zwolnieniu na drodze dla rowerów albo ciągu pieszo-rowerowym. [Raport map](docs/coverage.md) podaje dostępność każdego zdarzenia.
- Scenariusze sprawdzają bezpieczne i ryzykowne przejazdy, powtarzalność losowania, limit misji, brak objazdu i powrót do celu. [Komputer](docs/screenshots/220-roboty.png) · [Kierownica na telefonie](docs/screenshots/220-a14-mobile.png)
- Do nagrania pozostają trzy kwestie z [notatek](NOTES_FOR_HUMAN.md). Widok telefonu sprawdzono w emulacji Chromium.

## M13b — lokalne nawyki w wyzwaniach tygodnia (#218)

- Do 24 dotychczasowych wyzwań doszło 12 lokalnych. W Warszawie, Wrocławiu, Krakowie i Gdańsku przepuszczamy pasażerów tramwaju. Wrocław i Poznań mają też ronda, a Poznań ma zebrę do wysepki. W Łodzi wyjeżdżamy z bramy, na wsi pokonujemy tory bez zapór. W Krakowie, na wsi i w Zakopanem włączamy lampki o zmroku.
- Nowe zadania wymagają jednego lub dwóch poprawnych zachowań. Nagrodą pozostaje 50 żetonów i rzadka naklejka. Rotacja i profil v15 są bez zmian. Walidacja sprawdza każdą regułę na mapie kampanii.
- Testy obejmują pełny cykl rotacji w ośmiu kampaniach, odrzucenie niedostępnego zadania i dwie wersje przejazdu przy warszawskim przystanku. [Komputer](docs/screenshots/218-desktop.png) · [Telefon w pionie](docs/screenshots/218-portrait.png)
- Do nagrania pozostają nowe zapowiedzi DJ-a Dzwonka wymienione w [notatkach](NOTES_FOR_HUMAN.md).

## M13a — wyzwania dzienne z quizu (#216)

- Każdy moduł M01–M08 ma zadanie na pięć różnych poprawnych odpowiedzi. Losowanie uwzględnia najsłabszy moduł, dostęp do quizu i liczbę kart dostępnych dziś według systemu Leitnera.
- Przycisk „Przejdź do quizu” otwiera odpowiedni moduł. Liczą się też odpowiedzi z szybkiego quizu. Profil v15 zachowuje aktywne zadania i zapisuje identyfikatory zaliczonych kart do końca dnia. Nagroda pozostaje taka sama jak za jazdę.
- Testy obejmują zmianę dnia, migrację z v14, równoczesny zapis w dwóch kartach przeglądarki i niezależne postępy w jeździe i quizie. [Komputer](docs/screenshots/216-desktop.png) · [Telefon w pionie](docs/screenshots/216-portrait.png) · [Telefon w poziomie](docs/screenshots/216-landscape.png)

## M12 — wyzwanie tygodnia miasta (#214)

- Od rangi Kurier panel Wyzwania pokazuje trzy zadania dzienne i zapowiedź DJ-a Dzwonka dla wybranego miasta. Podczas jazdy karta jest też w SzprychaApp. Każda z ośmiu kampanii ma trzy szablony w `content/wyzwania.yaml`.
- Postęp zależy od czystych werdyktów na mapie miasta. Pięć powtórzeń daje 50 żetonów i rzadką naklejkę. Profil v14 zapisuje postęp miast osobno. W poniedziałek według lokalnej daty zadanie zmienia się bez odliczania, kar ani utraty nagród.
- Testy obejmują migrację, granicę roku ISO, zapis z dwóch kart, przejście dla pieszych i widoki Playwright. [Komputer](docs/screenshots/214-desktop.png) · [Telefon w pionie](docs/screenshots/214-portrait.png) · [Telefon w poziomie](docs/screenshots/214-landscape.png)
- Do nagrania pozostają 24 zapowiedzi z manifestu lektora.

## M11b — widok z kierownicy (#191)

Widok z kierownicy działa na wszystkich mapach jazdy, stale lub przy skrzyżowaniach (#196). W #202 kamera dobiera całkowitą skalę do rozmiaru ekranu i DPR. Nawierzchnie i elewacje mają stałą gęstość tekstur i mipmapy, a uczestnicy ruchu, drzewa i sygnalizatory mają kilka rozmiarów. [Sterowanie i pomiary](docs/08_ux_sterowanie_audio.md#kamera-podczas-jazdy-191-196) · [Zrzuty przed i po](docs/screenshots/202)

## M11a — mniej przerw w jeździe (#190)

- Pytania Drogówki czekają na postój. Losowe zdarzenia mają odstęp i limit z balansu. Rozmowy startowe można pominąć jednym dotknięciem, a powrót do misji skraca odprawę.
- Gracz wybiera poziom podpowiedzi, rodzic może go zablokować. Wynik i powtórki zachowują błędy na każdym poziomie. [Zasady i zrzuty](docs/08_ux_sterowanie_audio.md#podpowiedzi)

## Bank pytań i egzamin teoretyczny (#187)

- Bank ma 108 autorskich pytań, w tym 40 nowych o wyposażeniu, sytuacjach drogowych, wzywaniu pomocy i ćwiczeniach na placu. Każdy moduł zawiera pytania na wszystkich trzech poziomach.
- W egzaminie na 25 pytań moduły M01–M07 dostają po dwa miejsca. Pozostałe pytania są dobierane proporcjonalnie, z udziałem M08. Quiz wyświetla wyjaśnienie konkretnej odpowiedzi także bez nagrania lektora.

## Kontrola licencji przed wydaniem (#184)

- Kontrola offline obejmuje natywne zależności Androida i iOS. Manifest zawiera też przejrzane zależności przechodnie z `releaseRuntimeClasspath`. Noty natywne trafiają do paczki mobilnej i ekranu „O grze”.
- Vitest skanuje treści gry, manifest lektora, teksty sklepowe i generatory map pod kątem zakazanych oznaczeń. [Polityka licencji i procedura weryfikacji](docs/LICENCJE.md)

## Audyt grafiki sześciu późniejszych map (#181)

- Porównano Kraków, Gdańsk, Wieś i las, Poznań, Łódź i Zakopane w czterech warunkach na desktopie i telefonie. Znajdźki mają wyraźniejsze krawędzie i refleksy, a D-46 i D-47 pokazują napis nad tablicą. [Raport i zrzuty](docs/AUDYT_GRAFIKI.md#audyt-sześciu-późniejszych-map--181)
- Odłożono kontrolę migotania podczas jazdy na fizycznych urządzeniach. [Zakres wcześniejszych prób (#110)](https://github.com/wtomaszewski/szprycha/issues/110)

## Audyt dostępności nowych map (#176)

- Audyt objął pięć kampanii, kolekcje, wybór dziewięciu map w Wolnej jeździe oraz komunikaty zimnego startu.
- SzprychaApp udostępnia podgląd kolekcji. Na płótnie kształty odróżniają mgłę, spadek i ostrzeżenie kolejowe. [Wyniki audytu i zrzuty](docs/AUDYT_DOSTEPNOSCI.md#nowe-mapy)

## Ciągłość kampanii (#152)

- Po wynikach gra prowadzi do startu następnej misji lub treningu we wszystkich kampaniach. Przy zmianie mapy pokazuje przycisk przejścia. Zapis odtwarza prowadzenie po ponownym wyborze miasta.
- [Przebieg kampanii](docs/03_misje.md#przejście-do-następnej-misji-kampanii-152) i [obsługa nawigacji](docs/08_ux_sterowanie_audio.md#dojazd-do-następnej-misji-152).

## Łódź 2/2 — kampania (#140)

- „Nić do fabryki” zachowuje cztery szkolenia, dodaje siedem misji głównych w trzech aktach, cztery autorskie szpulki z zagadkami i przejazd kontrolny przez aleję.
- Główne misje ćwiczą M01–M07. Testy obejmują legalne przejazdy, nieopłacalne skróty, zapis kolekcji, scenkę pierwszej pomocy i dojazd do następnej misji. [Mapa, pomiary i zrzuty](docs/05_mapy.md#łódź)

## Łódź 1/2 — mapa (#139)

- Wolna jazda obejmuje Piotrkowską z rikszą i rowerem cargo, pofabryczne podwórka z muralami oraz aleję z neutralnym tramwajem i kontrapasem w bocznej uliczce.
- Cztery szkolenia `LOD-B-01`–`LOD-B-04` ćwiczą m.in. pierwszeństwo pieszych, bezpieczne wymijanie i ustępowanie przy bramie. Raport ścisły obejmuje 13/13 sytuacji i M01–M07. [Mapa, pomiary i zrzuty](docs/05_mapy.md#łódź)

## Zakopane 2/2 — kampania (#142)

- „Ślad pod Giewontem” obejmuje pięć dotychczasowych szkoleń, sześć głównych misji w trzech aktach, cztery drewniane świerki z zagadkami oraz przejazd kontrolny przy dworcu.
- Misje główne ćwiczą M01–M07. Jazda ponad bezpieczną prędkość na zjeździe kończy próbę bez punktów. Czas nie wpływa na wynik, także w szkoleniach. [Mapa, pomiary i zrzuty](docs/05_mapy.md#zakopane)

## Zakopane 1/2 — mapa (#141)

- Wolna jazda obejmuje Krupówki, drewniane wille z Giewontem w tle, dwa mostki nad potokiem oraz dwukierunkową drogę o nachyleniu 12%.
- Pięć ćwiczeń `ZAK-B-01`–`ZAK-B-05` obejmuje zjazd, pobocze, jazdę we mgle, deptak i pierwszą pomoc. Raport ścisły obejmuje 13/13 sytuacji i 7/7 modułów. [Mapa i weryfikacja](docs/05_mapy.md#zakopane)

## Poznań 2/2 — kampania (#138)

- Kampania „Trzy znaki na drewnie” zachowuje cztery szkolenia i dodaje sześć misji w trzech aktach, cztery drewniane rogale z zagadkami i przejazd kontrolny przez śluzę rowerową.
- Główne misje ćwiczą wszystkie moduły M01–M07. Testy sprawdzają legalne trasy, brak premii za niedozwolone skróty, zapis znajdziek, pierwszą pomoc i dziesięć minut ruchu dla trzech ziaren. [Mapa, pomiary i zrzuty](docs/05_mapy.md#poznań)

## Poznań 1/2 — mapa (#137)

- W Wolnej jeździe można wybrać Poznań ze Starym Rynkiem, południowym pokazem koziołków, Ostrowem Tumskim, bulwarem i dawnym browarem.
- SzprychaApp udostępnia cztery ćwiczenia `POZ-B-01`–`POZ-B-04`. Raport ścisły obejmuje 13/13 sytuacji i wszystkie moduły M01–M07. [Mapa, pomiary i zrzuty](docs/05_mapy.md#poznań)

## Wieś i las 2/2 — kampania (#128)

- „Mapa bez skrótów” zachowuje cztery szkolenia i dodaje sześć misji w trzech aktach, cztery znajdźki z zagadkami i wiejski przejazd kontrolny.
- Misje główne ćwiczą M01–M07. Testy obejmują bezpieczny przejazd przez tory, wyposażenie na zmrok, pierwszą pomoc, zakazany skrót i zapis szyszek. [Mapa, pomiary i zrzuty](docs/05_mapy.md#wieś-i-las)

## Wieś i las 1/2 — mapa (#127)

- Kolaż wsi jest dostępny w Wolnej jeździe. Obejmuje drogę gminną, odkryty przejazd kolejowy, przystanek regionalny, pole, las, gospodarstwo i mostek.
- SzprychaApp udostępnia cztery ćwiczenia `WIE-B-01`–`WIE-B-04`. Raport ścisły obejmuje 13/13 sytuacji i wszystkie moduły M01–M07, a testy sprawdzają cztery trasy oraz po dziesięć minut ruchu dla trzech ziaren. [Mapa, pomiary i zrzuty](docs/05_mapy.md#wieś-i-las)

## Gdańsk 2/2 — kampania (#126)

- „Trzy błyski nad Motławą” obejmuje cztery zachowane szkolenia i dziewięć misji głównych. Profil w wersji 12 zapisuje wybór Gdańska w kampanii i sześć autorskich bursztynów z zagadkami. Migracja zachowuje dotychczasowe postępy.
- Główne misje ćwiczą wszystkie moduły M01–M07, a CI sprawdza raport strict dla 13 sytuacji na mapie. Testy sprawdzają legalne trasy, przejazd egzaminacyjny i wynik trzech niedozwolonych skrótów. [Kampania, weryfikacja i zrzuty](docs/05_mapy.md#gdańsk)

## Wydanie 2/2 — audyt wydajności (#123)

- PWA mieści się w budżecie 8 MB. Warszawa, Wrocław, Kraków, Gdańsk, playlisty i nagrania lektora pobierają się przy użyciu i zostają w lokalnym cache. Miasteczko działa po pierwszej instalacji.
- Rozdzielono kod menu i jazdy, ograniczono pracę przy generowaniu podłoża i zwalniane są tekstury poprzedniego miasta. Na słabszym urządzeniu dotykowym działa automatyczny profil niski z ręcznym wyborem w pauzie.
- CI sprawdza rozmiar i czasy startu w Chromium. [Pomiary, budżety i odłożone pozycje](docs/AUDYT_WYDAJNOSCI.md)

## Gdańsk 1/2 — mapa (#125)

- W Wolnej jeździe można wybrać Gdańsk i przejechać kolaż obejmujący Długi Targ, Żuraw, stocznię, kładki i plażę. Cztery ćwiczenia `GDA-B-*` prowadzą przez kolejne odblokowania.
- Raport strict wykazuje 13/13 sytuacji i 7/7 modułów M01–M07. Testy obejmują dziesięć minut ruchu AI dla trzech ziaren oraz zapis odblokowań po przeładowaniu gry. [Mapa, weryfikacja i zrzuty](docs/05_mapy.md#gdańsk)

## Wydanie 2/2 — audyt dostępności (#122)

- Audyt ekranów DOM w Playwright i axe sprawdza nazwy, role, kontrast i fokus. Klawiatura i pad obsługują menu i dialogi, HUD ogłasza istotne zmiany, a tekst dialogów skaluje się do 200%.
- Ograniczono efekty ruchu i dodano oznaczenia stanów niezależne od koloru. [Raport, zakres i zrzuty](docs/AUDYT_DOSTEPNOSCI.md)

## Kraków 2/2 — kampania (#106)

- „Błyskawica nad Wisłą” ma trzy szkolenia i 15 misji głównych. Kampania działa na mapie z #105 i korzysta z dotychczasowych zapisów szkolenia oraz dzielnic. Profil w wersji 11 przechowuje także wybór krakowskiej kampanii i kolekcję.
- Siedem autorskich obwarzanków z zagadkami zapisuje się w profilu. Cztery oznaczone skróty dają gorszy wynik niż legalna jazda, także po doliczeniu premii za pytanie kontrolne.
- Raport strict w CI obejmuje 13/13 sytuacji i M01–M07. Testy sprawdzają wszystkie trasy kampanii oraz dziesięć minut ruchu AI dla trzech ziaren. [Kampania, mapa i weryfikacja](docs/05_mapy.md#kraków)

## Kraków 1/2 — mapa (#105)

- Kraków jest dostępny w Wolnej jeździe. Kolaż obejmuje Rynek, Wawel, Kazimierz, bulwary Wisły i Kopiec. Trzy ćwiczenia otwierają kolejne dzielnice, a raport strict sprawdza 13/13 sytuacji i 7/7 modułów M01–M07.
- Ruch AI obsługuje auta, tramwaj, pieszych i rowerzystę. Kampania Krakowa jest częścią [#106](https://github.com/wtomaszewski/szprycha/issues/106). [Mapa, weryfikacja i zrzuty](docs/05_mapy.md#kraków)

## Zlecenia proceduralne 3/3 (#104)

- Po pierwszym legalnym Zleceniu dnia SzprychaApp odblokowuje cztery wątki fabularne w każdym mieście. Każdy ma 3–5 etapów, jednego powracającego klienta i ćwiczenia z co najmniej trzech modułów.
- Postęp w mieście zapisuje się w profilu, a finał przyznaje żetony i naklejkę. Schemat profilu migruje do wersji 10. [Opis i zrzuty](docs/03_misje.md#wątki-fabularne)

## Radio Szprycha FM 2.0 (#99)

- Sześć stacji ma łącznie 36 deterministycznych utworów i sześć autorskich dżingli. Gra odtwarza wygenerowane podczas budowania pliki także offline. Podkład ścisza się pod lektorem.
- CI generuje sześć próbek OGG do odsłuchu. [Stacje, miks i polecenia](docs/08_ux_sterowanie_audio.md#radio-szprycha-fm-20-99)

## Zlecenia proceduralne 2/3 (#103)

- Zlecenia dnia mają fikcyjnych klientów przypisanych do POI w obu miastach. Wracają oni w kolejnych ofertach związanych z tym samym miejscem.
- SzprychaApp pokazuje profil klienta, mapa jego sprite, a dialogi portret 64×64. Generator składa twarz, fryzurę, dodatki i ubiór oraz obsługuje pięć emocji. [Opis i zrzuty](docs/03_misje.md#fikcyjni-zleceniodawcy) · [Galeria 24 postaci](docs/screenshots/103-galeria.png)

## Zlecenia proceduralne 1/3 (#102)

- SzprychaApp oferuje deterministyczne Zlecenia dnia dla Warszawy i Wrocławia w Wolnej jeździe oraz po kampanii miasta.
- Siedem archetypów korzysta ze sprawdzonych przejazdów po mapie, mastery M01–M07 i szablonów i18n. [Opis działania i zrzuty](docs/03_misje.md#zlecenia-dnia)

## Samouczek pierwszej jazdy (#96)

- Nowe profile rozpoczynają ćwiczenia z Sierżant Olą w Miasteczku Ruchu. Postęp jest zapisywany lokalnie, a samouczek można pominąć, wznowić lub powtórzyć z menu Pomoc.
- Samouczek uczy obsługi roweru i interfejsu na klawiaturze, dotyku i gamepadzie. Kampania Warszawy i Wrocławia zachowuje osobne misje szkoleniowe.

## Postacie i portrety (#101)

- Atlas 32×32 przedstawia gracza i rowerzystów AI w sześciu klatkach pedałowania. Gest skrętu i obejrzenie się mają pozy pośrednie.
- Atlas 24×24 zawiera dwanaście wariantów pieszych, zimowe kurtki oraz sześć klatek ruchu w ośmiu kierunkach. Każda postać fabularna ma pięć portretów 64×64. [Zrzuty i opis oprawy](docs/06_art_direction.md#stan-spriteów-uczestników-ruchu)

## Audyt grafiki (#100)

- Zrzuty Playwright obejmują trzy mapy w dzień, w nocy i podczas opadów, landmarki, ekrany gry oraz wariant dotykowy. Porównania i wyniki są w [raporcie audytu](docs/AUDYT_GRAFIKI.md).
- Atlasy własne uzupełniono o studzienki, liście, śnieg, wyposażenie ulic i ikony HUD. Poprawiono cienie, projekcję kondygnacji, czytelność B-20 i wybrane landmarki.
- Dalsze prace mają zgłoszenia [#108](https://github.com/wtomaszewski/szprycha/issues/108), [#109](https://github.com/wtomaszewski/szprycha/issues/109), [#110](https://github.com/wtomaszewski/szprycha/issues/110) i [#111](https://github.com/wtomaszewski/szprycha/issues/111).

## M9c — aplikacje Android i iOS

- Capacitor pakuje lokalny build gry i używa poziomego trybu pełnoekranowego. Ikony i splash pochodzą z generatora M9a.
- Aplikacja używa Preferences i przenosi istniejący profil z IndexedDB w tej samej WebView. PWA dalej zapisuje w IndexedDB.
- Opcjonalna haptyka rozróżnia błąd i dobry nawyk. Lektor wybiera zainstalowany polski głos systemowy, z lokalnym Web Speech w razie błędu lub braku głosu.
- CI składa niepodpisany debug APK i sprawdza jego uprawnienia. Dla iOS obejmuje synchronizację i walidację konfiguracji. Kroki Xcode i testy na urządzeniu są w [BUILD_MOBILE.md](docs/BUILD_MOBILE.md).

## M9b — układ mobilny

- Interfejs na telefonie i tablecie korzysta z bezpiecznego obszaru ekranu. Canvas dotykowy ma logiczną bazę 640×360 i rozszerza się do 640×480. Menu, HUD i dialogi zachowują rozmiary niezależne od skali canvasa.
- Sterowanie jazdą ma pola dotykowe co najmniej 44 px na telefonie i 56 px na tablecie. Układ przycisków można zamienić przeciąganiem lub wyborem dwóch pól, zresetować i zachować w lokalnym profilu.
- Rozmiar tekstu, wysoki kontrast i mniej efektów działają globalnie. Zrzuty interfejsu są w [docs/screenshots](docs/screenshots).
- W najcięższej z dwóch zmierzonych scen (Wrocław nocą, ulewa, do 17 aktywnych uczestników ruchu) CPU 4× dało 3,4 ms mediany i 5,2 ms p95 pracy na klatkę. Pomiar można powtórzyć poleceniem `npm run benchmark:mobile` przy uruchomionym podglądzie produkcyjnym na porcie 4174. Sprawdzenie na fizycznych urządzeniach opisuje instrukcja buildu mobilnego.

## M9a — PWA

- Manifest i service worker obejmują pełny build, w tym treści, mapy, atlasy i font. Proceduralne audio działa z kodu w pamięci podręcznej. Generator tworzy ikony i ekrany startowe z palety projektu.
- Po wykryciu nowej wersji gra wyświetla komunikat. Przejazd trwa dalej, a wersja zmienia się po zamknięciu wszystkich okien gry. Profil pozostaje w IndexedDB.
- Playwright w CI sprawdza warunki instalacji Chromium, przejazd offline i zapis po aktualizacji. Instrukcja instalacji jest w [BUILD_WEB.md](docs/BUILD_WEB.md).

## M8 — audio i szlif

- M8a dodało trzy stacje Radia Szprycha FM, proceduralne efekty dźwiękowe oraz polskiego lektora korzystającego z lokalnego głosu systemowego. Muzyka, efekty i lektor mają osobną regulację głośności.
- M8c zamyka misję ekranem wyników. Pokazuje gwiazdki, żetony, rozbicie punktów, dobre nawyki, opanowanie reguł i jedną wskazówkę. Gracz może powtórzyć misję, otworzyć SzprychaApp lub wrócić do mapy miast.
- Moment chwały odtwarza maksymalnie dwie sekundy zapamiętanych klatek przed potwierdzonym dobrym nawykiem. Przycisk „Pomiń animację” wyświetla od razu kadr z dobrym nawykiem. Przy ograniczeniu ruchu lub ustawieniu „Mniej efektów” ekran otwiera się ze statycznym kadrem. Ekran obsługuje klawiaturę, pad i dotyk oraz ma trzy rozmiary tekstu i wysoki kontrast. [Zrzut wyniku i momentu chwały](docs/screenshots/70-moment-chwaly.png)
- M8 korzysta z własnego kodu, grafiki z repozytorium i systemowego lektora. Instalacja PWA oraz paczki mobilne należą do M9.

### M8b — noc i pogoda

- Nocny kurs korzysta z przyciemnienia, stożka lampki i czerwonego odblasku reagującego na reflektory. Opcjonalna kamizelka daje premię WYP-06 podczas bezpiecznej jazdy po ciemku.
- Misje rozróżniają lekki deszcz, ulewę, śnieg i gęstą mgłę. W GDZIE-04 obowiązują wyjątki z danych przepisu, a GDZIE-05 nadal chroni pierwszeństwo pieszych. Hamowanie roweru korzysta z mnożników przyczepności w `content/balans.yaml`.
- Ustawienie „Mniej efektów” ogranicza ruch i kontrast efektów pogodowych. [Noc](docs/screenshots/69-noc.webp) · [Ulewa](docs/screenshots/69-ulewa.webp)

## M6d — kampania Wrocławia i wybór miasta

- Kampania prowadzi od dwóch samouczków przez trzy akty do Parady Krasnali. SzprychaApp zawiera siedem zleceń pobocznych, a w wolnej jeździe można zebrać 100 krasnali po rozwiązaniu ich zagadek.
- Menu Kampania i Wolna jazda otwierają mapę Polski z Warszawą i Wrocławiem. Profil w IndexedDB zapamiętuje ostatnie miasto i zachowuje wyniki obu kampanii.
- CI sprawdza `npm run coverage:maps -- --strict`. Oba miasta mają 13/13 sytuacji na mapie i 7/7 modułów ćwiczonych w misjach. [Raport](docs/coverage.md)
- Przejazdy testowe obejmują wszystkie zlecenia Wrocławia, a test przeglądarkowy sprawdza zmianę miasta, zapis po odświeżeniu i listę zleceń. [Mapa wyboru miasta](docs/screenshots/52-wybor-miasta.webp)

## M6c — Wrocław

- Kolaż pięciu dzielnic połączonych Bulwarami Odry jest dostępny w menu deweloperskim. Stan kolekcji 100 krasnali zapisuje się w profilu.
- Pokrycie wynosi 13/13 sytuacji i 6/7 modułów. Trzy symulacje ruchu po 10 minut obejmują dzień i noc, oba ronda oraz przejazdy tramwajów. [Raport](docs/coverage.md#wrocław)
- Misje Wrocławia, wybór miasta i wymaganie pełnego pokrycia modułów w CI są opisane w [M6d](https://github.com/wtomaszewski/szprycha/issues/52).

## Przygotowanie

- Rozpakowano zawartość nadrzędnego `szprycha/` do root; porównano bajty z ZIP-em przed jego usunięciem.
- Utworzono repozytorium Git. Pierwszy commit: `351da20` — `docs: dokumentacja projektu`.
- Źródłowe AGENTS.md, README.md, docs/, dydaktyka/ i content/ zachowane bez zmian; formatowanie ich nie dotyka.
- Przeczytano pełną dokumentację. Podsumowanie, konflikty, 20 reguł do recenzji i plan ograniczenia ryzyk: `NOTES_FOR_HUMAN.md`.

## M0 — wykonane

- Vite, Phaser 3.90.0, TypeScript strict, ESLint, Prettier, vitest, lockfile i Node 24 w `.nvmrc`.
- Boot czeka na lokalny font; Preload pobiera i waliduje dane; MainMenu wyświetla tytuł, pangram i informację o przyszłej kampanii.
- Pixelify Sans z OFL, glify polskich małych i wielkich liter sprawdzane na rzeczywistym pliku fontu; zrzut menu obejrzany.
- Polskie teksty UI w `i18n/pl.json`, ustawienia pixelArt/roundPixels i całkowity zoom logicznego ekranu 640×360.
- Ścisłe schematy zod wszystkich pięciu plików content; kontrola ID, odwołań i zagnieżdżonych warunków osiągnięć, indeksów odpowiedzi i zakresów balansu.
- Vite generuje `public/data/content.json` po walidacji zarówno w dev, jak i build; zmiana content powoduje restart dev. Błędy zatrzymują build. Loader przeglądarkowy waliduje ponownie.
- GitHub Actions: npm ci → lint → format → test → build → smoke Chromium; screenshot jako artefakt.

## Weryfikacja

- `npm ci` — czysta instalacja zależności z lockfile.
- `npm run lint` i `npm run format:check` — zielone.
- `npm test` — 8 testów zielonych, w tym rzeczywiste wywołanie `npm run build` na tymczasowej kopii ze złym ruleId (build poprawnie odmawia).
- `npm run build` — zielony, sprawdza też typy.
- `npm run test:e2e` — 2 testy zielone na serwerze `npm run dev`: przejście do menu oraz komunikat przy błędzie HTTP treści.
- `test-results/menu.png` — lokalny zrzut menu, nie jest wersjonowany.
- GitHub Actions — **zielone** dla commitu `02d271f`: [run PR](https://github.com/wtomaszewski/szprycha/actions/runs/44895919210) i [run push](https://github.com/wtomaszewski/szprycha/actions/runs/44895915338). Wszystkie kroki, także smoke Chromium, zakończone sukcesem na Ubuntu / Node 24.
- Pierwszy run ujawnił zależność testu od lokalnego katalogu public/. Naprawiono: test sam generuje poprawny JSON w tymczasowym katalogu przed wprowadzeniem błędnego ruleId.
- Kod wysłano do `wtomaszewski/szprycha`; [PR #1](https://github.com/wtomaszewski/szprycha/pull/1) jest roboczy, bez scalania do main.

## Uruchomienie

```sh
npm ci
npm run dev
```

Adres wypisuje Vite (domyślnie http://127.0.0.1:5173). Build: `npm run build`; podgląd builda: `npm run preview`.

```sh
npm test
npm run lint
npm run format:check
npx playwright install chromium
npm run test:e2e
```

## Ograniczenia zapisane przy zamknięciu M0 (historyczne)

- M1 nie rozpoczęto. Menu nie uruchamia jazdy; brak map, sterowania rowerem i renderera 2.5D. Nie implementowano silnika zasad ani quizu.
- Android/iOS i offline PWA należą do M9, nie do CI M0.
- Vite ostrzega o rozmiarze osobnego fragmentu Phasera (~1,2 MB przed gzip). Build przechodzi; optymalizacja zasobów świata nastąpi po ich dodaniu.
- Na oknach mniejszych niż 640×360 zachowujemy skalę 1:1 i przewijanie. Docelowe układy tabletów/telefonów są do realizacji w kolejnych etapach.
- Pięć opisów dla_dziecka przekracza deklarowane 160 znaków; zachowano treść, zgłoszono w notatkach, limit ten nie jest obecnie egzekwowany. Feedback ≤140 jest walidowany.

## M1 — grywalny szkielet mechaniki (pierwszy build; korekty poniżej)

Na prośbę użytkownika rozpoczęto następny etap, z priorytetem mechaniki. Obecna grafika nie została zaakceptowana; nie jest docelową oprawą gry.

- Przycisk „Rozpocznij jazdę próbną” i Enter otwierają scenę City; menu pozostaje dostępne z paska.
- Testowa mapa Tiled 80×60: drogi, chodniki, budynki, krawężniki, obniżone odcinki i punkt startowy. Warstwy przyszłej semantyki są przygotowane, ale detektorów reguł jeszcze nie ma.
- Model roweru w czystym TS: przyspieszanie, hamowanie, skręcanie, toczenie po puszczeniu gazu, prowadzenie roweru. Stały krok 1/60 s; kolizje sprawdzane małymi krokami, aby nie przenikać przez krawężniki. Niewielki skręt na postoju pozwala odjechać od przeszkody.
- Ściany blokują oba tryby. Krawężnik blokuje jazdę; można przeprowadzić rower albo skorzystać z obniżonego odcinka. To model zręcznościowy, nie implementacja przepisów.
- Kamera wyprzedza rower w kierunku jazdy. Renderer prostokątnych bloków przesuwa teksturowane dachy, rysuje ściany/piętra i cień; pełne piksele, culling, przeźroczystość dachu zasłaniającego gracza, przełącznik uproszczonego trybu.
- Klawiatura, ekranowy joystick i hamulec, Gamepad API; schematy Proste/Klasyczne, pauza, reset i czyszczenie wejścia po utracie fokusu. Zsiadanie i wsiadanie wymagają zatrzymania.
- Czytelniejszy interfejs jazdy w systemowej czcionce, polskie teksty w i18n. Generator PNG placeholderów i manifest assetów pozwalają podmienić grafikę.
- Testy: 15 vitest; 5 Playwright (menu, błąd danych, jazda/hamowanie/prowadzenie/pauza/powrót, joystick, symulowane API pada). Lint i build zielone. Fizycznego kontrolera nie testowano.
- Pomiar Chromium headless 1280×720, CPU 4×: 661 próbek, średnio 60,00 FPS, p95 16,8 ms, maksimum 16,8 ms. To pomiar krótkiej jazdy po mapie testowej na komputerze, nie dowód 60 FPS na fizycznym Androidzie. Pełny sprzętowy DoD M1 pozostaje otwarty.
- Reprodukcja: uruchom npm run dev, następnie npm run benchmark:driving. Raport trafia do test-results/performance.json. Generatory: npm run assets:generate i npm run map:generate (nadpisuje mapę treningową).
- M2 i dalszych etapów nie rozpoczęto. Brak AI, oceny przepisów, misji i punktów; plac nie nagradza łamania zasad. Docelowa grafika, animacje 16 kierunków, budynki wielowarstwowe/poligonalne i układy mobilne wymagają dalszego dopracowania.

### Korekta widoku M1 (historyczna; zastąpiona przeglądem poniżej)

Świat pomniejszony o 25% przez zoom 0,75, rower powiększony dla czytelności (na ekranie 1,5× względem poprzedniej wersji). Widoczny obszar jest szerszy i wyższy o około 33%. Poprawiono culling bloków dla oddalonej kamery.

## Przegląd M0/M1 — poprawki przed M2

- Canvas centruje wyłącznie CSS. Największa mieszcząca się skala całkowita dla bazy 640×360; rozmiar logiczny rozszerza się do okna (np. 1280×960 → 640×480 przy ×2). Reszta maks. 2 pikseli przy ×3 wynika z zaokrąglenia. Brak scrolla i dodatkowego przycisku pod canvasem; start przez dotknięcie pola w menu lub Enter.
- Kamera ma zoom 1, zastępujący wcześniejsze 0,75. Rower pozostaje powiększony ×2. Dla ekranu poniżej bazy logicznej używany jest mniejszy viewport przy ×1, bez obcinania canvasa.
- Telefon w pionie: „Obróć urządzenie” i zatrzymanie symulacji. HUD DOM używa Pixelify Sans i palety gry. Test telefonu 844×390 sprawdza sumę powierzchni panelu, joysticka i grupy przycisków ≤21%.
- Q/E, C, F, L i odpowiedniki pada/dotyku aktualizują RiderState: sygnalizacja ręką, oglądanie się, wizualny dzwonek, światła. Zsiadanie działa jak dotąd; krótkie akcje trwają podczas przytrzymania, światła są przełącznikiem. Dźwięk dzwonka pozostaje do M8.
- Bezpieczna obsługa KeyboardEvent kierowanego do window (target nie musi być Elementem). Test trzyma W 1 s i sprawdza wzrost prędkości.
- Krawężniki ograniczają prędkość jazdy do 40 px/s, ale przepuszczają rower; pieszo bez dodatkowego ograniczenia. Obniżenia nie spowalniają. Tylko ściany blokują ruch/wsiadanie. Chodnik jest przejezdny; detektor GDZIE-04 nadal do M2.
- Parametr wysokości k zwiększony z 0,015 do 0,03. Na wschód od startu (środek 928,1024) stoi testowy pałac: pięć zwężających się warstw 4/10/18/26/32, ostatnia jako iglica, piaskowcowe ściany. To uproszczona bryła do oceny paralaksy.
- Walidacja: 16 testów vitest, 12 Playwright, lint, format i build. M2 nie rozpoczęto; sprzętowy test Androida i finalna grafika pozostają otwarte.

### Ponowne oddalenie widoku

Na kolejną prośbę użytkownika kamera miasta ma zoom 0,75: widoczny obszar jest o około 33% szerszy i wyższy. Całkowite skalowanie canvasa i rozszerzanie viewportu pozostają; zoom kamery jest świadomym wyjątkiem od całkowitej skali świata. HUD zachowuje rozmiar.

## M2 — silnik zasad v1

- Testowe miasteczko ma kierunkowe pasy, DDR i osobny przejazd rowerowy, zebrę, dwa typy chodników, wloty równorzędne, A-7 i B-20 oraz cykl S-1/S-2. Generator odtwarza plik Tiled.
- Czysty TypeScript przelicza pozycje mapy na metry i ocenia dziesięć reguł M2 przy 60 tickach na sekundę. Warunkowy skręt S-2 ma własny werdykt. WYP-06 emituje wyłącznie pochwałę za dodatkowe odblaski. Epizody i tabela z docs/07 ograniczają powielone werdykty.
- F3 pokazuje geometrię stref, kierunki i klasy wlotów, fazy świateł, TTC i do dziesięciu ostatnich werdyktów. Jazda próbna pokazuje liczniki i jednozdaniowy dymek z treści reguły. Powrót na start rozpoczyna nową próbę z wyzerowanymi licznikami.
- W jeździe próbnej poruszają się auta i piesi na krótkich trasach treningowych. Ruch po sieci drogowej, pozostałe detektory i pełne zachowania uczestników należą do M3. Stop-klatka, powtórki i misje należą do M4, a punktacja i opanowanie reguł do M5.
- Kontrole lokalne obejmują 66 scenariuszy YAML, dodatkowe testy silnika, odtworzenie logu sterowania, lint, format, build i Playwright. Próba wolnej jazdy z zoomem 0,75 została wykonana w Chromium. Otwarte pozostają test na fizycznym Androidzie i konsultacja merytoryczna. Szczegóły w [NOTES_FOR_HUMAN.md](NOTES_FOR_HUMAN.md).

## M3a — graf pasów i auta AI

- W miasteczku jeździ 14 samochodów po grafie skierowanych polilinii Tiled. Graf waliduje odcinki, wloty, wyloty i skręty w czasie ładowania mapy i w buildzie.
- Samochody uwzględniają odstęp, B-20, S-1 i warunkowe S-2 oraz korzystają z tego samego `IntersectionManager` co gracz. Hamują przed rowerzystą i zajętą zebrą. F3 pokazuje graf, manewry i powody oczekiwania.
- Vitest sprawdza deterministyczność, walidację mapy, sygnały, hamowanie przed graczem i dziesięć minut ruchu 14 aut z kontrolą kolizji oraz postępu każdego pojazdu. Dotychczasowe scenariusze YAML zachowują własne dane uczestników.
- Trasy pieszych w miasteczku pozostają skryptowe. Symulacja pozostałych typów uczestników ruchu oraz reszta detektorów należą do kolejnych części M3.

## M3b — uczestnicy ruchu AI

- Piesi chodzą po chodnikach i korzystają z zebr z sygnalizacją oraz bez niej. Rowerzyści AI jeżdżą po DDR, pasie rowerowym i przy prawej krawędzi jezdni. Trasy i kontrolę przejazdów opisują dane Tiled.
- Tramwaj korzysta ze wspólnego rozstrzygania pierwszeństwa i obsługuje przystanek bez wysepki. Pojazd uprzywilejowany włącza niebieskie światła i syrenę, a auta zjeżdżają na prawo i czekają. F3 pokazuje uczestników i stan zdarzenia.
- Testy obejmują dwa 10-minutowe przebiegi wszystkich typów uczestników, deterministyczny reset i scenariusze YAML interakcji z graczem. PIER-07, PIER-09 i MSC-02 zostały podłączone do tych stanów w M3c. Zachowania oparte na SYG-02, PIER-04, PIER-05 i PIER-09 korzystają z listy do konsultacji w [NOTES_FOR_HUMAN.md](NOTES_FOR_HUMAN.md).

## M3c — pozostałe detektory

- PR #20 dodał 19 detektorów. Część 2 dodaje 18 detektorów, uzupełnia scenariusze i usuwa listę przejściową z testu pokrycia.
- Każda reguła ma jawny tryb oceny. GDZIE-10 i MSC-05 są w quizie, a warianty praktyczne wymagają misji z nadzorowaną eskortą lub pełną kolumną.
- Testy ruchu AI sprawdzają po 10 minut symulacji wszystkich uczestników dla dwóch ziaren. Kontrolują postęp, kolizje, wysiadanie i ustępowanie pojazdowi uprzywilejowanemu.
- Miasteczko dostarcza m.in. jezdnie, pas, przejazd z sygnalizacją rowerową i wloty A-7. Scenariusze uzupełniają je o warianty oznakowania, pobocza, strefę zamieszkania i polecenia kierującego ruchem. Oznakowanie dzielnic i zdarzenia misji, w tym prezentacja poleceń, należą do M4 i M6. Flagi merytoryczne pozostają do konsultacji.

## M4a — system misji (#22)

- Zod waliduje pliki `content/misje/<miasto>.yaml` i odwołania do tłumaczeń, reguł, map i POI podczas przygotowania buildu. `MissionSystem` pracuje w tym samym kroku 1/60 s co jazda i silnik zasad.
- Cele jazdy, odbioru i dostawy, limity misji i etapu, checkpointy, porażka po czasie lub po trzech werdyktach `major`. Powrót zachowuje czas i werdykty. Surowy wynik zawiera czas, `par_s`, dobre nawyki, werdykty i kwalifikację do premii za czas.
- WAW-T-01 dostępny z menu w Miasteczku. Ćwiczenie prowadzi od zapięcia kasku przez dojazd do skrzyżowania aż do mety po poprawnym zatrzymaniu na STOP. HUD pokazuje cel, kierunek, odległość i pozostały czas.
- Wyzwalacze zdarzeń działają na nazwanych strefach i POI. Dialogi, powtórka, biblioteka zdarzeń i trasy kampanii pozostają w M4b–M4d. Naliczanie punktów i gwiazdek należy do M5.

## M4b — dialogi i SzprychaApp (#23)

- Dialogi i postacie są danymi z `content/dialogi/`. Zod waliduje strukturę oraz powiązania z misjami, regułami i postaciami. Przy buildzie sprawdzane są też tłumaczenia oraz arkusze portretów 64×64 z pięcioma emocjami.
- WAW-T-01 ma dialog otwierający i końcowy po udanym przejeździe. Sierżant Ola zapowiada nowe reguły przed jazdą, po jednym zdaniu na regułę. Gra zapamiętuje zapowiedzi i zaliczone zlecenia lokalnie. Dialog obsługuje klawiaturę, pada i dotyk.
- SzprychaApp w HUD-zie pokazuje odblokowane zlecenia na bieżącej mapie. Otwarcie wymaga pełnego zatrzymania, a próba w ruchu wyświetla wskazówkę MAN-11. Pełny system progresji należy do M5.

## M4c — stop-klatka i zdarzenia (#24)

- „UPS!” pokazuje ostatnie 5 s ruchu gracza i agentów z bufora próbek przy 60 Hz. Stop-klatka wskazuje uczestnika, strefę lub znak, podaje jedno zdanie z bazy przepisów i pozwala wrócić do checkpointu. Podświetlenie pulsuje przy 2 Hz i respektuje ustawienie ograniczonego ruchu.
- Osiem zdarzeń drogowych i wymuszane ćwiczenie STOP w WAW-T-01. Losowanie jest deterministyczne i ma interfejs wag dla M5. Wymuszone zdarzenia działają także w misjach z wyłączonym ruchem tła.
- Testy pokrywają zawijanie i odtwarzanie historii, wszystkie zdarzenia headless, walidację powiązań z regułami, obsługę kolejki wymuszonej oraz przejazd WAW-T-01 w Chromium.
- Pomiar jak w M3a w Chromium headless (WebGL, 1280×720, CPU 4×, trzy przejazdy na wariant). Mediany średniej liczby klatek wyniosły 39,49 FPS na `main`, 39,12 FPS z historią 5 s i 38,79 FPS z pojedynczą próbką w tej samej implementacji. 95. percentyl czasu klatki wyniósł 33,4 ms dla wszystkich wariantów. Pomiar obejmował jazdę z pominięciem pauzy na lekcję i nie wykazał spadku FPS od zapisu historii. Wynik dotyczy środowiska headless.

## M4d — akt 1 Warszawy (#25)

- SzprychaApp prowadzi od WAW-T-01 do WAW-A1-06. Przegląd roweru i pierwsze kursy na Pradze pochodzą z PR #29. Most z DDR i Starówka dodają wyścig punktowy z Turbo, dostawę z paskiem wstrząsów oraz zdjęcie znaku prowadzące do pierwszej wskazówki Zakłócacza.
- Skróty są w dwóch z siedmiu zleceń: B-1 w WAW-A1-03 i B-2 w WAW-A1-04. Test na `content/balans.yaml` porównuje wyniki i maksymalny możliwy zysk czasowy po karze. Naruszenia są obsługiwane przez standardowe stop-klatki.
- Przejazdy headless obejmują cały akt. Playwright sprawdza kolejność odblokowania, stop-klatkę i wznowienie po B-1, wynik wyścigu, premię za płynność, zdjęcie i zapis ukończenia po przeładowaniu.
- Misje na fragmencie mapy są krótsze niż 2–5 min z docs/03. Trasy zostaną wydłużone w M6. Pełny Album Znaków, gwiazdki i progresja punktowa pozostają w M5.

## Grafika 2/3 — sprite’y uczestników ruchu (#31)

- Dodano atlasy rowerzysty i pieszych z gotowymi kierunkami, kolor kasku wybierany w menu, animowane światła pojazdów oraz tramwaj z dwoma segmentami. Wrocław ma przygotowane malowanie tramwaju do użycia na przyszłej mapie.
- Testy sprawdzają bajtową powtarzalność PNG, zgodność z manifestem, klatki kierunków i świateł oraz piksele obu gestów w scenie jazdy.
- Sprawdzono testowy Pałac Kultury i pojedyncze bloki o wysokości do 32 pięter. Schodkowa sylweta Pałacu wynika z pięciu brył zadanych w mapie.

## #37 — skala pojazdów i tramwaju

- Sprite’y ruchu korzystają z klatek atlasu w skali 1:1. Symulacja liczy obrysy, odstępy i zatrzymania z wymiarów w metrach, a kolizje z graczem wykorzystują skalę bieżącej mapy.
- Przesunięto przystanek bez wysepki w Miasteczku, przejście przy światłach na tej mapie oraz przejście przy bazarze w Warszawie, aby pojazdy mogły je zwolnić przed linią zatrzymania.
- Po dołączeniu #34 wyłagodzono łuki wjazdu i zjazdu z nasypu przy rondzie, żeby obrysy aut mieściły się na osobnych pasach.

## Grafika 3/3 — światło, pogoda i HUD (#32)

- Warstwa nocna z lampami, reflektorami, oknami i neonami, deszcz z kałużami, dym, gołębie, konfetti i ślad serii. Tryb uproszczony i statyczne warianty dla systemowego ograniczenia ruchu.
- HUD pokazuje punkty, serię, Uwagę Drogówki, stan wyposażenia, zegar i kierunek celu. Sterowanie i jakość grafiki można zmienić w pauzie. Punkty, seria, rekord i Uwaga Drogówki korzystają z progresji z #38. Rekord można sprawdzić w pauzie.
- Ustawienia deszczu i podgląd nocy działają w warstwie graficznej. Śnieg i mgła pozostają w zakresie późniejszego szlifu.

## M5 — progresja

- M5a dodał punktację, Serię Bezpieczeństwa, Uwagę Drogówki, gwiazdki i różnicowe nagrody za wynik misji. Testy porównują oznaczone skróty z legalnymi przejazdami.
- M5b przeniósł postęp z localStorage do IndexedDB i dodał XP, rangi, mastery, Mapę Umiejętności oraz lokalne rekordy. Werdykty są zapisywane partiami co 5 sekund symulacji i przy zdarzeniach cyklu życia.
- M5c rozszerza ten zapis o Album Znaków, osiągnięcia, trzy wyzwania dzienne od rangi Kurier oraz kolekcję naklejek. Zdjęcie z WAW-A1-06 trafia do Albumu. W wolnej jeździe można fotografować nowe znaki po zatrzymaniu poza jezdnią i zejściu z roweru.
- Wyzwania utrwalają zestaw na bieżący dzień lokalny. Pominięcie dnia nie wpływa na zdobyte nagrody. Kazik proponuje przerwę po 30 minutach aktywnej gry. Czas można zmienić w menu.
- Pełny Album wymaga znaków z kolejnych map. Wyzwanie tygodniowe miasta dodano w M12. Przyszłe kolekcje oraz plac, quiz i egzamin będą dostępne wraz z odpowiednimi systemami w kolejnych etapach. Rankingi online pozostają w M10.

## M6a — Warszawa

- Generator dołącza Śródmieście, Powiśle z Bulwarami oraz Łazienki i Mokotów do istniejącej mapy z Pragi, mostu i Starówki.
- Warszawa obejmuje 13/13 sytuacji w [raporcie pokrycia](docs/coverage.md). Testy tras referencyjnych zachowują werdykty aktu 1. Dwie próby headless po 10 minut symulacji obejmują auta, tramwaj, pasażera, pieszych i rowerzystę.
- Misje na nowych odcinkach oraz ćwiczenia pierwszej pomocy pozostają w kolejnych częściach M6. Wrocław nie ma jeszcze osobnej mapy.

## M6b — kampania Warszawy (#50)

- Dwa samouczki i 18 zleceń głównych prowadzą od Pragi do finału na Stadionie Narodowym. Dodano dialogi, trasę finału, osiedlowe łączniki i wydłużone trasy aktu 1 z checkpointami.
- Warszawa ćwiczy moduły M01–M07. Nocny kurs zaczyna się od przygotowania kasku i świateł, a scena z Turbo uczy zabezpieczenia miejsca, wezwania pomocy i reakcji z dorosłym.
- Konwój rusza po awarii sygnalizacji i stosuje się do poleceń Oli. Oznaczony nielegalny skrót odbiera premię za czas zarówno graczowi, jak i Turbo.
- Zlecenia poboczne, plac i Licencja Szprychy pozostają w późniejszym zakresie. Scena pierwszej pomocy jest ćwiczeniem wyborów bez limitu czasu.

## M7a — plac manewrowy

- Plac dostępny z menu głównego i Miasteczka Ruchu Drogowego. Trening obejmuje wybrane ćwiczenie lub wszystkie sześć. W Arcade czyste przejazdy walczą o medale, a profil przechowuje czasy i odtwarza na torze najlepszy przejazd.
- PLAC-01…06 mają osobne detektory i testy scenariuszowe. Wynik to suma punktów ułamkowych z progiem 90%. Geometria, porady Sierżant Oli i balans są w danych, a po sesji gra zachęca do ćwiczeń na rowerze.
- `npm run benchmark:plac` mierzy płynność jazdy w Chromium z CPU 4× przy uruchomionym serwerze gry. Test Playwright zapisuje zrzut w `test-results/plac.png`. Raport pokrycia zawiera reguły typu `plac`.
- Weryfikacja kryteriów szkolnego egzaminu pozostaje otwarta.

## M7c — egzamin próbny i Licencja Szprychy (#61)

- Egzamin w menu łączy 25 pytań z quizu M7b, sześć elementów placu i trasę kontrolną w mieście ukończonej kampanii. W próbie generalnej Sierżant Ola omawia każdy element placu. Trening placu rozwija opanowanie M08.
- Po zaliczeniu finał odblokowuje rangę Legenda Szprychy i złoty dzwonek. Certyfikat można ponownie otworzyć z menu egzaminu, wydrukować lub zapisać jako PDF przez przeglądarkę. [Certyfikat](docs/screenshots/61-m7c-certyfikat.png)
- Build wykorzystuje pamięć offline M7b. Po pierwszym pobraniu zasobów test Playwright odcina sieć, przeładowuje stronę i sprawdza teorię, plac, przejazd, przyznanie nagrody, wydruk i ponowne otwarcie certyfikatu. Instalowalna PWA i platformy mobilne pozostają w M9.

## M10 — rankingi online i panel klasy

- M10a dodał Strefę Rodzica z bramką i lokalnym profilem. M10b dodał opcjonalny serwer rankingów, a M10c połączył go z grą, w tym z kolejką wyników offline i usuwaniem profilu.
- M10d dodaje osobny panel web pod `/nauczyciel.html`. Nauczyciel może utworzyć konto i klasy, zamknąć lub zmienić kod, wyzerować ranking i usunąć klasę albo konto. Etykiety nicków są zapisywane wyłącznie w przeglądarce nauczyciela.
- Rodzic zatwierdza dołączenie kodem w Strefie Rodzica. Członkowie widzą wygenerowane nicki, XP i opanowanie modułów. Rodzic może opuścić klasę także po wyłączeniu synchronizacji. Gra działa offline, a udział jest domyślnie wyłączony.
- Po resecie ranking klasy liczy przyrost względem ostatnich zsynchronizowanych wartości. Postęp w grze i rankingi publiczne działają dalej według własnych zasad.
- Do wydania pozostały decyzje o hostingu, domenach, obsłudze e-maili nauczycieli, deklaracjach sklepowych i publikacji dokumentów prawnych. [Lista dla wydawcy](NOTES_FOR_HUMAN.md#m10d--przed-wydaniem-panelu-nauczyciela-wojtek)

### #198 — Stała kamera i kolizje ze ścianami

- Kamera „Z kierownicy — zawsze” pozostaje aktywna również przy prowadzeniu roweru, starcie misji i powrocie do punktu kontrolnego. V pokazuje wybrany tryb, a ustawienie „Kamera” jest dostępne bezpośrednio w pauzie. Profil v13 przenosi włączone `handlebarView` do `always`.
- Ukośne uderzenie pozwala jechać wzdłuż ściany. Po czołowym uderzeniu rower w 0,3 s cofa się do 1,5 m, jeśli miejsce jest bezpieczne. Przez kolejne 0,4 s można skręcać, ale rower nie przyspiesza. Kamera odsuwa się od fasady. W miejscu można skręcać z pełną szybkością.
- Po 1 s blokady gra szuka wolnej drogi lub ścieżki do 5 m od roweru, bez zawracania. Gdy nie ma bezpiecznego przejścia, ponawia próbę po 0,25 s. Wymuszone przesunięcia nie dodają dystansu rankingowego ani ocen manewru.

### #305 — komentarz DJ-a Dzwonka po misji

- Po ukończeniu misji fabularnej, zlecenia dnia lub zlecenia miasta ekran wyniku pokazuje jedną kwestię DJ-a Dzwonka z portretem. Po porażce kwestia pojawia się pod wskazówką Sierżant Oli. Samouczek i egzamin nie mają tego komentarza.
- Kwestię wybiera `src/progression/djComment.ts` bez Phasera i losowości. Ziarnem jest id misji i numer przejazdu w sesji. Kategorie to przejazd bez błędów, dobry nawyk z nazwą reguły z `content/przepisy.yaml`, błędy (zachęta do wskazówki i ponownej próby) oraz porażka. Błąd poważny, drobny, nielegalny skrót, upadek do wody i powrót po pominiętym nawyku wykluczają kategorie z pochwałą. Numer przejazdu liczy licznik w sesji gry, więc po uruchomieniu gry pierwszy przejazd misji dostaje tę samą kwestię.
- 16 kwestii jest w `i18n/pl.json`. Lektor dostał 12 z nich do nagrania (#93), do tego czasu widać napis.

### #314 — Aleja znaków w Miasteczku (M26b)

- 28 znaków Albumu bez prawdziwej sytuacji drogowej w grze (A-1 … S-7) dostało plansze edukacyjne w „Alei znaków”: drewniane tablice z oknem, kodem i nóżkami, na chodnikach wokół bloku obok startu samouczka, w kolejności grup A, B, C, D, T, P, S, między tablicami nagłówkowymi „Aleja znaków”, których nie da się sfotografować. Tam, gdzie chodnik na to pozwala, plansze wychylają się nad trawnik, z dala od jezdni. Razem z M26a każdy z 55 kodów `content/znaki.yaml` ma miejsce do sfotografowania, więc „Kolekcjoner” jest osiągalny.
- Plansze to osobna warstwa mapy `exhibits` (`WorldModel.exhibits`, same dane). Nie trafiają do `world.signs` i nie czytają ich detektory, misje, ruch NPC ani walidacja tras. Fotografuje się je jak znaki (`nearbyPhotoSubject`): pieszo, przy prędkości 0, z chodnika, poza przejściem.
- `validate:content` przerywa build, gdy kod z Albumu nie ma miejsca do sfotografowania albo gdy plansza wychodzi poza chodnik, strefę pieszą lub ścieżkę parkową albo stoi na przejściu. Podpowiedź Albumu: „Miasteczko ruchu – Aleja znaków”.

### #317 — audyt dostępności po M26

- [Audyt](docs/AUDYT_DOSTEPNOSCI.md#uzupełnienie-audytu-po-m26) objął Album Znaków i Aleję znaków. Widok z kierownicy nie pokazywał plansz Alei. Teraz plansza ma tam szerokość znaku (1,05 m) i dłuższe nóżki, a kod widać nad kierownicą. Rysunek plansz trafił do wspólnego modułu `src/render/exhibitBoardArt.ts`.
- Pas z kodem i napis tablic nagłówkowych korzystają z atramentu i bieli palety. Nocą kontrast kodu wzrósł w widoku z góry z 3,17:1 do 4,49:1, a w widoku z kierownicy z 2,42:1 do 3,24:1. Progi sprawdza `tests/exhibit-boards.test.ts`.
- Kafle Albumu można wybrać klawiszem Tab i krzyżakiem pada. Mają widoczną ramkę i nie chowają się pod nagłówkiem panelu. Czytnik odczytuje kod, opis wyglądu znaku z `quiz.signAlt` i podpowiedź „Gdzie szukać”. Kod nieznalezionego znaku ma rozmiar tekstu do czytania. Sylwetka ma 48 px i kontrast powyżej 4,5:1. Na wąskim telefonie Album ma jedną kolumnę, więc podpowiedzi nie dzielą słów.
- Pełny opis sklepu wspomina 55 znaków w Albumie i Aleję znaków. Kwestie lektora bez zmian. Zrzuty w `docs/screenshots/317/`.

### #323 — miernik spadku błędów w Strefie Rodzica

- Miernik z [docs/01](docs/01_wizja_i_zakres.md#mierniki-sukcesu): profil v24 zapisuje w `firstSituations` wyniki pierwszych 10 werdyktów każdego przepisu z jazdy (`{ n, bad }`, maska bitowa pomyłek). Kolejne werdykty nadal zmieniają mastery, ale nie zapis. Migracja z v23 zachowuje profil bez zmian i zaczyna od pustego zapisu. Uszkodzony zapis przepada bez resetu profilu.
- `src/progression/errorDrop.ts` (bez Phasera) liczy błędy w sytuacjach 1–5 (A) i 6–10 (B) oraz spadek (A−B)/A dla przepisów z A>0. Próg `postep.spadek_bledow_min` (0,5) jest w `content/balans.yaml`. Agregat to odsetek takich przepisów, w których spadek osiągnął próg.
- [Strefa Rodzica](docs/09_prywatnosc_sklepy.md#spadek-błędów-w-regule-323) pokazuje sekcję „Uczy się na błędach”: do 3 przepisów z największym spadkiem z opisem `dla_dziecka`, agregat albo jedno zdanie, gdy danych jest za mało. Dane nie trafiają do rankingów ani klasy, co sprawdza test klienta rankingów.

### #333 — GDZIE-02 a przecięcie pasa w poprzek

- Na pasie rowerowym GDZIE-02 zgłasza błąd tylko wtedy, gdy rower jedzie przeciwnie do kierunku pasa (odchylenie od przeciwnego kierunku do 45°), tak samo jak na jezdni z D-3. Przecięcie pasa w poprzek, np. z chodnika przez kontrapas przy wylocie Nadodrza (WRO-B-08), nie jest jazdą pod prąd. `followsBikePath` i GDZIE-01 bez zmian.
- Nowe scenariusze w `tests/rules/m3c-part2.yaml`: przecięcie w poprzek bez błędu i ukośna jazda pod prąd z błędem `minor`.
