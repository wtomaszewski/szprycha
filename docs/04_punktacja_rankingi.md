# 04 — Punktacja, progresja i rankingi

Wszystkie wartości liczbowe trzymaj w `content/balans.yaml` (łatwe strojenie). Poniżej wartości startowe.

## 1. Waluty i liczniki

| Nazwa | Co to | Za co | Na co |
|---|---|---|---|
| **Punkty misji** | Wynik pojedynczej misji | Ukończenie, dobre nawyki × combo, czas | Gwiazdki, rankingi misji |
| **XP Reputacji** | Postęp długoterminowy | Suma punktów misji / 2, osiągnięcia, quiz | Rangi |
| **Żetony** | Waluta kosmetyczna | Gwiazdki, osiągnięcia, wyzwania dzienne, napiwki NPC | Warsztat: kolory ramy, naklejki, wzory kasków, dźwięki dzwonka, ślady opon, avatary |
| **Mastery** | Opanowanie reguły (0–100) i modułu (średnia) | Poprawne zachowania w grze i odpowiedzi w quizie | Odblokowanie Licencji, „Mapa Umiejętności” |

**Napiwki NPC** — Pani Halina daje dodatkowe 5 żetonów w misjach WAW-A1-03 i WAW-B-01 za ukończenie bez naruszeń przepisów, niedozwolonego skrótu ani wpadnięcia do wody. Napiwek przysługuje przy pierwszej wypłacie za gwiazdki i przy każdej poprawie ich liczby. Powtórzenie wyniku, gorszy wynik i porażka nie dają napiwku. Kwotę określa pole `napiwek.zetony` w danych misji.

**Zasada nadrzędna:** wyposażenie obowiązkowe (kask, światła, odblask, dzwonek, hamulec) **nigdy nie jest do kupienia** — jest darmowe i trzeba je *założyć/włączyć*. Za żetony kupuje się tylko wygląd.

### Warsztat (M15, #232 i #236)

W `content/warsztat.yaml` każdy płatny przedmiot ma stałą stawkę z `balans.warsztat`. Eksport do gry zamienia ją na liczbę żetonów. Limonka kosztuje 40 żetonów, czyli tyle, ile dają dwie różne misje po dwie gwiazdki albo cztery po jednej. Koral, Pasek i Kryształ kosztują po 60. Groszki i Miedź kosztują po 90 i wymagają rangi Kurier. Złoty dzwonek odblokowuje zdana Licencja Szprychy, także w starszych zapisach. Nie można go kupić za żetony. Cały katalog widać od początku. Bez losowania, rotacji, terminów i prawdziwych pieniędzy.

Gwiazdka, Błyskawica, Serce i Liść kosztują po 40 żetonów. Ślady Szron i Żar kosztują po 60, a portrety Kometa i Echo po 90. Można założyć jedną naklejkę na ramę, jeden ślad i jeden awatar. Zdobyte rzadkie naklejki z wyzwań i Sezonu trafiają do wyboru bez opłaty. Pozostają w kolekcji także po zdjęciu z ramy.

Od wersji v18 profil przechowuje zakupy i po jednym aktywnym przedmiocie z każdej kategorii. Migracja zachowuje saldo oraz bezpłatne ustawienia kasku i dzwonka. Potwierdzenie zakupu odejmuje żetony i dodaje przedmiot w jednej transakcji. Kolejne zmiany wyglądu i brzmienia są darmowe. Zdjęcie dodatku zachowuje go w kolekcji. Kosmetyka nie zmienia fizyki, widoczności dla silnika zasad, werdyktów, punktów ani XP.

## 2. Punkty w misji

| Zdarzenie | Punkty |
|---|---|
| Ukończenie misji | +1000 |
| Dobry nawyk (werdykt `good`: zasygnalizowanie skrętu, ustąpienie pierwszeństwa, pełne zatrzymanie na STOP, przeprowadzenie roweru przez pasy, obejrzenie się przed manewrem, włączenie świateł o zmroku…) | +50 × mnożnik combo |
| Bonus czasu (tylko jeśli 0 błędów `major`) | do +500, liniowo: pełny przy czasie ≤ `par_s`, 0 przy `limit_s` |
| Bonus płynności (przesyłka delikatna, pasek wstrząsów < 30%) | +200 |
| Błąd drobny (`minor`: brak sygnalizacji, jazda chodnikiem bez uprawnienia, brak świateł o zmroku…) | −150, reset combo, Uwaga Drogówki +1 |
| Błąd poważny (`major`: wjazd na czerwonym, nieustąpienie pieszemu na przejściu, wymuszenie pierwszeństwa z kolizją/near-miss, wjazd na przejazd przy opuszczanych zaporach) | −300 i reset combo. Poniżej progu gracz wraca do punktu kontrolnego bez pauzy, z zachowaniem czasu i kar. Osiągnięcie progu `misja.major_do_porazki` (domyślnie 1) kończy próbę i otwiera okno porażki z powtórką. |
| Nieudana próba | 0 punktów, 0 gwiazdek. Dobre werdykty z próby nie podnoszą wyniku, rekordu serii ani postępu wyzwań. |

