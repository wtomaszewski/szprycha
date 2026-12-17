# Serwer rankingów i klas

## Lokalnie

Wymagany jest Node.js 24. Z katalogu repozytorium:

```sh
npm ci
npm run test:server
npm run build:server
RANKING_ORIGINS=http://127.0.0.1:5173 npm run start:server
curl http://127.0.0.1:8787/v1/health
```

Serwer korzysta z wbudowanych `node:http` i `node:sqlite`. Build zapisuje program i katalog reguł w `server/dist/`. Katalog jest wyliczany z wersjonowanych danych gry. Przy zmianie logiki fizyki, oceny lub naliczania XP należy zmienić odpowiedni klucz wersji w `tools/ranking-rules.ts` lub w `placCourseKey`. Build serwera jest osobnym poleceniem i osobnym zadaniem CI.

| Zmienna                       | Domyślnie              | Znaczenie                                                                                                                                                  |
| ----------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RANKING_HOST`                | `127.0.0.1`            | Adres nasłuchu. W kontenerze `0.0.0.0`.                                                                                                                    |
| `RANKING_PORT`                | `8787`                 | Port HTTP.                                                                                                                                                 |
| `RANKING_DB`                  | `data/rankings.sqlite` | Ścieżka względem katalogu `server/` przy uruchomieniu przez npm. `:memory:` pozwala testować lokalnie.                                                     |
| `RANKING_ORIGINS`             | pusta lista            | Dokładne adresy origin oddzielone przecinkami, np. `https://gra.example,capacitor://localhost`. Skonfiguruj rzeczywiste originy web i aplikacji mobilnych. |
| `RANKING_REQUESTS_PER_MINUTE` | `240`                  | Limit żądań aplikacji na adres połączenia w oknie 60 s.                                                                                                    |
| `RANKING_SEASON_START`        | `2026-01-05`           | Data odniesienia cyklu sezonów w formacie RRRR-MM-DD w Warszawie.                                                                                          |
| `RANKING_SEASON_WEEKS`        | `13`                   | Długość sezonu w tygodniach, od 1 do 52.                                                                                                                   |

## Klient web i PWA

W osobnym terminalu ustaw adres API przy budowaniu lub uruchamianiu klienta:

```sh
VITE_RANKING_URL=http://127.0.0.1:8787 npm run dev -- --port 5173
```

Przy wdrożeniu ustaw `VITE_RANKING_URL` na adres HTTPS i dodaj origin klienta do `RANKING_ORIGINS`. W grze otwórz Strefę Rodzica, rozwiąż działanie i włącz rankingi. Starsze ustawienie z M10a dotyczyło lokalnej wersji interfejsu. Gra prosi ponownie o zgodę na korzystanie z usługi.

Klient zapisuje do 50 oczekujących przejazdów na urządzeniu. Po odzyskaniu połączenia porównuje lokalną wersję z katalogiem `GET /v1/rules` i ponawia wysyłkę. Wynik z inną wersją wypada z kolejki. Tygodniowy XP nalicza się od chwili zgody, w strefie `Europe/Warsaw`. Wyłączenie rankingów usuwa niewysłane wyniki. Potwierdzenie usunięcia z serwera działa także po wyłączeniu funkcji i zachowuje lokalne postępy.

`npm run test:e2e -- tests/e2e/rankings.spec.ts` uruchamia lokalny serwer M10b z bazą SQLite w pamięci oraz produkcyjny build gry z adresem tego API.

## Kontrakt API

Żądania z tożsamością używają nagłówka `Authorization: Bearer <UUIDv4>`. Jest to losowy UUID profilu z M10a. Klient przechowuje go lokalnie i używa jako prywatnego klucza dostępu do profilu. Wysyła go przez HTTPS. Odpowiedzi i publiczne tabele pomijają UUID. Błędy API mają postać `{"error":"kod"}` i nie powtarzają treści żądania.

