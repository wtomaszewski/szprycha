# 08 — UX, sterowanie, HUD, audio, dostępność

## Sterowanie
Dwa schematy (wybór w ustawieniach; domyślnie „Proste” na dotyku, „Klasyczne” na klawiaturze):
- **Proste:** rower jedzie w kierunku wychylenia joysticka/strzałek (względem ekranu), siła wychylenia = prędkość.
- **Klasyczne (jak GTA2):** góra/dół = gaz/hamulec, lewo/prawo = skręt względem roweru.

| Akcja | Klawiatura | Gamepad | Dotyk |
|---|---|---|---|
| Jazda / skręt | WASD / strzałki | lewa gałka | wirtualny joystick (lewa strona, pływający) |
| Hamulec | Spacja | B / RT | przycisk |
| Sygnalizuj w lewo / w prawo | Q / E | LB / RB | dwa przyciski z ikoną ręki (kciuk lewy przy joysticku, prawy po prawej) |
| Obejrzyj się | C | Y | przytrzymaj przycisk „oko” |
| Dzwonek | F | X | przycisk |
| Światła | L | D-pad góra | przycisk (auto-podpowiedź o zmroku) |
| Zsiądź / wsiądź (prowadzenie roweru) | X | A | przycisk „zejdź” (kontekstowo pulsuje przed przejściem) |
| SzprychaApp / mapa | M | Select | ikona telefonu |
| Pauza | Esc | Start | ikona |

Na tabletach przyciski większe (min. 56 dp), układ konfigurowalny (przeciągnij przyciski). Haptyka (Capacitor) przy błędzie i dobrym nawyku.

## Podpowiedź sterowania
W lewym dolnym rogu miasta, placu i samouczka panel pokazuje klawisze, symbole dotykowe lub przyciski pada. Zmienia się po użyciu innego urządzenia i po zmianie schematu w pauzie. Na placu pomija niedostępne światła i dzwonek. Na małym ekranie listę można przewijać. Rozmiar tekstu zmienia się z ustawieniami dostępności.

Panel jest domyślnie rozwinięty niezależnie od postępów. Przycisk „Sterowanie” zwija i rozwija listę. Gra zapamiętuje wybór lokalnie. SzprychaApp pozostaje zablokowana podczas jazdy (MAN-11). Nie ma przychodzących połączeń ani ich dźwięku.