**Gwarancja „skrót się nie opłaca”:** test jednostkowy w `progression/` musi wykazać, że dla każdej misji z oznaczonym skrótem `max(bonus_czasu_ze_skrótem) − kara(błędy na skrócie) < 0` w porównaniu z trasą zgodną z przepisami. Bonus czasu znika przy jakimkolwiek `major` oraz przy naruszeniu zakazu na oznaczonym skrócie. Ta sama zasada obowiązuje Turbo.

## 3. Seria Bezpieczeństwa (combo)
Odpowiednik szału punktowego z GTA2, ale za dobre zachowania.
- Start ×1. Co 3 kolejne werdykty `good` bez `minor/major` → mnożnik +1, max **×5**.
- Przy ×3 i więcej wokół roweru pojawia się świecący ślad, DJ Dzwonek rzuca komentarz.
- `minor` lub `major` → reset do ×1.
- Każda próba misji zaczyna się z mnożnikiem ×1. Rekord „Najdłuższa Seria” jest zapisywany po ukończeniu misji, przy dobrowolnym wyjściu z aktywnej misji i w wolnej jeździe.

## 4. Uwaga Drogówki
- Licznik 0–3 (ikonki gwizdka w HUD-zie). Każdy `minor` +1. W wolnej jeździe `major` od razu wypełnia licznik.
- Sierżant Ola wybiera **pytanie kontrolne** dotyczące reguły, która wypełniła licznik. Pytanie czeka na [bezpieczny postój lub metę](08_ux_sterowanie_audio.md#pytania-i-zdarzenia-drogowe). Porażka ma pierwszeństwo. W jednej próbie misji Ola zadaje najwyżej jedno pytanie kontrolne. Ponowne zapełnienie licznika nie daje kolejnej szansy na premię i nie blokuje wyniku. Każdy werdykt, również powtórzony lub wydany w oczekiwaniu na pytanie, trafia do wyniku próby.
  - dobra odpowiedź → licznik 0, +100 pkt „Mądra Głowa”, +15 mastery reguły,
  - zła odpowiedź → wyjaśnienie i koniec próby w kampanii. W wolnej jeździe licznik wraca do 1.
- Licznik spada o 1 co 60 s czystej jazdy, o ile pytanie nie czeka na odpowiedź. Poziom podpowiedzi nie zmienia punktów, kar, progu `major_do_porazki` ani postępu w opanowaniu reguł.

## 5. Mastery (opanowanie przepisów)
Dla każdej reguły `ruleId`:
- `good` w grze: +10 (limit +30 na regułę na dzień — przeciw nabijaniu),
- poprawna odpowiedź w quizie: +15, błędna: −5,
- `minor`: −10, `major`: −20,
- zakres 0–100, start 0. Mastery modułu = średnia reguł modułu.
- **Ważenie treści:** prawdopodobieństwo wylosowania zdarzenia/pytania dla reguły ∝ `(100 − mastery) + 10`. Najsłabsze przepisy wracają najczęściej.
- **Pytania — system Leitnera:** 5 pudełek, odstępy 0/1/3/7/14 dni sesji gry; błąd → pudełko 1.
- **Mapa Umiejętności:** 8 odznak modułów (brąz ≥40, srebro ≥70, złoto ≥90).

## 6. Gwiazdki, rangi, Licencja

**Gwiazdki misji:**
- ★ — ukończona,
- ★★ — ukończona, max 1 błąd `minor`, 0 `major`,
- ★★★ — 0 błędów, czas ≤ `par_s`, liczba dobrych nawyków ≥ `min_dobre_nawyki`.
Żetony: 10 / 20 / 35 za 1/2/3 gwiazdki (płatne różnicowo przy poprawie wyniku).

**Rangi (XP):**
| Ranga | XP | Odblokowuje |
|---|---|---|
| Żółtodziób | 0 | Miasteczko, akt 1 |
| Kurier | 2 000 | Akt 2, quiz, wyzwania dzienne |
| Kurier Pro | 6 000 | Misje poboczne, nocne kursy |
| Pilot Miejski | 12 000 | Akt 3, rankingi tygodniowe |
| Mistrz Szlaku | 20 000 | Egzamin Licencji (+ wymóg mastery) |
| Legenda Szprychy | Licencja zdana | Złoty dzwonek, tryb Sezon, tytuł przy nicku |

**Egzamin „Licencja Szprychy”** (wartości w `balans.yaml`, domyślnie wzorowane na egzaminie szkolnym):
- Warunki dostępu obejmują ukończenie kampanii jednego miasta, rangę Mistrz Szlaku i mastery każdego modułu ≥70.
- Teoria obejmuje 25 pytań losowanych bez powtórzeń. M01–M07 mają po dwa zagwarantowane miejsca. Pozostałe miejsca są dzielone proporcjonalnie do liczby pozostałych pytań w każdym module, w tym M08. Ziarno ustala wybór i kolejność pytań. Próg zaliczenia to **80%**.
- Plac: wynik to suma punktów z sześciu elementów. Domyślnie czysty element daje **1 pkt**, drobny błąd **0,5 pkt**, a poważny błąd **0 pkt**. Decyduje najpoważniejszy błąd w danym elemencie. Próg **90%** to **5,4 z 6 pkt**, więc jeden drobny błąd daje zaliczenie (5,5 pkt), a dwa drobne lub jeden poważny dają 5 pkt. Parametry w `content/balans.yaml` opisują próbę w grze i wymagają porównania z aktualnymi kryteriami egzaminu szkolnego.
- Przejazd kontrolny: trasa w mieście, 0 błędów `major`, max 2 `minor`.
- Po zaliczeniu wszystkich części gracz może wydrukować certyfikat z nickiem, datą wydania i wynikiem.
- Komunikat: „Licencja Szprychy to trening. Prawdziwą kartę rowerową wydaje szkoła po egzaminie.”

### Legenda Szprychy i Sezon (#234)

Po zdaniu Licencji gra dodaje tytuł „Legenda Szprychy” przy nicku w menu, wyborze profilu, wynikach i włączonych przez rodzica rankingach. Ustawienie „Ukryj tytuł przy nicku” dotyczy jednego profilu. Ukrycie tytułu zachowuje dostęp do Sezonu.

W menu **Sezon** można wybrać dowolne z ośmiu miast. Panel pokazuje wyzwanie DJ-a Dzwonka z §9 i trzy zlecenia. Przy pierwszym otwarciu miasta w tygodniu gra zapisuje poziomy opanowania reguł. Wybiera trzy różne trasy i przepisy spośród najsłabiej opanowanych, które da się ćwiczyć na tej mapie. Remisy rozstrzyga generator na podstawie miasta, lokalnego tygodnia ISO i ziarna profilu. W poniedziałek nowy zestaw zastępuje poprzedni bez odliczania i kar za przerwę.

Od M17b profil v21 zapisuje wersję generatora osobno dla każdego zestawu miasta. Wczytane zestawy bez wersji dostają wersję 1, zachowują kolejność i identyfikatory zadań oraz stan ukończenia. Nowe zestawy dostają wersję 2 i mogą zawierać [przegląd u Kazika](03_misje.md#garaż-pana-kazika-240), także przy pierwszym otwarciu innego miasta w tym samym tygodniu.

Przejazd trzeba ukończyć bez naruszenia przepisów i bez wpadnięcia do wody. Pomyłkę w pytaniu na postoju można poprawić. Za komplet trzech zleceń w danym mieście profil dostaje raz w tygodniu 30 żetonów (`sezon.zetony` w `content/balans.yaml`). Pierwszy komplet daje też rzadką naklejkę „Złota korona”. Wyzwanie miasta zachowuje własny postęp i nagrody. Po włączeniu rankingów przycisk w panelu otwiera istniejące tablice sezonowe z §7.

## 7. Rankingi

**Lokalne (MVP, offline):** najlepsze wyniki misji, rekord serii, ranking placu i statystyki tygodnia.

Mapa Umiejętności pokazuje XP, ukończone misje (także zlecenia dnia i Sezonu), dystans jazdy w metrach, najdłuższą Serię Bezpieczeństwa i liczbę różnych reguł, których opanowanie wzrosło choć raz. Prowadzenie roweru i wymuszone przesunięcia nie zwiększają dystansu. Tydzień zaczyna się w poniedziałek o północy w strefie Europe/Warsaw. Gra pokazuje obok wyniki poprzedniego tygodnia, jeśli są dostępne. Liczniki działają również przy wyłączonych rankingach i wolniejszym tempie gry. Nie ma nagrody za czas gry.

W Arcade plac mierzy czas wszystkich sześciu ćwiczeń. Czas płynie podczas wykonywania zadania, także przy zatrzymaniu roweru, i pomija pauzę oraz przerwy na informację zwrotną. Do rankingu i medali kwalifikuje się przejazd bez błędów. Progi złota, srebra i brązu wynoszą domyślnie odpowiednio 33, 42 i 55 s. Profil przechowuje pięć najszybszych różnych czasów oraz trasę najlepszego przejazdu do odtworzenia na placu. Geometria i parametry fizyki identyfikują wersję rankingu.

**Online (M10, opcjonalne, za zgodą rodzica):**
| Ranking | Co się liczy | Reset |
|---|---|---|
| Misje na czas (per misja, per miasto) | Punkty, tylko przejazdy z 0 `major` | sezonowo |
| Tygodniowy XP | XP zdobyte w tygodniu | co poniedziałek |
| Najdłuższa Seria Bezpieczeństwa | Liczba `good` z rzędu | sezonowo |
| Plac manewrowy | Czas czystego przejazdu | sezonowo |
| Ranking klasy | XP i mastery uczniów z kodu klasy | ustala nauczyciel |
| Miasto kontra miasto | Suma czystych kilometrów graczy Warszawy vs Wrocławia | co tydzień (wydarzenie DJ-a Dzwonka) |

Zasady: nicki wyłącznie z generatora („Szybki Jeż 42”, „Dzielna Szprycha 7”), awatary z gry, brak czatu i wolnego tekstu. Pokazujemy top 50 + pozycję gracza. Ranking tygodniowy podzielony na ligi (Brąz/Srebro/Złoto, awans top 20%), żeby młodsze dzieci też miały szansę wygrać.

**Ochrona przed oszustwem:** serwer przyjmuje wynik z `seed`, wersją misji i skrótem logu wejść; v1 — walidacja wiarygodności (czas ≥ fizyczne minimum trasy, limity punktów); v2 — deterministyczne odtworzenie logu wejść na serwerze.

## 8. Osiągnięcia (przykłady; pełna lista w `content/osiagniecia.yaml`)
Ręka w górę (50 zasygnalizowanych skrętów) · Pan Pierwszeństwo (100× poprawnie ustąpione) · Zebra Friendly (30× przeprowadzony rower przez pasy) · Nocny Marek (10 nocnych kursów bez błędu) · Kolekcjoner (cały Album Znaków) · Krasnologia (100 krasnali) · Syreni Śpiew (10 syrenek) · Seria ×5 · Seria 100 · Złoty Plac · Mistrz Ronda · Pierwsza Pomoc · Turbo nawrócony · Obywatel Dwóch Miast (obie kampanie) · Legenda Szprychy.

## 9. Wyzwania dzienne i tygodniowe
- 3 wyzwania dziennie, generowane z szablonów, z naciskiem na najsłabszy moduł gracza: „Zasygnalizuj 10 skrętów”, „Przejedź 3 ronda bez błędu”, „Odpowiedz na 5 pytań o znaki”.
- Wyzwanie tygodnia miasta (fabularne, od DJ-a Dzwonka).
- Nagrody: żetony, rzadkie naklejki. **Brak** mechanik FOMO (żadnych serii dni z karą za przerwę, żadnych odliczanych ofert).

Zdobyte Złote słońce, Złoty księżyc i Złotą śnieżynkę można założyć w Warsztacie. Gra odczytuje je z kolekcji profilu, również po zakończeniu tygodnia.

## 10. Zdrowe nawyki gry
Po 30 min gry (konfigurowalne przez rodzica): Kazik proponuje przerwę („Czas na prawdziwy rower! Kask na głowę!”). Bez blokady, ale bez nagród za maraton.