| Metoda i ścieżka           | Zachowanie                                                                                                                                                                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /v1/health`           | Status procesu.                                                                                                                                                                                                                                                                                   |
| `GET /v1/rules`            | Katalog wersji, dostępnych misji i granic wiarygodności związanych z grą.                                                                                                                                                                                                                         |
| `POST /v1/scores`          | Przyjmuje JSON `{ nickname, avatarId, score }` z prawidłowym UUID w nagłówku. Zwraca `201` dla zapisanego wyniku, `200` z `accepted: false` dla ponowienia lub niższego tygodniowego XP, `400` dla błędnego schematu, `409` dla XP spoza bieżącego tygodnia i `422` dla wyniku niespójnego z grą. |
| `GET /v1/rankings?board=…` | Do 50 wpisów w `top` oraz pozycja profilu w `self` przy przekazaniu UUID.                                                                                                                                                                                                                         |
| `GET /v1/leagues`          | Dostępne ligi oraz liga profilu przy przekazaniu UUID.                                                                                                                                                                                                                                            |
| `DELETE /v1/profile`       | Jednym żądaniem usuwa profil, XP, wyniki, dowody ponowień, ligę i wkład w wyniki miast. Zawsze `204` dla poprawnego UUID, także po powtórzeniu. Klient usuwa oczekujące wysyłki profilu i po ponownej rejestracji używa nowego UUID.                                                              |

Opcjonalne pole `legend` w `POST /v1/scores` przyjmuje wyłącznie wartość logiczną. Zgłoszenie bez pola zachowuje widoczność tytułu. `PUT /v1/profile/title` z tym samym nagłówkiem UUID i JSON `{"legend":false}` lub `{"legend":true}` zmienia widoczność bez ponownego przesyłania wyniku i zwraca `204`. Widoczny tytuł daje `legend: true` przy nicku w wynikach publicznych i klasowych. Brak pola w starszej odpowiedzi oznacza brak tytułu. `DELETE /v1/profile` usuwa również flagę.

**Wdrożenie** klienta i serwera może przebiegać w dowolnej kolejności. Serwer ogłasza obsługę tytułów i portretów w odpowiedzi `GET /v1/rules` przez `"features": ["legend", "portraits"]`. Jeśli lista nie zawiera `legend` lub brakuje jej w odpowiedzi, klient wysyła wyniki i tygodniowy XP bez pola `legend` i pomija `PUT /v1/profile/title`. Starsi klienci ignorują dodatkowe pole `features`.

Awatary pochodzą z listy `src/content/avatars.ts`. W polu `avatarId` klient wysyła wyłącznie identyfikator. Gdy lista `features` zawiera `portraits`, może wysłać także `comet` lub `echo`. Serwer bez listy funkcji lub z samym `legend` otrzymuje kolor kasku. Klient obsługujący portrety pobiera tabelę z nagłówkiem `Accept: application/json; avatars=portraits`. Bez niego serwer zastępuje portrety w `top` i `self` kolorem `gold`, zachowując oryginał w bazie.

Formaty żądań są współdzielone z klientem przez `src/content/rankings.ts`. Każdy `score` podaje 32-bitowy `seed`, `version` odpowiadającą wersji gry i `inputHash` w postaci 64 małych cyfr szesnastkowych SHA-256. Skrót liczy klient z logu wejść. Sam log pozostaje lokalnie. Wersje misji, wolnej jazdy i XP należy powiązać z danymi używanymi przez dany build gry. Dla placu wersja to SHA-256 (UTF-8) istniejącego klucza `placCourseKey(plac, balans.plac)`. W v1 weryfikujemy format dowodu oraz granice fizyczne i punktowe. Odtworzenie przejazdu przewidziano na v2.

- `board=mission&city=warszawa&missionId=WAW-A1-01` pokazuje najlepsze punkty z ukończonej misji bez `major`. `mission` podaje czas w tickach, punkty, miasto i identyfikator misji oraz liczbę werdyktów, najdłuższą serię i czyste metry. Przejazdy przy normalnym tempie mają `speedPercent: 100`. Klient uwzględnia premię za czas na tablicy misji wyłącznie przy przejeździe bez błędów.
- `board=safety` pokazuje najdłuższy ciąg werdyktów `good` z jednej misji lub wolnego przejazdu. Wynik `ride` wolnej jazdy podaje te same dane jazdy co misja, poza punktami i identyfikatorem misji.
- `board=plac` pokazuje najlepszy czas całego czystego Arcade w tickach (60 ticków/s). Wynik `plac` podaje ticki, tempo oraz liczbę `minor` i `major`.
- `board=cities` sumuje czyste metry z misji i wolnej jazdy osobno dla Warszawy i Wrocławia w bieżącym tygodniu. `self` to lista miast, do których profil wniósł wkład, z metrami w `contributedMeters`. Dystans raportuje się w całych metrach jako część statystyk gry. Przejazd z błędem ma zero czystych metrów.
- `board=weekly-xp&league=bronze` pokazuje tygodniowe XP wybranej ligi (`bronze` Brąz, `silver` Srebro, `gold` Złoto). `weekly-xp` przesyła narastające XP zdobyte w danym tygodniu oraz jego poniedziałkową datę w `week`. Serwer zachowuje najwyższą wartość. XP podawaj z dokładnością do pół punktu jak w grze.

Rankingi misji, serii i placu resetują widok na początku sezonu. Przejazdy z kolejki trafiają do tygodnia i sezonu według czasu przyjęcia przez serwer. Ponowienie tej samej jazdy z tym samym ziarnem i skrótem jest neutralne także po resecie. Tygodniowe XP i rywalizacja miast resetują się w poniedziałek o północy w `Europe/Warsaw`. Przy pierwszym odczycie ligi lub zapisie po granicy tygodnia serwer awansuje górne 20% aktywnych graczy z każdej ligi (zaokrąglenie w górę). Gracz może awansować o jeden poziom w danym tygodniu. Liga pozostaje między sezonami. Remisy na tablicach rozstrzygane są deterministycznie, a przy XP kolejność jest taka sama jak przy awansie.

## Panel nauczyciela i klasy

Adresem panelu w buildzie web jest `/nauczyciel.html`. Przy wdrożeniu dodaj origin panelu do `RANKING_ORIGINS`. Odwiedź go w przeglądarce po uruchomieniu serwera i klienta z powyższymi ustawieniami. Sesja nauczyciela korzysta z nagłówka Bearer, wygasa po 12 godzinach, a panel przechowuje token w pamięci otwartej strony. Konto zapisuje adres e-mail i solony skrót scrypt. Etykiety nicków są zapisywane w pamięci lokalnej przeglądarki panelu. Konto, utworzone klasy i ich wyniki można usunąć w panelu.

Kod ma 10 znaków z 26-znakowego alfabetu. Losuje go kryptograficzny generator Node.js. Próby użycia kodu mają limit 60 na minutę na adres połączenia. Logowanie i rejestracja mają wspólny odrębny limit 30 na minutę. Kod daje możliwość dołączenia do klasy. Dostęp do rankingu wymaga aktywnego członkostwa albo sesji nauczyciela będącego właścicielem klasy. Zamknięcie albo zmiana kodu zatrzymuje nowe zapisy z poprzednim kodem, a członkowie zachowują dostęp. Jeden profil może należeć do jednej klasy. Klasa ma do 100 członków. Tabela ucznia zawiera 50 najwyższych miejsc i jego pozycję.

Rodzic włącza rankingi i zatwierdza dołączenie w Strefie Rodzica. Gra wysyła wygenerowany nick, łączny XP, opanowanie poszczególnych modułów i listę przepisów do powtórki wraz z identyfikatorem potrzebnym do uwierzytelnienia lub aktualizacji. Wyłączenie rankingów wstrzymuje synchronizację. Opuszczenie klasy usuwa członkostwo i wyniki klasy. Nauczyciel może wyzerować wyniki klasy względem ostatnich zsynchronizowanych wartości. Osoby, które dołączą po resecie, zaczynają od zera w rankingu tej klasy. Rankingi publiczne i lokalny postęp działają niezależnie od tego resetu.

Przy wdrożeniu #254 zaktualizuj serwer przed klientem i odśwież panel nauczyciela. Serwer tworzy tabelę `class_practice` również w istniejącej bazie. `POST /v1/class/join` i `PUT /v1/class/progress` przyjmują opcjonalne `practiceRuleIds` z maksymalnie 5 różnymi ID z `content/przepisy.yaml`. Pusta lista usuwa wskazania, brak pola w starszym kliencie zachowuje ostatnią listę.

Tylko `GET /v1/teacher/classes/:id` zwraca `practiceRules` (do 10 par `{ ruleId, students }` od 3 uczniów na przepis). Flaga `tooFewStudents` oznacza, że mniej niż 3 członków ma aktualne wskazania. Reset oznacza obecne wpisy jako stan początkowy. W klasie po resecie pierwsza lista ucznia stanowi stan początkowy także wtedy, gdy dołącza on później lub dotąd używał starszego klienta. Przepis ze stanu początkowego może znów wejść do raportu, gdy zniknie z listy ucznia i pojawi się na niej ponownie.

`npm run test:e2e -- tests/e2e/teacher.spec.ts` sprawdza panel i klienta gry z lokalnym API i bazą w pamięci.

## Kontener i wymagania hostingu w UE

```sh
docker build -f server/Dockerfile -t szprycha-rankings .
docker volume create szprycha-rankings
docker run --rm -p 127.0.0.1:8787:8787 \
  -v szprycha-rankings:/data \
  -e RANKING_ORIGINS=http://127.0.0.1:5173 szprycha-rankings
