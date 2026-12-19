# Audyt dostępności gry — wydanie 2/2

23.11.2026 · [Zgłoszenie #122](https://github.com/wtomaszewski/szprycha/issues/122)

## Lista kontrolna i wyniki

| Sprawdzenie          | Wynik                                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ekrany DOM           | Playwright otwiera menu główne, wybór miasta, SzprychaApp, pauzę, dialog fabularny, stop-klatkę, „OBLAŁEŚ!”, wyniki misji, quiz, egzamin, Album Znaków, Mapę Umiejętności, Strefę Rodzica, Ustawienia, O grze, Pomoc, samouczek, Plac manewrowy, Osiągnięcia i Wyzwania dzienne. Skan axe sprawdza reguły WCAG A/AA. Asercje Playwright sprawdzają role, dostępne nazwy i polski język dokumentu. |
| Kontrast             | Axe sprawdza tekst tam, gdzie może wyliczyć tło. Asercje palety sprawdzają minimum 4,5:1 dla podstawowego tekstu, drugoplanowego tekstu i kolorów akcentów oraz 3:1 dla obramowań. Osobne pomiary obejmują obrys fokusu, ikonę HUD i strzałkę celu.                                                                                                                                               |
| Klawiatura i pad     | Tab i Shift+Tab przechodzą po widocznych kontrolkach. Testy sprawdzają kolejność, zawijanie fokusu w oknach modalnych i jego powrót po zamknięciu, także w zagnieżdżonym dialogu. Scenariusz pada przechodzi od menu do wyboru miasta, telefonu i ustawień pauzy.                                                                                                                                 |
| Czytnik ekranu       | Testy sprawdzają nazwy i opisy w drzewie dostępności Chromium. Punkty, zegar, prędkość i pozycja celu są dostępne na żądanie. Seria i Uwaga Drogówki zgłaszają zmianę wartości. Stop-klatka oraz „OBLAŁEŚ!” mają opis zawierający przyczynę i wskazówkę.                                                                                                                                          |
| Tekst 200%           | Testy podwajają rozmiar fontu bazowego i sprawdzają szerokość audytowanych dialogów. Przy widoku 844 × 390 sprawdzają podwojenie tekstu, przewijanie i dostęp do ostatniego przycisku w Ustawieniach i O grze.                                                                                                                                                                                    |
| Ruch, napisy i kolor | Testy uruchamiają osobno preferencję systemową i „Mniej efektów”. W obu wariantach pieczątka jest statyczna, a konfetti i automatyczna powtórka wyniku są wyłączone. Kwestie lektora i porady radia są dostępne wizualnie. Położenia lamp i znaki stanów odróżniają komunikaty także przy zaburzonym rozpoznawaniu kolorów.                                                                       |

Testy audytu są w [tests/e2e/accessibility.spec.ts](../tests/e2e/accessibility.spec.ts) i uruchamiają się w istniejącym zadaniu **Web quality**. Lokalnie można uruchomić sam audyt poleceniem `npm run test:e2e -- tests/e2e/accessibility.spec.ts`. Narzędzia axe są wyłącznie zależnościami testowymi. [Rejestr licencji](LICENCJE.md)

## Naprawione pozycje

- Tab wrócił do nawigacji po interfejsie jazdy. M otwiera telefon i po zamknięciu fokus wraca do przycisku, który go otworzył. Obrys w kolorze z palety obejmuje przyciski, odnośniki, pola i sekcje rozwijane. Pad ma widoczny fokus także po wcześniejszym użyciu myszy.
- D-pad i A obsługują menu i dialogi. D-pad zmienia także listy, suwaki i karty. Strefa Rodzica ma opcję złożenia kodu klasy padem.
- HUD dopowiada kierunek świata i odległość, a kask i światła mają widoczne oznaczenia stanu. W stop-klatce opis przyczyny korzysta z nazwy reguły. Napisy porady radiowej pozostają w regionie statusu.
- Tekst uwzględnia ustawienia przeglądarki dzięki jednostkom względnym. Wyniki misji przewijają treść i przyciski w jednym obszarze. Obramowania głównych kontrolek są jaśniejsze.
- Sygnał S-1 zmienia położenie aktywnej lampy. Sygnał zamkniętego przejazdu i przejścia ma dodatkową kreskę. „Mniej efektów” i preferencja systemowa zatrzymują pulsowanie sygnalizacji kolejowej, świateł pojazdów uprzywilejowanych i kierunkowskazów w grze. Stop-klatka zachowuje bazowy zoom.

## Odłożone i ograniczenia weryfikacji

- Odczyt głosem na fizycznym urządzeniu wymaga próby z NVDA, VoiceOver lub TalkBack. Chromium potwierdza strukturę, nazwy, opisy i parametry regionów live. Gamepad API jest symulowane w testach. Weryfikacja fizycznego pada i mobilnych WebView wymaga sprzętu.
- Skan obejmuje interfejs DOM. Dla graficznych sygnałów na płótnie sprawdzono położenie i kształt na zrzutach. Pełna jazda oparta wyłącznie na czytniku ekranu wymaga osobnego projektu nawigacji po świecie gry.

## Zrzuty

| Sprawdzenie                  | Przed                                      | Po                                   |
| ---------------------------- | ------------------------------------------ | ------------------------------------ |
| Fokus i obramowania menu     | [Przed](screenshots/122-menu-przed.png)    | [Po](screenshots/122-menu-po.png)    |
| Tekst 200% w O grze          | [Przed](screenshots/122-tekst-przed.png)   | [Po](screenshots/122-tekst-po.png)   |
| Położenie aktywnej lampy S-1 | [Przed](screenshots/122-swiatla-przed.png) | [Po](screenshots/122-swiatla-po.png) |

## Małe telefony

Emulacja dotyku w Chromium obejmuje 640 × 360 i 360 × 640 px, z asymetrycznymi marginesami na wycięcie ekranu i pasek gestów. Każdy rozmiar sprawdzono ze standardowym tekstem i zwykłym kontrastem oraz z bardzo dużym tekstem i wysokim kontrastem. Test otwiera quiz z B-2 i T-22, błędną odpowiedź, bramkę i ustawienia Strefy Rodzica, ustawienia gry, wybór miasta, nocny HUD i długie wyniki misji.

Test mierzy rzeczywisty obszar dotykowy przycisków, list wyboru, suwaków i etykiet pól wyboru po przewinięciu. Każdy mieści się w obszarze bezpiecznym, ma co najmniej 44 × 44 px i odbiera dotyk w środku. Pomiary kontrastu porównują tekst, ikony i obrysy fokusu z pikselami ich tła na zrzucie. Najniższy odczyt wyniósł 6,66:1 w zwykłym kontraście i 15,77:1 w wysokim kontraście. Raport Playwright zapisuje odczyty dla każdego wariantu. [Zgłoszenie #111](https://github.com/wtomaszewski/szprycha/issues/111) · [Test Playwright](../tests/e2e/small-phone.spec.ts)

Zrzuty obejmują początek i koniec przewijanych wyników. Polecenie `UPDATE_SMALL_PHONE_SCREENSHOTS=1 npm run test:e2e -- tests/e2e/small-phone.spec.ts` odtwarza zrzuty. [Zrzuty małych telefonów](screenshots/male-telefony-111/)

## Nowe mapy

25.11.2026 · [Zgłoszenie #176](https://github.com/wtomaszewski/szprycha/issues/176)

| Obszar | Sprawdzenie i poprawki |
| --- | --- |
| Wybór mapy | Wolna jazda ma dziewięć pinezek, w tym Miasteczko ruchu. Kampania zawiera osiem miast. Test przechodzi po dziewięciu pinezkach klawiszem Tab także przy 844 × 390 px i tekście 200%. Powrót z wyboru mapy przenosi fokus na przycisk, który go otworzył. |
| Kolekcje | Gdańsk, Wieś i las, Poznań, Łódź oraz Zakopane mają nazwane liczniki w HUD-zie. SzprychaApp pokazuje też licznik i instrukcję zbierania. Scenariusze obejmują wybór miasta, otwarcie telefonu, zsiadanie, podejście do znajdźki, odpowiedź na zagadkę, komunikat o odpowiedzi i aktualizację licznika. Gdańsk sprawdzono klawiaturą, cztery pozostałe mapy padem przez symulowane Gamepad API. |
| Kampanie | Axe WCAG A/AA, nazwy i opisy, kolejność i zawijanie fokusu, kontrast palety oraz układ przy tekście 200% sprawdzono w rozmowach, zagadkach i wynikach misji. Stop-klatki obejmują wjazd na wiejski przejazd w trakcie przejazdu pociągu (MSC-01), wymijanie roweru cargo w Łodzi (MAN-14), przejście do wysepki w Poznaniu (PIER-10) i za szybki zjazd we mgle w Zakopanem (MAN-08). |
| Przejazdy kolejowe | Wiejski przejazd jest pasywny. Przed torami stoją A-10 z sylwetką lokomotywy i G-3 z krzyżem obrysowanym ciemną linią. Pociąg ma osobną sylwetkę na torach. Na aktywnym przejeździe w Warszawie znakiem ostrzeżenia jest jasny krzyż nad dwiema lampami. Przy „Mniej efektów” lampy świecą stale w fazie ostrzegawczej, co test sprawdza na dwóch klatkach. |
| Mgła i spadek | Na płótnie po lewej nad rowerem widać trzy poziome kreski oznaczające mgłę. Po prawej nad rowerem znajduje się ukośna strzałka ostrzegająca o spadku. Oba symbole są statyczne i mają jasny kształt na ciemnym tle. Test sprawdza ich położenie, piksele kształtów i kontrast. Preferencja systemowa wyłącza animację wyników, a „Mniej efektów” wyłącza też animację pieczątki nieudanej próby. |
| Zimny start i sklepy | Produkcyjna plansza PWA ma pusty tekst alternatywny. Komunikat o ładowaniu menu i pierwszej jazdy pojawia się w regionie `status`, a po załadowaniu znika. Materiały sklepowe #171 obejmują statyczne zrzuty i metadane. Audyt sprawdza też „O grze” oraz planszę PWA i pierwsze wejście do jazdy z #167. |

### Zrzuty przed i po

| Widok | Przed | Po |
| --- | --- | --- |
| Wybór mapy, 844 × 390 px | [Przed](screenshots/nowe-mapy-176/mapa-przed.png) | [Po](screenshots/nowe-mapy-176/mapa-po.png) |
| Podgląd kolekcji w SzprychaApp | [Przed](screenshots/nowe-mapy-176/kolekcja-przed.png) | [Po](screenshots/nowe-mapy-176/kolekcja-po.png) |
| Wiejski przejazd bez pociągu | [Przed](screenshots/nowe-mapy-176/kolej-wolna-przed.png) | [Po](screenshots/nowe-mapy-176/kolej-wolna-po.png) |
| Wiejski przejazd z pociągiem | [Przed](screenshots/nowe-mapy-176/kolej-zamknieta-przed.png) | [Po](screenshots/nowe-mapy-176/kolej-zamknieta-po.png) |
| Aktywny sygnał kolejowy i zamknięte zapory | [Przed](screenshots/nowe-mapy-176/kolej-sygnal-przed.png) | [Po](screenshots/nowe-mapy-176/kolej-sygnal-po.png) |
| Mgła i spadek w Zakopanem | [Przed](screenshots/nowe-mapy-176/mgla-zjazd-przed.png) | [Po](screenshots/nowe-mapy-176/mgla-zjazd-po.png) |
| Zimny start web przy wstrzymanym ładowaniu treści | [Przed](screenshots/nowe-mapy-176/start-przed.png) | [Po](screenshots/nowe-mapy-176/start-po.png) |

### Odłożone

- Fizyczny pad, odczyt komunikatów w NVDA, TalkBack lub VoiceOver i mobilne WebView wymagają prób na urządzeniach. Testy automatyczne sprawdzają nazwy i opisy w drzewie dostępności Chromium.
- Prowadzenie po świecie wyłącznie z czytnikiem ekranu pozostaje odrębnym zadaniem. Zrzuty i próbki pikseli obejmują wybrane sygnały na płótnie. Testy axe obejmują interfejs DOM.

## Wydanie 3

17.12.2026 · [#242](https://github.com/wtomaszewski/szprycha/issues/242) · baza `fb28c42` z #239, poprawki interfejsu `7e8331f`.

Chromium 156.0.8078.79, 844 × 390 px, rozmiar tekstu 200% ustawiony na elemencie `html`. [Scenariusze „Wydanie 3”](../tests/e2e/accessibility.spec.ts) używają axe z regułami WCAG 2.0 A/AA, 2.1 A/AA i 2.2 AA. Sprawdzają też język, nazwy, kontrast palety i przewijanie okien. W badanych stanach po poprawkach axe nie zgłosił naruszeń. **Wynik serii na `f3cd0a5` wyniósł 30/30** (6 nowych scenariuszy, 3 rozmiary ekranu z minimapą i egzamin offline, każdy po trzy razy).

| Ekran | Wynik |
| --- | --- |
| Wybór profilu przy starcie | Po utworzeniu drugiego profilu i restarcie Tab przechodzi kolejno przez oba kafelki i przycisk dodawania. Tytuł Legendy jest częścią nazwy pierwszego kafelka. Brak przewijania w poziomie. |
| Warsztat M15a | Fokus trafia na wybrany przedmiot. Tab i Shift+Tab zawijają się w katalogu i osobno w potwierdzeniu zakupu. Czytnik ma dostęp do ceny oraz salda przed i po. Domyślna akcja to anulowanie. Escape wraca do zakupu, a po zakupie fokus trafia na zakładanie przedmiotu. |
| Sezon i Legenda | Sprawdzono początkowy fokus, zawijanie między miastem a ostatnim z trzech zleceń, powrót do menu i ukrycie tytułu w ustawieniach. |
| Wyzwania tygodnia i dzienne | Nazwany region miasta i wskaźnik postępu. Tab prowadzi do quizu M03, Enter przenosi fokus na pytanie. Stała data i ziarno zapewniają ten sam zestaw wyzwań. |
| Strefa Rodzica i ustawienia | Po bramce rodzic wybiera 75% i blokuje tempo. Lista w ustawieniach jest nieaktywna i ma dostępne wyjaśnienie. Sprawdzono obie pętle fokusu, kolejność i przełączanie trybu dla daltonistów, minimapy, ograniczenia efektów i ukrycia tytułu, a także nazwy podpowiedzi i opis kamery. |
| HUD i kierownica | W obu widokach można przewijać sterowanie. W dwóch osobnych próbach, z „Mniej efektów” oraz z systemowym `prefers-reduced-motion: reduce`, telefon otwiera się bez animacji. Widok z kierownicy wyłącza minimapę. |
| Minimapa | Odczyt nazwy i opisu w wolnej jeździe oraz [na trasie misji](../tests/e2e/minimap.spec.ts) na komputerze i telefonie w obu orientacjach. Podczas [przejazdu egzaminacyjnego](../tests/e2e/exam.spec.ts) minimapa nie powstaje mimo zapisanej preferencji. |

Dodatkowo przeszło 11 testów w `context-hints.spec.ts`, `control-hint.spec.ts`, `ride-hints.spec.ts` i `tutorial.spec.ts`. Obejmują m.in. podpowiedź w widoku z kierownicy w trybie dla daltonistów, blokadę poziomu podpowiedzi i samouczek na dotyku oraz klawiaturze. Odtworzenie tych samych wejść z ikonami i bez nich oraz z wyposażeniem Warsztatu dało te same werdykty i punkty.

### Poprawione w #242

- SVG minimapy był ukryty przed czytnikiem. Ma teraz rolę obrazu, nazwę oraz opis kierunku jazdy, celu, punktu objazdu i dostępności trasy zależnie od sytuacji. Opis nie jest regionem live, więc zmiany kierunku nie wymuszają ciągłych komunikatów.
- Przewijana lista sterowania nie otrzymywała fokusu (`scrollable-region-focusable`). Ma widoczny fokus, a strzałki i spacja obsługują listę bez sterowania rowerem.
- Po dodaniu profilu przycisk pomijania samouczka wypadał poniżej ekranu. Panel przewija się w dostępnej wysokości. Test sprawdza widoczność całego przycisku i kliknięcie. [Przed](screenshots/242/samouczek-przed.png) · [Po przewinięciu do przycisku](screenshots/242/samouczek-po.png)

Odtworzenie serii z #242 w repozytorium (Chromium Playwright lub ścieżka w `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`)

```sh
npm run test:e2e -- --workers=1 accessibility.spec.ts minimap.spec.ts exam.spec.ts -g 'Wydanie 3|enables the minimap|earns, prints' --repeat-each=3
```

### Uzupełnienie audytu w [#260](https://github.com/wtomaszewski/szprycha/issues/260)

17.12.2026 · baza `cc9c617` · Chromium 156.0.8078.79. Zakres obejmuje klawiaturę, emulowany dotyk, drzewo dostępności i skany axe w oknach Warsztatu, Garażu, zagadek i Albumu. W zwykłej palecie kontrast żółtego nagłówka na granatowym tle wynosi 11,43:1, a na karcie znaku 7,40:1. Cyfry na znacznikach Garażu mają kontrast 11,43:1 na żółtym i 12,37:1 na turkusowym tle.

| Ekran | Sprawdzenie | Wynik |
| --- | --- | --- |
| [Warsztat M15b](../tests/e2e/accessibility.spec.ts) | Serce, Szron i Kometa przy tekście 200%. Tab i Shift+Tab w katalogu i potwierdzeniu, Escape, cena i oba salda. | Domyślnie aktywne jest „Anuluj”. Escape wraca do „Kup”. Po zakupach za 40, 60 i 90 żetonów status podaje kolejno 150, 90 i 0. Fokus trafia na „Załóż”, a po założeniu na „Zdejmij”. |
| [Garaż M17](../tests/e2e/garage.spec.ts) | Siedem punktów klawiaturą i dotykiem, 390 × 844 i 667 × 375 px. Tryb dla daltonistów, „Mniej efektów”, ręczne wyłączenie i upływ czasu. | Cele mają co najmniej `--tap-size` (44 × 44 px). Numer, nazwa i opis są dostępne po wybraniu punktu. Stan potwierdzają też kształt i znaczek ✓. Brak animacji w badanym oknie. „Bez limitu” ukrywa zegar i zachowuje przegląd. |
| [Zlecenia dnia i Sezon M17b](../tests/e2e/garage-orders.spec.ts) | Start oferty z przeglądem hamulca, przejście przez dialog i wejście do Garażu. | Czytnik ma informację o przeglądzie na przycisku startu. Fokus trafia na kask. Po przeglądzie można zrealizować zlecenie dnia. W Sezonie można poprawić błąd przed wyjazdem. |
| [Syrenki i krasnale M19](../tests/e2e/collections.spec.ts) | Podejście, zsiadanie, zagadka i wynik w Warszawie i Wrocławiu. Oba liczniki po ponownym otwarciu Albumu. | Fokus trafia na pytanie. Odpowiedzi są przyciskami. Po odpowiedzi „Ruszaj dalej” ma opis wyniku z wyjaśnieniem albo ciekawostką. Błąd nie dodaje figurki. Trafienie zmienia tylko odpowiedni licznik na 1/10 albo 1/100. |
| Mapa Umiejętności i Album Znaków | Porównanie „ę” w tytule mapy i „ą” w „A-7 · Ustąp pierwszeństwa” w grze przy 844 × 390 px. | W Press Start 2P przy 16 i 8 px ogonek trudno odróżnić od kropki pytajnika. Nagłówki korzystają z lokalnego VT323 w rozmiarze `--reading-large` (domyślnie 32 px). Oba skalują się z rozmiarem tekstu. |

### Poprawione w #260

- Warsztat ogłasza saldo po zapisie. Przy powiększeniu tekstu przewijanie zostawia miejsce na obrys przycisku.
- Garaż odróżnia „Usterka”, „Naprawiono” i „Sprawdzono”. Wybrany numer ma kwadratowy znacznik, a „Bez limitu” dodatkowy symbol. Komunikat Kazika pozostaje w drzewie dostępności na niskim ekranie. Powtórzenie tej samej odpowiedzi bez zmiany komunikatu nie aktualizuje ponownie regionu `status`.
- W obu listach zleceń opis przycisku startu zapowiada przegląd. W zagadkach wynik jest podany wprost przed objaśnieniem, także dla wcześniejszych kolekcji.
- Zmiana kroju dotyczy tytułu Mapy Umiejętności i nazw odkrytych znaków. Pliki fontów, ich glify oraz licencje pozostały bez zmian.

| Widok przy 844 × 390 px | Przed | Po |
| --- | --- | --- |
| Warsztat, fokus na „Kup”, tekst 200% | [Przed](screenshots/260/warsztat-przed.png) | [Po](screenshots/260/warsztat-po.png) |
| Garaż, odblask i „Bez limitu” | [Przed](screenshots/260/garaz-przed.png) | [Po](screenshots/260/garaz-po.png) |
| Wynik zagadki syrenki | [Przed](screenshots/260/wynik-przed.png) | [Po](screenshots/260/wynik-po.png) |
| Mapa Umiejętności | [Przed](screenshots/260/mapa-przed.png) | [Po](screenshots/260/mapa-po.png) |
| Karta znaku A-7 | [Przed](screenshots/260/album-przed.png) | [Po](screenshots/260/album-po.png) |

Aby powtórzyć kontrolę z #260 wraz z testami wspólnego okna zagadek, uruchom w katalogu projektu

```sh
npm run test:e2e -- --workers=2 accessibility.spec.ts garage.spec.ts garage-orders.spec.ts collections.spec.ts workshop.spec.ts gdansk.spec.ts -g 'M15b|ogoneks|workshop|Kazik|buys and equips|inspection|garage fits|reflector|WAW-T-02|collect and restore|season allows|dialog, kolekcja|saves amber|Album, Mapa'
```

### Uzupełnienie audytu w #263

Warszawa, bulwary, Chromium 1280 × 720. W obu kamerach porównano zwykłą paletę, tryb dla daltonistów, noc, lekki deszcz i „Mniej efektów” osobno oraz cztery opcje razem.

| Ekran | Sprawdzenie | Wynik |
| --- | --- | --- |
| Jazda i zapowiedź misji | PIER-04 w podpowiedzi, na pasku z rolą `status` i w nazwie odznaki | Wspólna wskazówka wymienia pieszych oraz osoby na rowerach i hulajnogach. Tytuł opisuje manewr. |
| Stop-klatka i powtórka | Tytuł, wyjaśnienie i rodzaj uczestnika | Oba okna korzystają z poprawionych tekstów `RuleFeedback`. Bufor zachowuje `escooter`. GDZIE-08 ma neutralny tytuł „Jazda obok siebie”. |
| Wyniki i powtórka dobrego nawyku | Udany skręt przy hulajnodze | Pochwała PIER-04 opisuje ustąpienie pierwszeństwa. Dawniej wskazywała tylko pieszego. |
| Lektor | Zgodność tekstu i nagrania | Wspólna kwestia `dialogi.reguly.PIER-04` czeka na ponowne nagranie. Niezgodny hash wyklucza odtworzenie starej wersji. |
| Z góry | Kształt na ciemnej drodze rowerowej | Poszerzono jasną poprzeczkę kierownicy i podkreślono brzegi podestu. Widać je także nocą. |
| Z kierownicy | Odróżnienie od pieszego i rowerzysty bez polegania na kolorze stroju | Jasna litera T, stojąca pozycja i małe koło wyróżniają hulajnogę. Z boku widać jasny podest. |
| F3 i minimapa | Nazwa uczestnika i licznik | F3 liczy „hulajnogę” oddzielnie od rowerzystów. Minimapę zasilają pozycja gracza, cel i objazd, bez listy uczestników AI. |

Zrzuty z gry przed i po zmianie. Test Playwright `escooter.spec.ts` podaje do interfejsu przykładowy werdykt PIER-04 z identyfikatorem aktywnej hulajnogi. Porównanie werdyktów detektorów dla obu pojazdów jest osobnym testem w `tests/rules/scenarios.test.ts`.

| Widok | Przed | Po |
| --- | --- | --- |
| Z góry, PIER-04 | [Przed](screenshots/263/gora-przed.png) | [Po](screenshots/263/gora-po.png) |
| Z kierownicy, PIER-04 | [Przed](screenshots/263/kierownica-przed.png) | [Po](screenshots/263/kierownica-po.png) |
| Z góry nocą | [Przed](screenshots/263/gora-noc-przed.png) | [Po](screenshots/263/gora-noc-po.png) |
| Z kierownicy nocą | [Przed](screenshots/263/kierownica-noc-przed.png) | [Po](screenshots/263/kierownica-noc-po.png) |

### Proponowane zgłoszenia i ograniczenia

1. **Uzupełnić i odświeżyć nagrania lektora.** `npm run voice:check` zgłasza brak 428 plików (214 z 850 kwestii w dwóch formatach, w tym 36 zapowiedzi tygodniowych) oraz 8 nieaktualnych nagrań. Po nagraniu zweryfikować odsłuch, rozmiar i `voice:check -- --strict`.
2. **Sprawdzić odczyt na urządzeniach.** Potwierdzić częstotliwość i zrozumiałość opisu trasy i objazdu, salda, komunikatów Kazika i wyników zagadek z TalkBack oraz VoiceOver w WebView. Automaty obejmują DOM i dostępne nazwy w Chromium. Nie weryfikują odczytu głosowego ani całej grafiki na płótnie.

### Uzupełnienie audytu w M20

| Ekran | Sprawdzenie | Wynik |
| --- | --- | --- |
| Alejka z pawiami (WAW-B-02) | Ostrzeżenie przed wejściem na alejkę | Region `status` „Komunikat na trasie” podaje, że na alejce są piesi i pawie. Wskazówka o zatrzymaniu i prowadzeniu roweru ma wpis `trafficEvents.spacerowicze`. |
| Most (WAW-B-04) | Polecenie przed ruszeniem | Region `status` nazwany tytułem misji „Kibice na moście” poleca zsiąść i poprowadzić rower. Przy zmianie celu lektor dostaje tę samą kwestię z manifestu (`misje.WAW-B-04.cel2`). |
| Dojście do planetarium (WAW-B-06) | Ostrzeżenie na wspólnej drodze | „Komunikat na trasie” zapowiada widzów i przypomina o ustąpieniu im oraz prowadzeniu roweru. Wpis lektora to `trafficEvents.widzowie`. |
| [Porażka w tłumie](screenshots/272/tlum.png) | Ponowne wejście na rower wśród kibiców, opis okna, kontrast i „Mniej efektów” | Czytnik ma dostęp do powodu „Wjazd rowerem w tłum” i wskazówki „Zatrzymaj się przed grupą i prowadź rower, aż ją miniesz.” Tekst ma kontrast 15,3:1 (#f4f4f4 na #1a1c2c). Nagłówek pojawia się bez animacji. |
| Widok z góry | Zwykła paleta, tryb dla daltonistów i podgląd nocy (F3) w każdej z trzech misji | Na tle płyt chodnika widać wachlarze pawi i kontur poruszającego się widza. Na kostce mostu wyróżniają się dwie trójki kibiców w szalikach. W nocy detale są ciemniejsze, ale sylwetki nadal można odróżnić od tła. |

[Test Playwright](../tests/e2e/warsaw-campaign.spec.ts) sprawdza regiony na trasie, nazwę i opis okna porażki, przyciski, brak animacji i kontrast w axe. Widoczność postaci oceniono na zrzutach z Chromium w rozdzielczości 1280 × 720. Testy obejmują drzewo dostępności i [manifest lektora](../assets/voice/manifest.json). Cztery kwestie związane ze strefami, w tym wskazówka po porażce, czekają na nagranie. Odsłuch z TalkBack i VoiceOver pozostaje do sprawdzenia na urządzeniach.

### Uzupełnienie audytu po M21–M23

| Ekran | Sprawdzenie | Wynik |
| --- | --- | --- |
| Wrocław, sześć skrótów z B-1 | Podejście do zakazu, wjazd rowerem i podsumowanie | Przy pierwszym zbliżeniu na 12 m do strefy „Komunikat na trasie” podpowiada objazd lub przeprowadzenie roweru. Poradę pomija ustawienie wskazówek dopiero na mecie. Po naruszeniu w regionie wyników można przeczytać o utracie szansy na trzecią gwiazdkę i premię za czas. |
| Wieś i las | Wymuszone zdarzenia na poboczu, przy torach, o zmroku, przy bramie i podczas pomocy | Wspólny pasek z rolą `status` wyświetla tekst zdarzenia. Pięć kwestii ma teraz wpisy w manifeście. |
| Wyścig i wyniki | Korek na moście, zatrzymanie przez Olę i nawrót nad Odrą | Region `status` „Turbo” podaje przyczynę. Na ekranie wyników nazwa grupy łączy opis skutku i ujemną liczbę punktów. |
| Eskorta | Powtórzenie błędu GDZIE-10 przez Franka | „Komunikat na trasie” opisuje błąd bez błysku. Grupa w podsumowaniu podaje liczbę powtórzeń. |
| Ślady gangu | Postój Kuby, sygnał ręką, odstęp i oddanie mapy | Osobny `status` „Kuba” informuje o czekaniu i kierunku skrętu. Przy zakręcie pasek przypomina o odstępie i sygnalizowaniu. Cel misji podaje warunek oddania mapy – postój na drodze dla rowerów do 2,5 m od Kuby. |
| Zoo | Sygnał cofania i zbliżenie do tyłu autokaru | Czytnik dostaje ostrzeżenie równocześnie z aktywacją sygnału w pobliżu. Osobna porada na pasku mówi, żeby zaczekać albo ominąć pojazd z daleka. |
| Dostawa WAW-B-01 | Napiwek Pani Haliny | Nazwa grupy w wynikach zawiera źródło i kwotę „Napiwek od Pani Haliny: +5 żetonów”. |

[Pościg](../tests/e2e/chase.spec.ts) i [autokar oraz skrót](../tests/e2e/wroclaw.spec.ts) sprawdzono w Chromium. Dla pościgu i autokaru testy używają okna 844 × 390, opcji „Mniej efektów” i trybu dla daltonistów. Na zrzutach z domyślną paletą oraz w podglądzie nocy (F3) widać podpis Kuby, szeroki dach i światła autokaru. Towarzysze jadą jeden za drugim wzdłuż drogi. Przy ocenie należy obserwować ich także przed pojawieniem się paska, który może na chwilę zasłonić część trasy na telefonie.

Tekst HUD i wyników ma kontrast 15,3:1 (#f4f4f4 na #1a1c2c), a komunikaty Turbo 11,4:1 (#ffcd75 na tym samym tle). Noc przyciemnia planszę, ale pozostawia tło paneli bez zmian. Komunikaty zachowują treść po ograniczeniu efektów i nie wymagają rozpoznawania barw. Testy obejmują DOM i dostępne nazwy. Odsłuch z TalkBack i VoiceOver wymaga sprawdzenia na urządzeniach.

[Kuba](screenshots/290/kuba-noc.png) · [Autokar](screenshots/290/autokar-noc.png) · [Eskorta](screenshots/290/eskorta-noc.png) · [Wynik po skrócie](screenshots/290/skrot-wynik.png)

W dodatkowej próbie z danymi przykładowymi na ekranie dotykowym 844 × 390 w Chromium sprawdzono trzy warianty panelu Turbo, potrącenia, napiwek i licznik eskorty. Wszystkie wiersze dało się przewinąć do widoku. Test kontrastu axe nie zgłosił naruszeń w panelu misji ani w oknie wyników.

#### Kwestie do nagrania po M21–M23

W [manifeście](../assets/voice/manifest.json) są teksty stałe. Po nagraniu każdej kwestii potrzebne są pliki OGG i M4A. Obecność w manifeście nie oznacza automatycznego odtwarzania wszystkich wierszy wyników.

- Skróty – `driving.shortcutHint`, `missionUi.illegalShortcut`, `missionUi.noShortcutBonus`.
- Wieś i las – `trafficEvents.cwiczenie_trasy`, `trafficEvents.przejazd_kolejowy`, `trafficEvents.kontrola_swiatel`, `trafficEvents.czytaj_oznakowanie`, `trafficEvents.po_zdarzeniu`.
- Turbo – `missionUi.turboNotice.korek`, `missionUi.turboNotice.ola`, `missionUi.turboNotice.nawrot`, `missionUi.turboPenalty.korek`, `missionUi.turboPenalty.ola`, `missionUi.turboPenalty.nawrot`, `dialogi.WAW-A3-06.skrot`, `dialogi.WRO-A3-04.skrot`.
- Pościg – `misje.WRO-A2-06.prowadz`, `misje.WRO-A2-06.czeka`, `misje.WRO-A2-06.lewo`, `misje.WRO-A2-06.prawo`, `misje.WRO-A2-06.odstep`, `misje.WRO-A2-06.cel1`.
- Autokar – `driving.coachWarning`, `driving.coachHint`.
- Do ponownego nagrania po zmianie tekstów – `dialogi.WAW-A1-04.koniec_tekst`, `dialogi.WRO-A2-06.start_tekst`, `dialogi.WRO-A2-06.koniec_tekst`.

Szablony do nagrania po podstawieniu wartości to `rules.escort` (reguła z `rules.escortHints` lub zapowiedzi), `missionResults.escort` (liczba błędów), `missionResults.halinaTip` (liczba żetonów) i `missionUi.turboLoss` (potrącone punkty). Czytnik dostaje pełne zdania z wartościami. Generator manifestu odrzuca teksty z niewypełnionymi polami.

### Skróty po M24

W Chromium sprawdzono 11 przejść z #292, #294 i #296 na emulowanym telefonie w poziomie (844 × 390, dotyk). W obu kamerach włączono „Mniej efektów” i tryb dla daltonistów. W Warszawie i Krakowie na potrzeby zrzutów ustawiono start przed wjazdem. W pozostałych misjach sprawdzono zwykły start.

We wszystkich próbach region `status` „Komunikat na trasie” zawierał pełną poradę `driving.shortcutHint`, zgodną z [manifestem lektora](../assets/voice/manifest.json). Tekst mieścił się w trzech wierszach. W grze wciąż brakuje nagrań tej kwestii w formatach OGG i M4A. Porada wymienia B-1 i podaje obie bezpieczne możliwości, więc gracz nie musi rozpoznawać koloru obwódki.

| Miasto / misja | Sprawdzenie | Wynik |
| --- | --- | --- |
| Warszawa · WAW-A1-02, WAW-A2-01 | Bazar i planetarium | Z góry i z kierownicy widać tarczę przy wjeździe. Porada mieści się między elementami sterowania. |
| Warszawa · [WAW-A3-03](screenshots/296/kolej-noc.png) | Wjazd od północy w podglądzie nocy F3 | Tarcza jest ciemniejsza, ale widać obwódkę i jasny środek w obu kamerach. Z góry pasek chwilowo zasłania wjazd z dalszej odległości. Przy zbliżeniu znak widać nad paskiem jeszcze przed zakazem. Tekst zachowuje jasność. |
| Kraków · KRA-A1-05, KRA-A2-01 | Za zebrą i na Kazimierzu | W obu kamerach widać B-1 przy przejściu i pełną poradę. |
| Łódź · LOD-A3-02, Poznań · POZ-A2-02, Zakopane · ZAK-A2-01 | Kadr na starcie przed odbiorem przesyłki | Z kierownicy krawędź kadru lub panel celu zasłaniały część znaku. Po cofnięciu startu na placu lub podjeździe cała tarcza mieści się w obu widokach. |
| Wieś i las · WIE-A1-01 | Przejście przy leśniczówce | B-1 jest widoczny na tle drzew w obu kamerach. |
| Wrocław · [WRO-A1-04](screenshots/296/ostrow.png), [WRO-A2-03](screenshots/296/bilet.png) | Oficyna na Ostrowie i magazyny na Południu | W obu kamerach widać znak przed wjazdem. [Test e2e](../tests/e2e/wroclaw.spec.ts) sprawdza poradę na Ostrowie przed naliczeniem kary. |

Żadna z tych misji nie zaczyna się nocą. Próba F3 sprawdza oprawę nocną bez zmiany reguł misji. Odsłuch z TalkBack i VoiceOver wymaga osobnego sprawdzenia na urządzeniach.

### Uzupełnienie audytu po #302

W Chromium sprawdzono drzewo dostępności, klawiaturę i zrzuty z emulacji dotyku. Test drzewa potwierdza nazwy przekazywane czytnikowi. Odsłuch na fizycznym telefonie z czytnikiem pozostaje do sprawdzenia.

| Miejsce | Sprawdzenie | Wynik |
| --- | --- | --- |
| Warsztat, lista | Nazwa kontrolki i czterech opcji, podgląd w trybie dla daltonistów | Natywna lista „Wygląd postaci · bezpłatnie” podaje kolor koszulki słowami (pomarańczowa, zielona, niebieska, różowa). Wybrana opcja ma stan zaznaczenia. Podgląd ma `aria-hidden="true"`. |
| Warsztat, klawiatura | Shift+Tab z pierwszej ramy, strzałki w dół i w górę, Tab | Fokus wraca na listę, strzałki zmieniają wybór i podgląd, Tab prowadzi do pierwszej ramy. Na ciemnym tle widać złoty obrys o grubości 3 px. |
| Warsztat, telefon | [360 × 640](screenshots/306/pion.png) i [844 × 390](screenshots/306/poziom.png), tekst domyślny i największy | W pionie koniec „Pomarańczowa koszulka” był obcięty. Lista zajmuje teraz cały wiersz, a przycisk przeglądu jest pod wypowiedzią Kazika. Po przejściu na listę widać razem etykietę, podgląd i pełną nazwę. Katalog przewija się osobno. |
| [Garaż, WAW-T-02](screenshots/306/garaz.png) | Kask na telefonie, tryb dla daltonistów i „Mniej efektów” jednocześnie | Kask zostaje na głowie. Dwa końce paska rozchodzą się na boki i mają jasne końcówki. Przycisk kasku i opis obu odpowiedzi przez `aria-describedby` zawierają „Pasek kasku jest rozpięty.” Tak jak przy innych częściach przeglądu, `status` przekazuje wypowiedzi Kazika, w tym powód blokady wyjazdu. |
| Warszawa, z góry | Cztery wyglądy przy tym samym starcie, noc z włączonymi światłami oraz dzienna ulewa | Na ciemnej jezdni widać kask z jasnym odbłyskiem i tylną lampkę. Koszulki są ciemniejsze niż za dnia, ale w każdym wariancie widać kolor na plecach. W deszczu kontur oddziela postać od mokrej drogi. |
| Warszawa, z kierownicy | Te same osiem prób po zmianie kamery | Rękawy były zawsze pomarańczowe. Teraz mają kolor i cień wybranej koszulki. Ciemny kontur i jasny mankiet odcinają ręce od tła. W tej perspektywie głowa gracza jest poza kadrem, a stan zapięcia pokazuje ikona kasku w HUD. |

## Uzupełnienie audytu po M25

[Miasteczko Ruchu Drogowego](05_mapy.md#ćwiczenia-w-miasteczku-m25a) obejmuje [13 z 13 sytuacji i 7 z 7 modułów](coverage.md). W wolnej jeździe sprawdzono dojazdy z [testu Miasteczka](../tests/e2e/miasteczko.spec.ts). Każda z dziewięciu porad trafiła do regionu `status` „Komunikat na trasie”. Teksty w [manifeście lektora](../assets/voice/manifest.json) są identyczne z wyświetlanymi. Lista nagrań M25a i M25b pozostaje aktualna.

W Chromium włączono łącznie „Mniej efektów”, tryb dla daltonistów i największy tekst. Widoki dotykowe to 844×390 oraz 640×360 i 360×640 z marginesami bezpiecznego obszaru z [testu małych telefonów](../tests/e2e/small-phone.spec.ts). Pełne teksty wszystkich dziewięciu porad mieściły się na ekranie. Znaki porównano z góry i z kierownicy przy 1280×720, za dnia i w podglądzie nocy F3. W wolnej jeździe mapa włącza zmrok po 90 sekundach.

| Miejsce / porada | Sprawdzenie | Wynik |
| --- | --- | --- |
| Mini-rondo · `driving.roundaboutHint` | Zachodni wlot, A-7 i C-12 | Okrąg ze strzałkami odróżnia się od odwróconego trójkąta. |
| Alejka przy szkole · `driving.sharedPathHint` | Wspólna droga C-13/C-16 | Piktogramy pieszego i roweru dzieli pozioma kreska. Z kierownicy całą tarczę widać wcześniej, przy samym wjeździe znika za prawą krawędzią kadru. |
| Strefa zamieszkania · `driving.residentialHint` | Wjazd D-40 | Widać jasne sylwetki na niebieskim tle. Porada przypomina o pieszych i limicie 20 km/h. |
| Koniec strefy · `driving.residentialExitHint` | Wyjazd D-41 | Po zmroku czerwona kreska zlewała się z niebieskim tłem. Jasne krawędzie przekreślenia wyróżniają wyjazd w obu kamerach. |
| Droga wewnętrzna · `driving.internalRoadHint` | Wjazd D-46 | Jasna prostokątna tablica odcina się od pobocza. |
| Koniec drogi wewnętrznej · `driving.internalExitHint` | Wyjazd D-47 | Widać przekreślenie tablicy. Porada przypomina o pieszych na chodniku. |
| Objazd · `driving.bikeBanHint` | B-9 i alternatywna droga C-13 | Ciemny rower na jasnym polu odróżnia zakaz od jasnego roweru na niebieskim tle. |
| [Kontrapas](screenshots/309/kontrapas.png) · `driving.contraflowHint` | B-2 z T-22 | Zmniejszenie ilustracji z Albumu gubiło koła roweru. W widoku z kierownicy tabliczka ma teraz prostokątny kształt i grubsze linie piktogramu. |
| [Plac przy szkole](screenshots/309/plac.png) · `driving.trainingAidHint` | Dojście do scenki M07 | Porada wskazuje miejsce zatrzymania i zapowiada ćwiczenie rozmowy z 112. |

### Pierwsza pomoc w wolnej jeździe

[Scenka M07](screenshots/309/pomoc.png) korzysta z czterech pytań WRO-A3-05. Po otwarciu okna fokus trafiał na pytanie, ale CSS ukrywał obrys. Teraz widać ramkę wokół pytania. Test sprawdza ponowną próbę po błędzie, wybór strzałkami i Enterem, krzyżakiem i przyciskiem A emulowanego pada oraz dotykiem. Po odpowiedzi fokus przechodzi na przycisk kontynuacji.

Pytanie jest dostępnym opisem okna dialogowego, a odpowiedzi mają nazwy zgodne z tekstem przycisków. Region `status` z wyjaśnieniem opisuje przycisk kontynuacji. Sprawdzono nazwy i opisy w Chromium. Odsłuch z TalkBack i VoiceOver wymaga urządzeń. Treść pytań pozostała bez zmian. PP-04 nadal czeka na konsultację (#7).

## Uzupełnienie audytu po M26

Album Znaków ma ilustracje wszystkich 55 znaków. Nieznalezione znaki mają sylwetki i podpowiedzi „Gdzie szukać”. 28 kodów można sfotografować tylko na planszach [Alei znaków](screenshots/317/plansze-daltonizm.png) w Miasteczku. Album sprawdzono w Chromium z włączonymi jednocześnie „Mniej efektów”, trybem dla daltonistów i największym tekstem. Widoki to 844×390 z [testu Albumu](../tests/e2e/album.spec.ts) oraz 640×360 i 360×640 z marginesami bezpiecznego obszaru z [testu małych telefonów](../tests/e2e/small-phone.spec.ts). Aleję sprawdzono z góry i z kierownicy przy 1280×720, za dnia, w trybie dla daltonistów i w podglądzie nocy F3. W wolnej jeździe Miasteczko włącza zmrok po 90 sekundach. Plansze i obsługę zdjęcia sprawdza [test Alei](../tests/e2e/aleja.spec.ts).

| Miejsce | Sprawdzenie | Wynik |
| --- | --- | --- |
| Album, kafle | Kod, podpowiedź i sylwetka przy największym tekście | Kod nieznalezionego znaku miał krój tytułów 8 px i nie rósł z tekstem. Teraz ma rozmiar tekstu do czytania (40 px przy największym). Kontrast kodu i podpowiedzi wynosi 10,28:1. |
| [Album, 360×640](screenshots/317/album-telefon.png) | Podział słów w podpowiedziach | W dwóch kolumnach słowo „Miasteczko” dzieliło się na dwie linie. Na wąskim ekranie Album ma teraz jedną kolumnę. Test sprawdza, że każde słowo podpowiedzi mieści się w jednej linii. Przy 640×360 i 844×390 zostają dwie kolumny. |
| Album, sylwetka | Kolor i kontrast z tłem | Filtr CSS zamienia ilustrację na jeden jasny kolor, więc widać tylko kształt (np. A-1, A-2 i A-5 mają ten sam trójkąt). Przy 35% krycia i 32 px kontrast wynosił około 3,2:1. Teraz sylwetka ma 48 px, 60% krycia i kontrast 6,78:1. |
| Album, klawiatura i pad | Tab, krzyżak emulowanego pada, widoczność fokusu | Wcześniej fokus mógł trafić tylko na „Zamknij” i „Do odkrycia”. Z padem nie dało się przewinąć listy. Teraz każdy kafel przyjmuje fokus Tabem i krzyżakiem, a lista przewija się za nim. Ramka ma 3 px i kontrast 11,43:1. Margines przewijania chroni kafel przed przykryciem przez nagłówek panelu. |
| Album, dotyk | Otwarcie Albumu i listy dotknięciem | Przycisk i lista „Do odkrycia” mają co najmniej 44 × 44 px i mieszczą się w bezpiecznym obszarze. Lista przewija się palcem. |
| Album, czytnik | Drzewo dostępności w Chromium | Wcześniej kafel podawał sam kod i podpowiedź, a sylwetka była ukryta. Teraz kafel ma nazwę z kodu, a opisem jest wygląd znaku z `quiz.signAlt` i podpowiedź. Sylwetka ma ten sam tekst alternatywny. Kafel ze zdjęciem podaje nazwę znaku, jego wygląd i zdanie dla dziecka. |
| [Aleja, z góry](screenshots/317/plansze-daltonizm.png) | Odróżnienie od znaków przy jezdni, tryb dla daltonistów | Plansza ma drewnianą ramę, papierowe okno, pas z kodem i dwie nóżki. Znak drogowy stoi na jednym szarym słupku. Różnica wynika z kształtu, a nie tylko z koloru. Tryb dla daltonistów zmienia tylko sygnalizatory, plansz nie zmienia. |
| [Aleja, z kierownicy](screenshots/317/kierownica.png) | Plansze w widoku z kierownicy | Widok z kierownicy nie rysował plansz, więc Aleja wyglądała na pustą. Teraz plansza ma szerokość tarczy znaku (1,05 m) i dłuższe nóżki, a kod widać nad kierownicą. Test sprawdza liczbę plansz w kadrze. |
| Aleja, kod na pasku | Kontrast kodu za dnia i nocą | Za dnia kontrast wzrósł z 7,46:1 do 15,32:1. W nocy z góry wzrósł z 3,17:1 do 4,49:1, a przy „Mniej efektów” z 4,34:1 do 6,80:1. [Nocą z kierownicy](screenshots/317/kierownica-noc.png) wzrósł z 2,42:1 do 3,24:1. Pas ma barwę atramentu palety, a kod jest biały. |
| [Aleja nocą, z góry](screenshots/317/plansze-noc.png) | Tablice „Aleja znaków” | Napis ma barwę atramentu palety. Kontrast nocą z góry wzrósł z 3,17:1 do 3,73:1, a z kierownicy z 2,42:1 do 2,84:1. Tablica nie jest celem zdjęcia. Ramę i nóżki widać także nocą. |
| Aleja, zdjęcie | Klawisz P, krzyżak w prawo emulowanego pada, przycisk „Zdjęcie” dotykiem; pieszo przy prędkości 0 | Każdy sposób zapisuje zdjęcie planszy. „Zdjęcie trafiło do Albumu Znaków.” trafia do regionu `status` „Komunikat na trasie”. Wariant z klawiaturą działa w trybie dla daltonistów i z kierownicy, a wariant z padem nocą. |

Lektor czyta trzy komunikaty zdjęcia: `m5c.photoSaved`, `m5c.noPhoto` i `m5c.photoFailed`. Mają nagrania, a ich teksty i hashe w [manifeście](../assets/voice/manifest.json) są aktualne. Podpowiedzi Albumu są tekstem panelu, tak jak inne panele menu. Czyta je czytnik systemowy, a lektor nie. Napis „Aleja znaków” jest namalowany na tablicy i lektor go nie czyta. Lista nagrań bez zmian.

Ograniczenia: emulowany pad zastępuje `navigator.getGamepads` w teście. Fizycznego pada nie sprawdzono. Odsłuch z TalkBack i VoiceOver wymaga urządzeń. Widoki telefonów pochodzą z emulacji Chromium. Nocą z kierownicy napis tablicy nagłówkowej ma 2,84:1. Ciemną warstwę nocy ma cały kadr, więc nawet kod osiąga tam 3,24:1.
