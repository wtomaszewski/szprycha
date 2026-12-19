# Przygotowanie wydania sklepowego

Ta instrukcja dotyczy wersji offline bez rankingów i klas. Produkcyjna paczka mobilna korzysta z Capacitor. Na urządzeniach sprawdź ją zgodnie z [instrukcją buildów mobilnych](BUILD_MOBILE.md).

## Materiały sklepowe

Zainstaluj Node w wersji z `.nvmrc`, zależności projektu i Chromium dla Playwright.

```sh
npm ci
npx playwright install chromium
npm run store:assets
```

Przygotowanie zależności i Chromium może wymagać sieci. Sam generator buduje lokalnie wariant `mobile` w katalogu tymczasowym. Wyłącza konfigurację rankingów i linków zewnętrznych, a Playwright dopuszcza tylko połączenia z lokalnym serwerem na `127.0.0.1`. Każde urządzenie ma osobną, świeżą sesję. Pełny zestaw jest wersjonowany w katalogu [`store/`](../store/). Po ponownym wygenerowaniu przejrzyj kadry i zatwierdź zmiany obrazów razem ze zmianą, która wymagała ich aktualizacji.

Generator tworzy 44 poziome zrzuty, grafikę promocyjną i ikonę. Dla każdej grupy Google Play wybierz osiem kadrów, dla każdej grupy App Store dziesięć. Kolejność odpowiada numerom plików. Przy pierwszym generowaniu po zmianie listy sprawdź, czy w katalogach nie zostały stare kadry. Test `tests/tools/store-assets.test.ts` porównuje cały zestaw, wymiary i format barw.

| Sklep i format | Katalog w `store/` | Wymiary | Liczba |
| --- | --- | ---: | ---: |
| Google Play, telefon | `google-play/telefon/` | 1920 × 1080 | 8 |
| Google Play, tablet 7″ | `google-play/tablet-7/` | 1920 × 1080 | 8 |
| Google Play, tablet 10″ | `google-play/tablet-10/` | 2560 × 1440 | 8 |
| App Store, iPhone 6,9″ | `app-store/iphone-6-9/` | 2868 × 1320 | 10 |
| App Store, iPad 13″ | `app-store/ipad-13/` | 2752 × 2064 | 10 |
| Google Play, grafika promocyjna | `google-play/grafika-promocyjna.png` | 1024 × 500 | 1 |
| Google Play, ikona | `google-play/ikona.png` | 512 × 512 | 1 |

- `01-kask-i-swiatla.png` pokazuje rowerzystę w zapiętym kasku z włączonymi lampkami na drodze dla rowerów. Ujęcie korzysta z podglądu nocy.
- `02-prowadzenie-na-przejsciu.png` pokazuje prowadzenie roweru po zebrze po zejściu z roweru przed wejściem.
- `03-plac-manewrowy.png` pokazuje ćwiczenie ósemki.
- `04-album-znakow.png` pokazuje A-7, B-20 i D-1. Gracz fotografuje znaki po zejściu z roweru i zatrzymaniu na chodniku.
- **Google Play** — `05-garaz-przeglad.png` pokazuje zakończony przegląd siedmiu elementów w Garażu Pana Kazika, w tym kasku, hamulca, dzwonka i tylnego odblasku (KASK-01, WYP-01–03, KONTROLA-01).
- **App Store** — `05-mapa-umiejetnosci.png` pokazuje nazwy ośmiu modułów bez danych profilu, odznak i wyników.
- `06-zakopane-bezpieczny-zjazd.png` pokazuje powolny zjazd we mgle, w zapiętym kasku i z włączonymi światłami (MAN-08, MSC-04).
- `07-wies-postoj-przed-torami.png` pokazuje oczekiwanie przed torami w trakcie przejazdu pociągu (MSC-01).
- `08-lodz-odstep-od-rikszy.png` pokazuje oczekiwanie po prawej stronie Piotrkowskiej z zachowaniem odstępu od nadjeżdżającej rikszy (MAN-14).
- **App Store** — `09-garaz-przeglad.png` przedstawia ten sam przegląd co kadr 05 w Google Play.
- **App Store** — `10-kolekcje.png` pokazuje znak C-13 i ciekawostkę o drodze dla rowerów po poprawnej odpowiedzi na zagadkę warszawskiej syrenki. Gracz zsiada z roweru przy figurce (ZNAK-C13).

