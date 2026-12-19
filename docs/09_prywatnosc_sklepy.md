# 09 — Prywatność dzieci, bezpieczeństwo i sklepy

## Zasady (privacy by design)
1. **Domyślnie zero danych osobowych.** Profil = nick z generatora + avatar + postęp (w tym lokalny [miernik spadku błędów](#spadek-błędów-w-regule-323)), przechowywane lokalnie (IndexedDB / Capacitor Preferences).
2. **Wiek** pytamy tylko jako przedział („mam mniej niż 10 lat / 10–15 / 16+”) wyłącznie w celu dopasowania treści (np. KASK-01, jazda pod opieką) — przechowywany lokalnie.
3. **Brak zewnętrznej analityki, reklam, SDK społecznościowych, czatu, wolnego tekstu.** Jeżeli potrzebna telemetria błędów — własny, anonimowy endpoint, bez identyfikatorów urządzenia, wyłączalny, tylko po zgodzie rodzica.
4. **Rankingi online (M10)** — włączane przez rodzica w Strefie Rodzica. Na serwer trafia: losowy identyfikator profilu (UUID generowany lokalnie), nick z generatora, avatar id, wyniki. Brak e-maila, imienia, lokalizacji.
5. **Kody klas (M10):** nauczyciel tworzy klasę (konto nauczyciela z e-mailem — to dorosły), uczniowie dołączają kodem, widoczni pod nickiem. Nauczyciel może przypisać nickom etykiety tylko lokalnie w swojej przeglądarce (nie na serwerze).
6. **Linki zewnętrzne** (polityka prywatności, strona projektu) wyłącznie w Strefie Rodzica, za bramką.
7. **Dane na serwerze** w UE, możliwość usunięcia profilu z serwera jednym przyciskiem.

### Statystyki tygodnia (#299)

Profil v22 zapisuje lokalnie datę poniedziałku, XP, liczbę ukończonych misji, dystans, rekord serii i identyfikatory reguł z postępem w bieżącym tygodniu. Z poprzedniego tygodnia pozostają tylko sumy i rekord, w tym sama liczba reguł. Gra nie wysyła tych zestawień na serwer, również przy włączonych rankingach. Usunięcie profilu w Strefie Rodzica usuwa oba zestawienia.

### Spadek błędów w regule (#323)

Profil v24 zapisuje lokalnie wyniki pierwszych 10 sytuacji każdego przepisu podczas jazdy: liczbę sytuacji i maskę bitową pomyłek. Po dziesiątej sytuacji zapis się nie zmienia. Starsze profile zaczynają bez zapisu. Strefa Rodzica, dostępna za bramką, porównuje liczbę błędów w sytuacjach 1–5 i 6–10 i pokazuje przepisy, w których błędów ubyło co najmniej o próg `postep.spadek_bledow_min` z `content/balans.yaml` (obecnie 50%). Dziecko nie widzi tego zestawienia. Gra nie wysyła zapisu ani wyniku na serwer, również przy włączonych rankingach i w klasie. Profil sesyjny, działający bez dostępu do pamięci urządzenia, trzyma zapis tylko w pamięci do zamknięcia gry. Usunięcie profilu z urządzenia usuwa zapis.

### Przepisy do powtórki w klasie (#254)

**Wysyłka.** Po włączeniu rankingów przez rodzica [klient](../src/rankings/RankingClient.ts) dołącza pole `practiceRuleIds` do zgłoszenia do klasy (`POST /v1/class/join`) i aktualizacji wyników (`PUT /v1/class/progress`). Lista zawiera do 5 różnych identyfikatorów przepisów. Gra [wybiera](../src/progression/mastery.ts) te, które uczeń już ćwiczył i opanował najsłabiej. Bierze pod uwagę tylko wyniki dopuszczone do rankingu, niższe od progu `licencja.mastery_min_modul` w `content/balans.yaml` (obecnie 70%). Lista nie zawiera ocen, odpowiedzi, liczby błędów, czasu ani miejsca zdarzeń.

**Przechowywanie.** [Serwer](../server/src/classes.ts) wiąże wpis w tabeli `class_practice` z członkostwem ucznia. Przechowuje ostatnią listę i informacje o tym, które z jej pozycji pomijać po resecie. Każda przesłana lista zastępuje poprzednią. Pusta lista czyści wskazania, a brak pola u starszego klienta pozostawia je bez zmian. Wpis nie ma terminu wygaśnięcia i pozostaje w bazie do usunięcia członkostwa.

**Reset klasy.** Serwer oznacza bieżące wskazania jako stan początkowy i pomija je w raporcie. Jeśli uczeń dotąd nie przesłał listy lub dołącza po resecie, jego pierwsza lista wyznacza stan początkowy. Przepis z tego stanu liczy się ponownie, gdy zniknie z listy ucznia i na nią wróci.

**Widoczność.** Tylko nauczyciel prowadzący klasę otrzymuje [raport](../src/teacher/main.ts). Obejmuje on do 10 przepisów, od najczęściej wskazywanego. Każdy musi wystąpić u co najmniej 3 różnych uczniów. Panel pokazuje tytuł przepisu, moduł i liczbę uczniów. Raport nie zawiera nicków, etykiet ani identyfikatorów członkostwa. Osobna tabela wyników z nickami nie zawiera list przepisów. Uczniowie nie otrzymują list ani raportu.

**Usuwanie.** Wyłączenie rankingów wstrzymuje wysyłkę i pozostawia wpis na serwerze. Opuszczenie klasy lub [usunięcie profilu z serwera](../server/src/store.ts) usuwa członkostwo wraz z listą i stanem początkowym. Usunięcie klasy lub konta nauczyciela usuwa te dane wszystkich uczniów w usuwanych klasach.

### Profile na wspólnym urządzeniu (#228)

Gra zapisuje lokalnie do czterech osobnych profili. Indeks zawiera klucz lokalny, wygenerowany nick, identyfikator awatara i czas ostatniego użycia. Dotychczasowy zapis staje się pierwszym profilem. Każdy użytkownik urządzenia może wybrać dowolny profil. Wybór służy do rozdzielenia postępów, a dostęp do ustawień rodzica wymaga rozwiązania zadania.

Każdy profil ma własne ustawienia rodzica, losowy UUID rankingów i osobną zgodę. Nowy profil ma rankingi wyłączone. Synchronizacja rozpoczyna się dopiero po otwarciu danego profilu. Indeks pozostaje na urządzeniu. Wygląd postaci pozostaje wyłącznie w lokalnym profilu, znika przy jego usunięciu i nie zmienia awatara w rankingu.

**Usuń profil z serwera** zachowuje lokalny postęp. **Usuń profil z urządzenia** wymaga dodatkowego potwierdzenia w Strefie Rodzica i usuwa zapis oraz wpis w indeksie. Jeśli rodzic udzielił wcześniej zgody na rankingi i dane serwerowe nie zostały jeszcze usunięte, gra najpierw wysyła żądanie ich usunięcia. W razie braku potwierdzenia zachowuje lokalny profil i UUID do ponowienia próby. Profil bez zgody można usunąć w całości offline.

Po włączeniu rankingów gra może przesłać flagę widoczności tytułu „Legenda Szprychy” dla istniejącego UUID. Sam tekst pochodzi z gry. Ukrycie tytułu w ustawieniach aktualizuje rankingi przy najbliższej synchronizacji za zgodą rodzica. Zestawy Sezonu i zapis poziomów opanowania reguł używany do ich doboru pozostają na urządzeniu.

### Audyt przepływu danych M11–M16 · 17.12.2026 · #242

| Zakres | Dane i warunek |
| --- | --- |
| Tylko lokalnie | Indeks profili, zakupy i wyposażenie Warsztatu, żetony, naklejki, zestawy Sezonu i ich postęp, szczegóły wyzwań i kart quizu, ustawienia minimapy, kamery, podpowiedzi, tempa i blokad rodzica, tryb dla daltonistów. Wyniki pierwszych 10 sytuacji każdego przepisu do miernika spadku błędów (#323). Tytuł w wyborze profilu gra wylicza przy odczycie. |
| Ranking po zgodzie dla wybranego profilu | UUID w nagłówku autoryzacji. `POST /v1/scores` przesyła wygenerowany nick, identyfikator awatara i wynik określony przez [schemat](../src/content/rankings.ts). Obejmuje on typ, wersję, ziarno, skrót danych wejściowych i pola właściwe dla tablicy, np. czas i błędy lub tydzień i XP. Przejazd w zwolnionym tempie nie kwalifikuje się. Stałe `speedPercent: 100` w wyniku przejazdu potwierdza normalne tempo. |
| Legenda | Tylko gdy `GET /v1/rules` zwróci `legend` w `features` i gracz ma Licencję, wynik może zawierać dodatkowe pole logiczne `legend`. Zmianę widoczności przesyła też `PUT /v1/profile/title` z samą flagą. Serwer bez tej funkcji nie otrzymuje flagi ani osobnego żądania. |
| Klasa po dołączeniu | Kod przy dołączaniu, później identyfikator członkostwa, wygenerowany nick, XP i zbiorcze wyniki modułów M01–M08. Od #255 także do 5 identyfikatorów przepisów do powtórki. Szczegółowa historia odpowiedzi i poziomy poszczególnych reguł pozostają lokalne. |

[Klient](../tests/rankings/client.test.ts) sprawdza pełne treści wysyłanych wyników dla trzech wariantów serwera, osobną zgodę oraz usunięcie profilu z wyposażeniem i Sezonem bez naruszania drugiego zapisu. [Testy serwera](../server/tests/api.test.ts) obejmują odrzucenie pól lokalnych i dowolnego tekstu oraz usunięcie wyników, tytułu i członkostwa. [Testy zapisu](../tests/progression/save.test.ts) sprawdzają fizyczne usunięcie rekordu w IndexedDB i adapterze Preferences. Zakres kontroli obejmuje kod i lokalny serwer testowy. Retencję logów oraz kopii zapasowych musi potwierdzić operator. [Szablon dla sklepów](../legal/deklaracje-sklepowe.md).

### PWA i jakość grafiki

PWA pobiera mapy miast, playlisty stacji i nagrania lektora z tego samego źródła co grę. Pliki trafiają do lokalnego Cache Storage dopiero po użyciu danej funkcji. Menu, Miasteczko i treść lekcji są dostępne od pierwszej ukończonej instalacji. Aktualizacja zachowuje pobrane pliki o tej samej sumie kontrolnej.

Automatyczny profil grafiki uwzględnia dotyk, liczbę procesorów logicznych udostępnianą przez przeglądarkę oraz czas klatek na początku jazdy. Gra oblicza wybór w pamięci i nie zapisuje ani nie wysyła pomiarów ani informacji o urządzeniu. W zapisie gry znajduje się wyłącznie ustawienie wybrane przez gracza.

## Dokumenty do przygotowania (przez człowieka, Codex tworzy szablony w `legal/`)
- Polityka prywatności (wersja dla rodzica + wersja obrazkowa dla dziecka).
- Regulamin.
- Klauzula „materiał edukacyjny pomocniczy, stan prawny na dzień: …; Licencja Szprychy nie jest kartą rowerową”.
- Informacja o recenzji merytorycznej (kto zweryfikował treść).

## Sklepy — wydanie mobilne offline po M17–M19 (#258)

[Paczka mobilna](../vite.config.ts) nie zawiera panelu nauczyciela. Przy pustym `VITE_RANKING_URL` [start gry](../src/scenes/Preload.ts) pomija klienta rankingów, a [konfiguracja Strefy Rodzica](../src/platform/parentZoneConfig.ts) wyłącza dostęp do rankingów i klas. Nie wystarczy wyłączyć zgody w jednym profilu.

- [Profil](../src/core/progressStore.ts) i indeks pozostają na urządzeniu w [Preferences](../src/platform/preferencesProgress.ts) lub IndexedDB. [Garaż](../src/gameplay/garage/progress.ts) zmienia lokalny poziom opanowania reguł. Sezon zapisuje tydzień, miasto, wersję generatora, poziomy użyte do doboru trasy i stan trzech zleceń.
- [Kolekcje](../src/progression/collections.ts) to listy identyfikatorów figurek. Album wylicza z nich liczniki. Zdjęcia znaków są wycinkami obrazu gry. Minimapę zasila fikcyjna mapa. Gra nie potrzebuje aparatu ani lokalizacji dziecka.
- Generator zrzutów blokuje żądania poza lokalnym serwerem i zgłasza próbę połączenia jako błąd. Wydawca dodatkowo sprawdza ruch sieciowy podpisanych paczek, końcowy manifest Androida i raport prywatności iOS. [Manifest iOS](../ios/App/App/PrivacyInfo.xcprivacy) deklaruje brak śledzenia i zbierania danych oraz lokalne użycie UserDefaults (`CA92.1`).

### Google Play

- **Families** — zadeklaruj faktyczną grupę odbiorców, brak reklam i zakupów za pieniądze. Sprawdź zgodność bibliotek i podaj adres polityki prywatności. Kategoria Gry → Edukacyjne.
- **Data safety** — po potwierdzeniu powyższych warunków brak zbierania i udostępniania danych użytkownika.
- **IARC** — wypełnij ankietę według treści poniżej. Sprawdź przyznane klasyfikacje regionalne przed publikacją.

### Apple App Store

- **Kids Category** — grupa 9–11 lat. Sprawdź bramkę przed linkami, politykę prywatności, brak reklam, zakupów za pieniądze i zewnętrznej analityki. Osobno wypełnij ankietę klasyfikacji wiekowej.
- **App Privacy** — po weryfikacji paczki „Data Not Collected”. Bez śledzenia.
- Build iOS wymaga macOS + Xcode (lub usługi CI z runnerem macOS) i konta Apple Developer.

### Treść ankiet IARC i Apple

- Brak przemocy i krwi. Zdarzenie drogowe prowadzi do zatrzymania i lekcji. Pierwsza pomoc pokazuje bezpieczne zachowanie przy upadku bez drastycznych obrażeń. Sierżant Ola jest mentorką.
- Brak hazardu, jego symulacji i płatnych losowań. Losowanie usterek i dobór nagród odbywają się bez stawki. Żetonów nie kupuje się za pieniądze, a gracz zna przedmiot i cenę przed wyborem w Warsztacie.
- Brak czatu, publikowania treści użytkowników i kontaktu między graczami. Nick pochodzi z generatora, zdjęcia znaków pozostają lokalne.

### Osobny wariant sieciowy — klasy i raport nauczyciela

Przed włączeniem serwera ponownie oceń obie deklaracje według [szablonu wydawcy](../legal/deklaracje-sklepowe.md). Nawet opcjonalna synchronizacja po zgodzie oznacza transmisję danych. Do zakresu rankingów z audytu powyżej klasy dodają kod przy dołączeniu, identyfikator członkostwa, nick, XP i zbiorcze poziomy modułów. Sprawdź też dane konta dorosłego w panelu internetowym.

W obu formularzach uwzględnij też [listę przepisów do powtórki](#przepisy-do-powtórki-w-klasie-254). Serwer przechowuje listę powiązaną z członkostwem, mimo że nauczyciel widzi w raporcie wyłącznie zbiorcze liczby bez nicków. Przed wydaniem zaktualizuj politykę prywatności i potwierdź u operatora terminy usuwania danych z logów i kopii zapasowych.