```

Kontener działa jako użytkownik `65532:65532`. Przy montowaniu katalogu hosta nadaj temu użytkownikowi prawo zapisu. Host, wolumin i ewentualne kopie danych muszą pozostać w UE. Używaj jednej instancji z lokalnym trwałym woluminem SQLite. Terminu dostępności kopii oraz usunięć z nich trzeba dopilnować przy wyborze hostingu.

Ustaw HTTPS i wyłącz logowanie żądań, nagłówków (w tym `Authorization`) i adresów IP także w proxy, na platformie i w monitoringu. W przypadku ucznia serwer zapisuje UUID, wygenerowany nick, identyfikator awatara, wyniki, listę przepisów do powtórki oraz metadane rankingów i członkostwa. Dla nauczycieli zapisuje adres e-mail, sól i skrót hasła oraz skrót tokenu sesji, nazwy i kody klas. Komunikaty diagnostyczne są stałe. Limit żądań używa niejawnego skrótu adresu połączenia w pamięci przez maksymalnie minutę. Za proxy wszystkie jego połączenia dzielą limit, więc skonfiguruj dodatkowy krótkotrwały limit na wejściu, z wyłączonym zapisem IP.

Usługa jest opcjonalna. Gra działa offline i korzysta z rankingów wyłącznie po skonfigurowaniu klienta oraz włączeniu funkcji przez rodzica.