Zrzuty i grafika promocyjna są zapisywane jako PNG RGB. Ikona PNG RGBA korzysta z generatora ikon M9. Ikona App Store pochodzi z zestawu ikon projektu iOS tworzonego przez `npm run assets:mobile`. [Wymagania grafik Google Play](https://support.google.com/googleplay/android-developer/answer/9866151) · [Wymiary zrzutów App Store](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/)

Przepisz nazwę, opis i kategorię z [`content/sklep.yaml`](../content/sklep.yaml). Pole `krotki_opis` jest krótkim opisem Google Play, a `slowa_kluczowe` służą do pola Keywords w App Store Connect. Limity wynoszą 30 znaków dla nazwy, 80 dla krótkiego opisu, 4000 dla pełnego i 100 dla słów kluczowych. Opis dotyczy gry offline bez reklam i zakupów za pieniądze. W Warsztacie wybór wyglądu postaci jest bezpłatny. Żetony z gry służą do wyboru ozdób. Build odrzuca wartości przekraczające limity lub zawierające zakazane nazwy.

Po M25 sprawdź w pełnym opisie także ćwiczenia w Miasteczku Ruchu Drogowego. Rondo i kontrapas można przejechać rowerem. Żeby rozpocząć scenkę pierwszej pomocy, w wolnej jeździe zsiądź z roweru i podejdź na środek placu przy szkole.

Po M26 pełny opis podaje liczbę znaków w Albumie Znaków. Test `tests/tools/store-copy.test.ts` porównuje ją z `content/znaki.yaml`. Znaki, których nie ma przy trasach, gracz fotografuje na planszach Alei znaków w Miasteczku. Kadr `04-album-znakow.png` pozostaje bez zmian.

## Checklista wydania

- [ ] **Krok wydawcy.** Potwierdź dane kont Google Play Console i Apple Developer / App Store Connect, identyfikatory paczek i dostęp do podpisywania.
- [ ] Ustal wersję gry w `package.json` i odpowiednim wpisie `package-lock.json`. Ustaw tę samą wersję jako Android `versionName` w `android/app/build.gradle` i iOS `MARKETING_VERSION` w ustawieniach Xcode (`CFBundleShortVersionString`). `npm test` sprawdza zgodność wersji. Zwiększ Android `versionCode` oraz iOS `CURRENT_PROJECT_VERSION` (`CFBundleVersion`) względem ostatnio wgranego buildu.
- [ ] **Krok wydawcy.** Uzyskaj od konsultanta potwierdzenie stanu prawnego w `content/przepisy.yaml` i `content/pytania.json`. Po recenzji i zgodzie na publikację wpisz jej autora oraz zakres w `content/o-grze.yaml`.
- [ ] **Krok wydawcy.** Uzupełnij i zatwierdź politykę prywatności oraz dane wydawcy z `legal/`. Dodaj adres polityki w obu sklepach. Jeśli adres jest widoczny w grze, sprawdź dostęp przez bramkę w Strefie Rodzica.
- [ ] Uruchom `npm run licenses:check`, `npm run lint`, `npm run format:check`, `npm run build`, `npm test`, `npm run test:e2e` i `npm run store:assets`. Zweryfikuj noty licencyjne w paczce oraz komplet 46 plików w `store/`.
- [ ] Przejrzyj wszystkie rozmiary. Sprawdź zapięty kask, lampki nocą i we mgle, prowadzenie na zebrze, dozwolone trasy i komplet sprawdzeń w Garażu. Wyklucz nicki, wyniki, rankingi, linki, logotypy i charakterystyczne oznaczenia pojazdów także w tle.
- [ ] Zbuduj paczkę poleceniem `VITE_RANKING_URL='' npm run build -- --mode mobile`. Wykonaj `npx cap sync` dla docelowych platform. Sprawdź na fizycznym telefonie i tablecie start w trybie samolotowym, ekran „O grze” oraz brak funkcji rankingów i klas w Strefie Rodzica.
- [ ] **Krok wydawcy.** Po uruchomieniu z siecią sprawdź na podpisanych paczkach brak wysyłki danych przy zmianie profilu, przeglądzie, zdobyciu figurki i grze w Sezonie. Uruchom grę ponownie offline i potwierdź lokalny zapis. Sprawdź usunięcie profilu testowego. Porównaj końcowy manifest Androida i raport prywatności iOS z [deklaracjami](../legal/deklaracje-sklepowe.md).
- [ ] Po synchronizacji Androida zapisz raport `(cd android && ./gradlew :app:dependencies --configuration releaseRuntimeClasspath) > gradle-release.txt` i uruchom `npm run licenses:check -- --strict --gradle-report gradle-release.txt`. Porównaj pakiety rozwiązane w Xcode z manifestem. Sprawdź obecność not natywnych w paczkach oraz w **O grze → Licencje komponentów zewnętrznych**. [Warstwa natywna Android/iOS](LICENCJE.md#warstwa-natywna-androidios)
- [ ] **Android, krok wydawcy.** Skonfiguruj Play App Signing oraz klucz przesyłania. Zbuduj i podpisz AAB z konfiguracją release w Gradle lub Android Studio. Prześlij do testów zamkniętych. Klucz i hasła przechowuj poza repozytorium.
- [ ] **iOS, krok wydawcy.** Skonfiguruj Team, certyfikaty i profile w Xcode na macOS. Utwórz podpisane archiwum Release dla urządzenia i prześlij je do App Store Connect. Sprawdź paczkę przez TestFlight.
- [ ] **Krok wydawcy — Google Play Families.** Zadeklaruj rzeczywistą grupę docelową dzieci w ustawieniach odbiorców. Uzupełnij IARC zgodnie z zawartością gry, zadeklaruj brak reklam i zakupów oraz wypełnij Data safety. Dla zweryfikowanego wariantu offline bez rankingów i klas zadeklaruj brak zbierania i udostępniania danych.
- [ ] **Krok wydawcy — Apple Kids Category.** Potwierdź grupę wiekową 9–11, bramkę przed linkami wychodzącymi oraz brak reklam, zakupów i zewnętrznej analityki. Uzupełnij klasyfikację wiekową i App Privacy jako „Data Not Collected” dla zweryfikowanego wariantu offline bez rankingów i klas.
- [ ] **Krok wydawcy.** W obu ankietach uwzględnij sceny edukacyjne bez przemocy, brak hazardu, płatnych losowań i publikacji treści użytkowników. Przed włączeniem klas lub raportu nauczyciela ponownie oceń zakres danych według sekcji o wariancie sieciowym w deklaracjach.
- [ ] **Krok wydawcy.** Porównaj opis z funkcjami paczki. Wgraj zrzuty do odpowiednich grup urządzeń oraz grafikę promocyjną i ikonę do Google Play. Obejrzyj podgląd kart obu sklepów.

Statystyki tygodnia z Mapy Umiejętności pozostają na urządzeniu we wszystkich wariantach. Bieżące liczniki i jedno poprzednie podsumowanie są częścią profilu. Nie zmieniają deklaracji zbierania danych w Data safety ani App Privacy. Przy teście usuwania profilu sprawdź też usunięcie tych statystyk.

W wydaniu z rankingami i klasami zweryfikuj osobno Data safety i App Privacy. W opisie danych o postępach w grze uwzględnij XP, opanowanie modułów i listę do 5 identyfikatorów przepisów do ćwiczenia powiązaną na serwerze z członkostwem w klasie. Nauczyciel otrzymuje zestawienie przepisów bez nicków z progiem co najmniej 3 uczniów na przepis. Deklaracje o braku zbierania danych dotyczą wyłącznie wariantu offline.

Jeśli konfiguracja wydania zmieni sposób użycia danych, dostosuj politykę prywatności i formularze do rzeczywistego działania paczki. [Założenia prywatności i klasyfikacji](09_prywatnosc_sklepy.md) · [Polityka licencji](LICENCJE.md)