## HUD
- Lewy górny: punkty misji + mnożnik Serii (×1…×5).
- Prawy górny: Uwaga Drogówki (0–3 gwizdki), timer misji.
- Krawędź ekranu: **strzałka celu** (jak w GTA2), z odległością w metrach.
- Lewy dolny róg zajmuje opcjonalna **minimapa z trasą** (#237). Włączysz ją w Ustawieniach → Dostępność. Domyślnie jest wyłączona, a wybór zapisuje się osobno w każdym profilu. W egzaminie próbnym i widoku z kierownicy mapa znika.
- Na minimapie północ jest u góry. Grot pokazuje kierunek jazdy, romb oznacza cel, a kwadrat punkt objazdu. Przerywana linia prowadzi po dozwolonych odcinkach do kolejnego punktu nawigacji. Gdy nie da się ustalić połączenia, pozostają znaczniki. Mapa pomija ruch i sygnalizację. SzprychaApp nadal wymaga zatrzymania.
- SzprychaApp na postoju pokazuje nad listą zleceń **mapę całej dzielnicy** (#325) z tymi samymi znacznikami i trasą co minimapa oraz krótką legendą. Bez aktywnej misji żółte kółka oznaczają starty zleceń. Mapa w telefonie nie zależy od ustawienia minimapy, rysuje się przy otwarciu aplikacji, a w egzaminie próbnym jej nie ma.
- Ikony stanu: kask (zielony = zapięty), światła, pogoda, pora dnia.
- Mała ikona podpowiedzi pojawia się nad rowerzystą lub nad prawym uchwytem kierownicy.

W czasie jazdy na ekranie są dwie ikony menu. Telefon otwiera SzprychaApp po zatrzymaniu. Pauza zawiera zmianę schematu sterowania, powrót na start, wyjście, jakość grafiki i deszcz. Na desktopie pasek skrótów jest dostępny w pauzie, a joystick i przyciski jazdy pojawiają się tylko na urządzeniach z dotykiem. Wskaźniki mają opisy dostępne dla czytników ekranu. Deszcz w pauzie jest ustawieniem oprawy.

### Podpowiedzi przed manewrem (#226)

Gdy przy obecnej prędkości do wlotu skrzyżowania pozostają 2–4 s jazdy, HUD pokazuje jedną ikonę naraz.

| Kształt | Co przypomina |
| --- | --- |
| Dłoń (MAN-01) | Pokaż ręką kierunek skrętu. Gra sprawdza, czy cel strzałki SzprychaApp lub punkt objazdu leży po stronie dozwolonego skrętu. |
| Odwrócony trójkąt (PIER-01, PIER-08) | Na skrzyżowaniu równorzędnym ustąp nadjeżdżającym z prawej. Na wlocie podporządkowanym do ronda przepuść jadących po rondzie. |
| Ośmiokąt z wykrzyknikiem (ZNAK-STOP) | Zatrzymaj się przed linią przy znaku B-20. |
| Oko (MAN-07) | Przed ruszeniem od prawej krawędzi obejrzyj się przez lewe ramię. |

Jeśli na tym samym wlocie trzeba też ustąpić lub się zatrzymać, dłoń ustępuje miejsca znakowi na 3 s przed wjazdem. O chwili ruszenia decyduje gracz, więc oko pojawia się po 0,3 s postoju przy prawej krawędzi na maksymalnie 3 s. Znika po obejrzeniu się albo ruszeniu.

Ikony różnią się kształtem w obu trybach kolorów. Czytnik ekranu podaje wskazówkę przez `aria-live="polite"` przy jej pojawieniu się. Zapowiedź Sierżant Oli, samouczek wprowadzający i egzamin próbny wyłączają ikony. Podpowiedzi nie zmieniają sterowania, werdyktów ani punktów.

[Widok z góry na komputerze](screenshots/226-komputer.png) · [Widok z kierownicy na telefonie](screenshots/226-telefon.png)

### Błędy podczas jazdy i powtórki (#190)

Po błędzie słychać krótki, syntetyzowany sygnał „UPS!”. Na brzegu ekranu pojawia się delikatny błysk, a w prawym górnym rogu ikona z kodem reguły. Ograniczenie ruchu wyłącza błysk. Domyślnie przy pierwszym błędzie danej reguły w próbie Sierżant Ola podaje wskazówkę. Pasek wyświetla po jednym zdaniu, a nagranie obejmuje pierwsze zdanie. Przy kolejnych wystąpieniach tej samej reguły ikona pokazuje liczbę błędów, np. „×2”. Powrót do punktu kontrolnego zachowuje liczniki. Nowa próba je zeruje.

Dolny pasek pokazuje jeden komunikat naraz. Wspólna kolejka obsługuje podpowiedzi, ostrzeżenia o kolizji, komentarz DJ-a i porady radiowe. Komunikaty o bieżących zdarzeniach drogowych znikają wraz ze zdarzeniem. Polecenia Oli mają pierwszeństwo. Wartości w sekcji `komunikaty` pliku `content/balans.yaml` liczymy w czasie symulacji.

- `odstep_lektora_s` wynosi 18 s. W tym czasie kolejne podpowiedzi pojawiają się tylko jako tekst. Głos nie odtwarza zaległych komunikatów. Dialogi fabularne, pytania na postoju i prezentacja wyniku mają własne nagrania.
- `odstep_powtorki_s` wynosi 10 s dla każdego tekstu ostrzeżenia. Kolejne zderzenia z tą samą przeszkodą nie przedłużają wyświetlania komunikatu.

Po ukończeniu misji obok „Momentu chwały” pojawia się przycisk z liczbą momentów do obejrzenia, jeśli w próbie były błędy. Lista rozróżnia każde wystąpienie numerem, czasem i nazwą reguły. Gracz wybiera zdarzenie, czyta wskazówkę i może odtworzyć do 5 s jazdy. Esc, B na padzie lub „Wróć do podsumowania” przywraca wynik. Po porażce „Obejrzyj powtórkę” uruchamia zapis błędu w tym samym oknie.

[Podpowiedź w ruchu](screenshots/190-stop1.png) · [Telefon 640 × 360](screenshots/190-telefon.png) · [Kolejny błąd](screenshots/190-stop2.png) · [Wyniki](screenshots/190-wyniki.png) · [Wybór momentu](screenshots/190-momenty.png) · [Porażka](screenshots/190-porazka.png)

### Eskorta i kolumna (#283)

Gdy pierwszy towarzysz dojeżdża do miejsca błędu, region „Komunikat na trasie” pokazuje przypomnienie reguły bez animacji i dodatkowego nagrania. Jeśli kilka błędów przypada na tę samą chwilę, pasek pokazuje je kolejno. W podsumowaniu ukończonej misji pojawia się liczba powtórzonych błędów. Przy zerze pomijamy cały wiersz.

[Przykład z Frankiem po błędnej odpowiedzi GDZIE-10](screenshots/283-eskorta.png)

### Podpowiedzi

W Ustawieniach i w pauzie otwórz **Dostępność → Podpowiedzi**. Wybór zapisuje się w profilu. W Strefie Rodzica po przejściu bramki można wybrać poziom i zaznaczyć „Zablokuj zmianę podpowiedzi”. Wtedy gracz widzi ustawienie i powód blokady.

| Poziom | Co dzieje się po błędzie |
| --- | --- |
| dużo | Pierwsze wyjaśnienie jak w trybie „mało”. Po upływie odstępu `odstep_powtorki_s` może wrócić pierwsze zdanie, bez głosu. |
| mało (domyślnie) | Wyjaśnienie tylko przy pierwszym błędzie danej reguły. Kolejne błędy zwiększają licznik na ikonie. |
| tylko na mecie | W czasie jazdy zostają sygnał i ikona. Wyjaśnienia reguł można przeczytać w powtórkach przy wyniku lub porażce. Nie pojawiają się porady radiowe. |

Przed manewrem poziom „dużo” pokazuje ikony do uzyskania brązu dla danej reguły (obecnie 40 punktów według `mastery.progi_odznak.braz` w `content/balans.yaml`). Poziom „mało” pokazuje ikonę tylko pierwszy raz, jeśli w profilu brakuje wpisu mastery dla tej reguły. Gra pamięta też wyświetlone ikony i werdykty w bieżącej próbie, również po powrocie do punktu kontrolnego. „Tylko na mecie” wyłącza ikony.

Każdy poziom zachowuje ostrzeżenia, cele, instrukcje przy powrocie do punktu kontrolnego oraz pytania. Każde wystąpienie błędu ma osobny wpis w powtórkach.

[Jazda bez przycisków zdarzenia](screenshots/190-jazda.png) · [Blokada w Strefie Rodzica](screenshots/190-rodzic.png) · [Ustawienia gracza](screenshots/190-podpowiedzi.png)

### Pytania i zdarzenia drogowe

Po zapełnieniu Uwagi Drogówki Ola czeka, aż gracz stanie przy odbiorze lub dostawie albo zatrzyma się na co najmniej 2 s w bezpiecznym miejscu. Nie pyta na skrzyżowaniu, przejściu, przejeździe, wyjeździe z bramy ani na czynnej jezdni lub drodze dla rowerów. Punkt ćwiczeń w Miasteczku bez ruchu AI pozwala na bezpieczny postój. Ruszenie przerywa odliczanie. Po zamknięciu okna lub wznowieniu z punktu kontrolnego muszą upłynąć co najmniej 2 s symulacji, także przy odbiorze i dostawie.

Jeżeli pytanie nadal czeka na mecie, przejazd się kończy, a zegar i punktacja jazdy zatrzymują się. Po wjeździe w ruchu gracz ma 2 s postoju przed pytaniem. Porażka ma pierwszeństwo. Limit jednego pytania kontrolnego na próbę nie obejmuje wyborów fabularnych ani zagadek przy znajdźkach.

Sekcja `zdarzenia_losowe` w `content/balans.yaml` ustala odstęp od początku jazdy i między losowymi zdarzeniami (`odstep_min_s` 60, `odstep_max_s` 90). Ziarno wyznacza odstęp w sekundach symulacji. Zdarzenie czeka na ruch i odpowiednie miejsce. W jednej próbie misji mogą wystąpić najwyżej dwa takie zdarzenia (`limit_na_misje`). Wolna jazda zachowuje odstęp bez limitu liczby zdarzeń. Obowiązkowe sytuacje z misji nadal uruchamiają się przy wyznaczonych punktach. Pasek zdarzeń nie wymaga naciskania przycisków.

### Liczniki przy światłach (#98)

Pikselowe wyświetlacze przy S-1, S-2, S-6 i światłach dla pieszych pokazują czas do najbliższej zmiany lampy, zaokrąglony w górę do pełnych sekund. Włączona strzałka S-2 ma osobne odliczanie do zgaśnięcia, a główne czerwone światło dalej odlicza czas do zielonego. Na głównej osi i na przejazdach z S-6 odliczanie czerwonego zaczyna się od 8. Na jezdni główny licznik pokazuje czas do zielonego także wtedy, gdy świecą jednocześnie czerwone i żółte. Cyfry mają stały wygląd podczas całej fazy. Album Znaków przypomina, że liczniki występują tylko na części skrzyżowań i zawsze obowiązuje sygnał świetlny.

„Pokaż liczniki przy światłach” jest domyślnie włączone w ustawieniach zwykłej jazdy. Jazda w egzaminie próbnym ma osobną preferencję w menu pauzy, domyślnie wyłączoną. Ustawienie zapisuje się w profilu.

[Dzień przed zmianą](screenshots/98-przed-dzien.png) · [Dzień z licznikami](screenshots/98-po-dzien.png) · [Noc przed zmianą](screenshots/98-przed-noc.png) · [Noc z licznikami](screenshots/98-po-noc.png)

## Ekrany i przepływ
Boot → wybór profilu (do 4 profili lokalnych, avatar + nick z generatora) → Menu główne (Kampania / Wolna jazda / Plac / Mądra Głowa / Licencja / Warsztat / Album / Osiągnięcia / Ustawienia / Dla rodzica) → CityPicker (mapa Polski) → Miasto.
**Ekran wyników misji:** gwiazdki (animacja), punkty z rozbiciem (dobre nawyki, błędy, czas), 1 przepis „do zapamiętania”, przycisk „Jeszcze raz po 3 gwiazdki”.
**Strefa dla rodzica** (zablokowana prostym zadaniem matematycznym): postęp mastery w modułach, przepisy sprawiające trudność, limit czasu gry, włączanie rankingów online, eksport certyfikatu.

Po rozwiązaniu zadania rodzic widzi nick aktywnego profilu i sekcję **Postępy** (#245). Paski M01–M08 mają wartości procentowe takie jak na Mapie Umiejętności. Lista „Warto poćwiczyć” zawiera do pięciu przećwiczonych przepisów o najniższym opanowaniu, również po próbie zakończonej wynikiem 0%. Przy remisie decyduje kolejność w `przepisy.yaml`. Pod opisem pojawiają się dostępne wskazówki do ćwiczeń (misja, Mądra Głowa, Garaż lub plac). Sekcja „Uczy się na błędach” (#323) porównuje pomyłki w pierwszych pięciu i kolejnych pięciu sytuacjach danego przepisu w jeździe. Pokazuje do trzech przepisów z największym spadkiem błędów, odsetek przepisów ze spadkiem co najmniej o próg z `balans.yaml` albo jedno zdanie, gdy danych jest za mało. Dane pozostają na urządzeniu.

Po zdobyciu Licencji można otworzyć certyfikat z nickiem, a w przeglądarce wydrukować go lub zapisać jako PDF. Data i wyniki pojawiają się, jeśli zapisano je w profilu. W aplikacji Capacitor bez obsługi druku rodzic widzi wyjaśnienie. Raport działa offline, tylko odczytuje lokalny profil i nie wysyła danych do serwera ani analityki.

### Warsztat (#232)

W menu wybierz **Warsztat**. Pan Kazik pokazuje kolory ramy, wzory kasku, brzmienia dzwonka, naklejki na ramę, ślady opon i awatary. Wybierz kafelek, aby obejrzeć rower lub użyć **Posłuchaj**. Przy zakupie sprawdź cenę, saldo i liczbę żetonów po transakcji. Okno potwierdzenia zaczyna od **Anuluj**. Po zakupie wybierz **Załóż**. Przycisk **Zdejmij** przywraca domyślną ramę, jednolity kask lub poprzedni darmowy dzwonek. Trzy darmowe kolory kasku nadal wybierasz w menu. Wybór darmowego brzmienia w ustawieniach zdejmuje brzmienie z Warsztatu.

Przewijaj katalog niezależnie od podglądu. Na telefonie w pionie podgląd znajduje się nad kafelkami, w poziomie obok nich. Wybierz naklejkę lub ślad, żeby zobaczyć je na podglądzie roweru. Zdobyte naklejki mają od razu przycisk **Załóż**. Wybór awatara pokazuje powiększony portret. Po założeniu zobaczysz go w wyborze profilu i po wysłaniu kolejnego wyniku w rankingach, jeśli rodzic je włączył. **Zdejmij** przywraca darmowy wizerunek rowerzysty w wybranym kolorze kasku.

Tab i Shift+Tab lub kierunki na padzie przenoszą fokus. Enter, Spacja lub A wybierają opcję. Escape lub B zamykają bieżące okno. Czytnik ekranu odczytuje stan kafelka, podsumowanie ceny i wynik operacji.

Z góry i na placu widać barwę ramy, naklejkę i wzór na kasku. Z perspektywy rowerzysty naklejka jest po prawej stronie licznika. Krótki ślad za tylnym kołem zanika w ciągu 0,45 s. Znika przy ustawieniu **Mniej efektów**, systemowym ograniczeniu ruchu lub jakości `lite`. Dzwonki korzystają z głośności efektów i respektują wyciszenie.

[Naklejka](screenshots/236-naklejka.png) · [Awatar](screenshots/236-awatar.png) · [Telefon w pionie](screenshots/236-telefon.png) · [Telefon w poziomie](screenshots/236-poziomo.png) · [Ślad opon](screenshots/236-slad.png) · [Plac](screenshots/236-plac.png) · [Z kierownicy](screenshots/236-kierownica.png) · [Detal ramy](screenshots/236-detal.png)

### Profile lokalne (#228)

Przy jednym profilu gra otwiera go automatycznie. Przy dwóch, trzech lub czterech wyświetla po starcie kafelki z nickiem i rowerzystą w wybranym kasku lub portretem z Warsztatu. Tab i Shift+Tab zmieniają fokus, Enter lub Spacja wybiera profil. Czytnik ekranu odczytuje nick oraz kolor kasku lub nazwę portretu.

W menu obok podtytułu widać nick gracza. **Zmień profil** otwiera ten sam ekran wyboru. **Nowy profil** losuje nick, dobiera kask z gry i uruchamia pierwszą jazdę w Miasteczku. Po utworzeniu czterech profili przycisk staje się nieaktywny.

Żeby usunąć profil, wybierz go i otwórz **Strefę Rodzica**. Po rozwiązaniu zadania sprawdź nick i wybierz **Usuń profil z urządzenia**. Potwierdzenie podaje nick i informuje o usunięciu danych z serwera, jeśli profil korzystał z rankingów. Po usunięciu wrócisz do wyboru profilu.

[Komputer](screenshots/228-komputer.png) · [Telefon w pionie](screenshots/228-telefon.png) · [Telefon w poziomie](screenshots/228-poziomo.png)

### Dojazd do następnej misji (#152)

„Dalej” na ekranie wyników wraca do jazdy. HUD pokazuje nazwę kolejnej misji lub treningu. Strzałka na krawędzi ekranu podaje kierunek oraz odległość w metrach, a punkt startu wyróżnia żółty znacznik na mapie. Oba wskaźniki są statyczne przy ograniczonych efektach. Czytnik ekranu odczytuje kierunek i odległość, a podczas jazdy komunikat aktualizuje się co najwyżej raz na cztery sekundy.

Po zatrzymaniu na znaczniku pojawia się zapowiedź i przycisk „Przyjmij misję”. „Jeszcze nie” pozwala odjechać i wrócić później. Gdy kolejna misja jest na innej mapie, HUD pokazuje przycisk przejścia. Po zmianie aktu HUD wyświetla krótki komunikat. SzprychaApp pozwala wybrać inne zlecenie i powtarzać ukończone misje.

[Warszawa na desktopie](screenshots/152-warszawa-desktop.png) · [Poznań na telefonie 640×360](screenshots/152-poznan-telefon.png)

### Nieudana próba misji (#97)

Osiągnięcie progu poważnych błędów, koniec czasu, nadmierne wstrząsy przesyłki, przegrany wyścig lub błędna odpowiedź przy pełnej Uwadze Drogówki zatrzymują próbę. Pieczątce „OBLAŁEŚ!” towarzyszy krótki dżingiel syntezatora regulowany głośnością efektów. Na stop-klatce Sierżant Ola pokazuje przyczynę i podpowiada, co zrobić w następnej próbie. Przyciski pozwalają zacząć misję od początku lub wrócić do menu.

Opcja „Łagodniejszy napis po nieudanej próbie” w Strefie Rodzica zmienia pieczątkę na „Spróbuj jeszcze raz”. Przy systemowym lub włączonym w grze ograniczeniu efektów pieczątka jest statyczna.

[Stop-klatka przed zmianą](screenshots/97-przed.png) · [Ekran porażki](screenshots/97-po.png) · [Wariant łagodniejszy](screenshots/97-lagodny.png)

### Pierwsza jazda z Sierżant Olą (#96)

Nowy profil zaczyna w Miasteczku Ruchu. Samouczek zapisuje bieżący krok lokalnie i wznawia go po ponownym uruchomieniu. Gracz może użyć przycisku „Pomiń samouczek” lub otworzyć w menu głównym „Pomoc”, aby wznowić albo zacząć od początku. Po ukończeniu lub pominięciu samouczka wybór profilu prowadzi do menu.

Sierżant Ola prowadzi kolejno przez ruszanie, hamowanie, sprawdzenie za lewym ramieniem, sygnalizowane skręty, dzwonek, światła, prowadzenie roweru i zatrzymanie przed linią STOP. Następnie gracz poznaje wskaźniki HUD, otwiera SzprychaApp i pauzę. Podpowiedzi śledzą ostatnio używane wejście, także po przełączeniu między klawiaturą, dotykiem i gamepadem w trakcie lekcji.

Ruch AI i losowe zdarzenia są wyłączone na czas ćwiczeń. Nieudana próba daje wskazówkę do powtórzenia. Ćwiczenia nie zmieniają wyniku, Serii, Uwagi Drogówki, mastery ani rankingów. W SzprychaApp Ola pokazuje dwie misje szkoleniowe. Po ukończeniu przycisk „Wybierz miasto” prowadzi do kampanii, gdzie zaczynają się WAW-T-01 i WRO-T-01.

[Miasteczko przed zmianą](screenshots/96-miasteczko-przed.png) · [Samouczek na klawiaturze](screenshots/96-miasteczko-po.png) · [Samouczek na dotyku](screenshots/96-dotyk-po.png) · [Menu przed zmianą](screenshots/96-menu-przed.png) · [Pomoc w menu](screenshots/96-pomoc-po.png)

## Dialogi
Jedno dotknięcie wypowiedzi, portretu lub „Pomiń dialog” zamyka całą rozmowę startową i wycisza lektora. „Dalej” przechodzi o jedną planszę, a przytrzymanie pomija dialog. Po rozpoczęciu tej samej misji ponownie zostaje najwyżej jedna plansza. W kampanii przyjęcie oferty przy znaczniku kończy odprawę. Podgląd odrzuconej oferty nie liczy się jako próba.

[Powtórne podejście na telefonie](screenshots/190-powtorka.png)

Dymki mają portret 64×64. Lektor odtwarza pakowane nagrania przez Web Audio i ma przełącznik w ustawieniach. Kwestie bez nagrania są wyświetlane jako napisy. Teksty z `content/dialogi/*.yaml`.

## Audio
- **Radio Szprycha FM 2.0** działa podczas jazdy. Przycisk FM przełącza na następną stację, a ustawienia pozwalają wybrać dowolną i zapisują wybór w profilu.
- **SFX:** dzwonek (kilka wariantów kosmetycznych), hamowanie, kocie łby, tramwaj (dzwonek tramwajowy!), cichy szum silnika hulajnogi elektrycznej AI w promieniu 160 px (najwyżej co 1,2 s, głośniej z bliska; hulajnogę widać na ekranie i w widoku z kierownicy, #340), zapory kolejowe (dzwonek przejazdu), syrena pojazdu uprzywilejowanego, sygnał dźwiękowy sygnalizatora dla niewidomych na przejściach, gołębie, pawie, „UPS!”, fanfara gwiazdek, odblokowanie.
- Placeholdery SFX generowane proceduralnie (jsfxr-podobny generator w `tools/`).
- Głośności oddzielnie: muzyka / efekty / lektor. Domyślnie muzyka 60%.

### Radio Szprycha FM 2.0 (#99)

| Stacja | Gatunek |
| --- | --- |
| Szprycha Hits | Pogodny chiptune |
| Nocne Bulwary | Lo-fi ze swingiem, miękkimi klawiszami i wolnym bitem |
| Dzwonek Talk | Lekki podkład i dżingle z poradami |
| Retro Arcade | Szybkie 8-bitowe arpeggia |
| Spokojna Jazda | Ambient z długim wybrzmiewaniem akordów |
| Dźwięki Miasta | Funk i disco 8-bit z synkopowanym basem |

Każda stacja ma dżingiel i sześć utworów po 24 takty. Ziarna w `src/audio/radio/catalog.ts` ustalają tempo, tonację i warianty motywów. Utwory mają intro, zwrotki, powracający refren, bridge i outro. Kompozytor układa progresje akordów, melodie, arpeggia, bas i perkusję z akcentami oraz swingiem. Syntezator stosuje tablice przebiegów, obwiednie ADSR i vibrato. Dzwonek Talk emituje istniejące porady przy włączeniu stacji i w przerwach między utworami. Lektor korzysta z istniejącego mechanizmu ściszania muzyki w trakcie wypowiedzi.

Generator zapisuje monofoniczne MP3 o częstotliwości próbkowania 24 kHz zgodne z WebView i przeglądarkami. Mikser Web Audio korzysta z tej samej częstotliwości, gdy przeglądarka ją obsługuje. FFmpeg kompresuje sygnał, normalizuje głośność zintegrowaną do **−21 LUFS** (pomiar sygnału mono odtwarzanego w stereo) i ogranicza szczyty przed kodowaniem do **−3 dBFS**. Web Audio dodaje echo i pogłos syntetyczny dobrane do stacji, ogranicza szczyty po zmiksowaniu i stosuje głośność oraz ściszanie pod lektora. Gra trzyma w pamięci bieżący i następny utwór. Paczka mobilna zawiera cały katalog. PWA zaczyna od dżingla i bieżącego utworu wybranej stacji. Po załadowaniu pierwszego utworu pobiera w tle resztę jej playlisty. Stacja działa bez sieci po zapisaniu plików w pamięci PWA. Gdy pobieranie zostanie przerwane, dostępne offline są pliki zapisane do tego momentu. Nagrania lektora są pobierane pojedynczo, gdy dany tekst jest odczytywany. Tekst i napisy są zawsze dostępne. Pochodzenie muzyki opisuje [rejestr licencji](../assets/LICENSES.md).

Web, mobile i tryb deweloperski korzystają z gotowych MP3 w `assets/generated/radio/`. Po zmianie źródeł uruchom `npm run radio:generate` z FFmpeg i enkoderem `libmp3lame` na `PATH` oraz zapisz w repozytorium pliki MP3 i manifest. `npm run radio:check` sprawdza w CI sumy SHA-256 źródeł i nagrań bez FFmpeg. `npm run radio:previews` korzysta z gotowych MP3, Chromium dla Playwright oraz FFmpeg z enkoderem `libopus`. Polecenie zapisuje sześć 15-sekundowych próbek OGG w `test-results/radio-previews`, po jednej na stację. Każda próbka łączy dżingiel i fragment refrenu z tym samym echem i pogłosem co w grze. GitHub Actions udostępnia je w artefakcie `radio-previews`.

[Ustawienia dźwięku przed zmianą](screenshots/99-radio-przed.png) · [Dźwięki Miasta w ustawieniach](screenshots/99-radio-po.png)

## Dostępność

Tab i Shift+Tab przechodzą między elementami interfejsu. Enter i Spacja uruchamiają element z fokusem. Na padzie D-pad przechodzi między elementami, A zatwierdza, a B wraca lub uruchamia akcję powrotu ekranu. Lewo i prawo na D-padzie zmieniają wartość suwaka, listy wyboru lub karty rankingów. Start otwiera i zamyka pauzę. [Wyniki audytu dostępności](AUDYT_DOSTEPNOSCI.md)

- **Tryb dla daltonistów** w ustawieniach dostępności zapisuje się w profilu i domyślnie jest wyłączony. W obu widokach kreska oznacza czerwone światło, wykrzyknik żółte, a pierścień zielone. Przy czerwonym z żółtym widać oba symbole. Strzałka S-2 ma kontrastowe tło i nie zastępuje kreski na czerwonym świetle. Nad sylwetką pieszego lub roweru pierścień z dwiema bocznymi kreskami oznacza migające zielone również przy ograniczonych efektach. Wygaszone lampy nie mają symbolu. Znaki zachowują kształty i piktogramy, a liczniki pokazują tylko sekundy.
- Rozmiar tekstu (3 poziomy), lektor, wysoki kontrast HUD.
- **Tempo gry** w Ustawieniach i w pauzie pozwala wybrać 100% (domyślnie), 75% lub 50%. Po wznowieniu gry zmiana działa od razu. Profil zapamiętuje wybór. W Strefie Rodzica można ustawić tempo i zaznaczyć „Zablokuj zmianę tempa gry”. Gracz widzi wtedy wybraną wartość i powód blokady.
- Wszystkie informacje dźwiękowe mają odpowiednik wizualny (ikona syreny przy krawędzi ekranu z kierunkiem).
- Brak migających efektów > 3 Hz (bezpieczeństwo fotosensytywne). Systemowe ograniczenie ruchu zatrzymuje animacje dekoracyjne deszczu, dymu, gołębi, konfetti i śladu. Stan ruchu drogowego oraz informacje w HUD pozostają dostępne.

### Tempo gry i wyniki (#224)

W mieście i na placu manewrowym sekunda rzeczywista odpowiada 60, 45 lub 30 krokom symulacji. Każdy krok trwa 1/60 s czasu gry. Wspólnie zwalniają rower, ruch AI, zdarzenia, fazy i liczniki świateł oraz limity misji i ćwiczeń. Menu, muzyka, lektor i przypomnienia o przerwach zachowują zwykłe tempo.

Punkty lokalne, premie, gwiazdki i postępy liczą się tak samo przy każdym tempie. Do rankingów online, lig i porównań czasów kwalifikuje się tylko próba przejechana w całości na 100%. Powrót do 100% przed metą nie przywraca kwalifikacji. Na placu wolniejsza próba nie dostaje medalu za czas, nie konkuruje z duchem i nie zastępuje rekordu. Ekran wyników wyjaśnia przyczynę. Egzamin próbny i wydruk Licencji Szprychy pozostają dostępne bez zmian, a wynik egzaminu pozostaje lokalny.

[Tempo gry w ustawieniach dostępności](screenshots/224-tempo.png)

## Kamera podczas jazdy (#191, #196)

W Ustawieniach i w sekcji dostępności w pauzie wybierz tryb kamery. Zmiana perspektywy może wywołać objawy choroby lokomocyjnej. W razie dyskomfortu zatrzymaj grę i wybierz „Z góry”.

- „Z góry” to widok domyślny. Na placu manewrowym pozostaje aktywny, żeby było widać granice toru.
- „Z kierownicy przy skrzyżowaniach” włącza się do 18 m przed wlotem bez konieczności hamowania, także na drodze dla rowerów i przejeździe rowerowym. Powrót następuje po wyjechaniu 0,65 m poza obrys lub porzuceniu wlotu (utrata pasa albo odjazd dalej niż 20 m) na co najmniej 0,2 s.
- „Z kierownicy — zawsze” pozostaje aktywny między skrzyżowaniami na wszystkich mapach jazdy, także w kampanii i na trasie egzaminu. Strzałka celu pokazuje kierunek względem roweru. Przy prowadzeniu roweru kamera obniża się. Widok z góry wraca na czas powtórek i wyników. Starsze zapisy z włączonym widokiem z kierownicy przechodzą na tryb „zawsze”. Tryb można zmienić w menu pauzy (Kamera).
- Klawisz V, ekranowy przycisk V lub wciśnięcie prawej gałki pada (R3) przełącza między widokiem z góry a stałym widokiem z kierownicy. Gra zapisuje wybór w profilu.
- Przytrzymaj strzałkę w lewo lub w prawo albo przeciągnij po obrazie ulicy. Puść, żeby spojrzeć przed siebie. Kieruj przez A/D lub joystick. Strzałka trzymana już w chwili przejścia zachowuje swoją funkcję do puszczenia. C, przycisk rozglądania i Y na padzie nadal sprawdzają lewą stronę.
- Oba kierunki ustawiają `looking`. Tylko spojrzenie w lewo aktualizuje czas sprawdzenia lewego ramienia. Dotychczasowe detektory MAN-03 i MAN-07 oceniają je przy właściwym manewrze. Samo obracanie głowy nie daje punktów.

Raycaster odczytuje geometrię mapy, pozycje uczestników z klatki powtórki i fazy świateł z modelu świata. Zasięg to 52 m w pełnej jakości i 32 m w trybie `lite`. Od #202 na jeden piksel sceny przypada co najmniej 2 × 2 piksele urządzenia. Po zmianie rozmiaru lub DPR kamera dobiera całkowite powiększenie, celując w 600 kolumn w pełnej jakości i 360 w `lite`. Przy 1280 × 720 i DPR 1 daje to odpowiednio 640 i 320 kolumn. Przy 844 × 390 i DPR 1 oba tryby mają 422 kolumny. Kierownica i licznik korzystają z tej samej siatki.

Nawierzchnia ma 16 tekseli na metr, a powtarzalny fragment elewacji 256 tekseli na metr. Dalsze fragmenty korzystają z uśrednionych tekstur. Sylwetki uczestników ruchu, drzewa i światła powstają w skalach od ×1 do ×16 w miarę zbliżania się kamery.

Pomiar trybu „zawsze” na buildzie produkcyjnym można powtórzyć przy działającym podglądzie poleceniem `BENCH_URL=http://127.0.0.1:4173 BENCH_MAP=warszawa BENCH_FRAGMENT=kierownica BENCH_RENDERER=canvas BENCH_VIEWPORT=844x390 BENCH_SECONDS=6 BENCH_RUNS=3 npm run benchmark:driving`. Dla niższej jakości dodaj `BENCH_QUALITY=lite`. Aby nagrać profil CPU w osobnej próbie, zamień `BENCH_RUNS=3` na `BENCH_PROFILE=widok`. Plik `.cpuprofile` otwiera się w DevTools.

Na trasie pod Zamkiem 14.12.2026 w Chromium 156 headless na Linuksie (Canvas, dotyk, DPR 1, CPU 4×) po sekundzie rozgrzewki mierzyliśmy odstępy między klatkami przez 6 s. Pełna jakość dała 47,2 / 55,7 / 50,7 FPS, a `lite` 57,7 / 55,5 / 57,7 FPS. Mediana czasu p95 wyniosła odpowiednio 33,3 i 16,8 ms. W pierwszej pełnej próbie jedna przerwa trwała 500 ms. Cel 50 FPS na fizycznym Androidzie średniej klasy wymaga potwierdzenia. [Pomiary i osobne profile CPU dla obu trybów](media/191-devtools.zip)

15.12.2026 powtórzyliśmy tę próbę dla #202 w trybie `lite` w Chromium 156, z tym samym obciążeniem CPU 4×. Na `89b6431` wyniki to 58,5 / 59,2 / 54,0 FPS (mediana 58,5), po zmianie 57,7 / 59,0 / 59,8 FPS (mediana 59,0). Mediana p95 wyniosła w obu seriach 16,8 ms. [Porównanie widoków na trzech ekranach](screenshots/202)

Sylwetki pozostają płaskie, a pogoda i oświetlenie uproszczone. W trybie skrzyżowań kamera reaguje na wloty rozpoznane przez silnik, więc sam przejazd obok skrzyżowania po osobnej drodze rowerowej jej nie uruchamia.

[Ustawienia i ostrzeżenie](screenshots/191-ustawienia.png) · [Praga](screenshots/191-praga.png) · [Widok na telefonie w trybie lite](screenshots/191-zamek-lite.png) · [Nagranie przejazdu i rozglądania](screenshots/191-przejazd.gif)

## Wydajność i platformy
Docelowo 60 FPS na: Chromebook szkolny, Android średniej klasy sprzed 3–4 lat, iPad 9. generacji. Menu i dialogi działają w obu orientacjach. Podczas jazdy w pionie gra podpowiada obrót urządzenia, pozostawiając sterowanie dostępne.
Przy 740×390 px i DPR 1 canvas 640×360 px zostawia czarne pasy po bokach, aby zachować całkowitą skalę pixel-artu.

W trybie Canvas obszar gry o co najmniej 276 480 pikselach logicznych (np. tablet 4:3 z canvasem 640×480) pokazuje mapę w skali 1:1. Węższy kadr obejmuje mniej obiektów, a renderer rysuje kafle w ich rozmiarze źródłowym.

PWA instaluje menu, samouczek i Miasteczko. Mapa Warszawy, Wrocławia lub Krakowa pobiera się przy pierwszym wejściu na daną mapę i jest wtedy zapisywana do gry offline. Jeśli mapa jest niedostępna, gra wraca do menu z komunikatem i można kontynuować w Miasteczku.

W pauzie pole **Jakość grafiki** pozwala wybrać ustawienie automatyczne, pełne lub niskie. Na urządzeniu dotykowym automatyka wybiera niski profil przy maksymalnie czterech procesorach logicznych lub gdy co najmniej 30 z pierwszych 60 ocenianych klatek trwa co najmniej 28 ms. Pomija pierwsze dziesięć klatek jazdy i pauzę. Niski profil upraszcza projekcję zabudowy i ogranicza animacje dekoracyjne. Oświetlenie pojazdów, sygnalizacja i reguły jazdy działają w każdym profilu. Wybór ręczny jest zapisywany w lokalnym profilu. [Wyniki audytu wydajności](AUDYT_WYDAJNOSCI.md)
