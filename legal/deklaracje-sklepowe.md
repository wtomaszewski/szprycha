# Dane graczy w deklaracjach sklepowych

**Szablon do weryfikacji przez wydawcę i prawnika** · wersja [numer] · platforma [system] · data [data]

## Wydanie mobilne offline po M17–M19

Dotyczy paczki `mobile` z pustym `VITE_RANKING_URL`. Gra nie uruchamia klienta rankingów ani klas. Panel nauczyciela nie wchodzi do paczki. Po sprawdzeniu podpisanej wersji na urządzeniu użyj poniższych odpowiedzi.

| Formularz               | Odpowiedź dla tego wariantu                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Google Play Data safety | Aplikacja nie zbiera danych użytkownika ani nie udostępnia ich innym podmiotom.                                     |
| Apple App Privacy       | „Data Not Collected”. Brak śledzenia. Użycie lokalnego magazynu ustawień jest opisane w manifeście prywatności iOS. |

Gra przechowuje na urządzeniu indeks profili, wygenerowany nick, awatar, przedział wieku, identyfikator profilu i postępy. Dotyczy to też opanowania zasad ćwiczonych w Garażu, zdjęć znaków z gry, identyfikatorów syrenek i krasnali, żetonów, ozdób z Warsztatu, ustawienia widoczności tytułu Legendy, zleceń i postępów Sezonu oraz ustawień minimapy. Zdjęcia pochodzą z obrazu gry. Gra nie korzysta z aparatu ani z lokalizacji urządzenia. Profil można usunąć w Strefie Rodzica.

### Klasyfikacja treści

Wydawca wypełnia IARC i ankietę wieku Apple dla faktycznej zawartości. W Apple Kids Category wybiera grupę 9–11 lat. Wynik klasyfikacji nadaje sklep.

- **Przemoc** — brak przemocy, krwi i drastycznych obrażeń. Niebezpieczna sytuacja zatrzymuje jazdę i uruchamia lekcję. Scenki pierwszej pomocy uczą bezpiecznej reakcji.
- **Hazard** — brak zakładów, symulacji hazardu i płatnych losowań. Dobór usterek i nagród nie wymaga stawki w pieniądzach ani żetonach. W Warsztacie gracz wybiera konkretną ozdobę za żetony zdobyte w grze. Brak reklam i zakupów za prawdziwe pieniądze.
- **Treści użytkowników i kontakt** — brak publikacji własnych treści, czatu i wymiany wiadomości. Nick pochodzi z generatora. Album jest lokalny. Linki wychodzące, jeśli skonfigurowane, są za bramką rodzica.

## Osobny wariant sieciowy — rankingi, klasy i raport nauczyciela

**Nie przenoś odpowiedzi offline do wydania z serwerem.** Sam fakt, że funkcja wymaga zgody, nie wyłącza jej z deklaracji. Przed włączeniem serwera zaktualizuj politykę i oba formularze.

- Po zgodzie rodzica dla danego profilu serwer rankingów otrzymuje UUID, wygenerowany nick, identyfikator awatara, wyniki i dane do ich sprawdzenia. Opcjonalnie otrzymuje flagę widoczności tytułu Legendy.
- Przy dołączeniu do klasy dochodzi kod klasy, później identyfikator członkostwa. Gra przesyła nick, XP i zbiorcze poziomy opanowania modułów M01–M08. Osobno oceń konto dorosłego w panelu internetowym, w tym e-mail. Etykiety przypisane uczniom przez nauczyciela pozostają w jego przeglądarce.
- Przy dołączeniu i aktualizacji wyników klasy gra wysyła też listę do 5 różnych identyfikatorów przepisów do powtórki (`practiceRuleIds`). Wybiera przepisy, które uczeń już ćwiczył i opanował najsłabiej. Pomija te, dla których uczeń osiągnął próg opanowania. Szczegółowe odpowiedzi i oceny poszczególnych przepisów pozostają na urządzeniu.

### Raport klasy

**Przechowywanie.** Serwer przechowuje ostatnią listę ucznia i oznaczenia wskazań pomijanych po resecie do czasu usunięcia członkostwa. Dane nie wygasają automatycznie. Nowa lista zastępuje poprzednią. Pusta lista czyści wskazania. Reset klasy wyłącza dotychczasowe wskazania z raportu, zachowując je jako stan początkowy.

**Dostęp.** Raport widzi tylko nauczyciel prowadzący klasę. Zawiera on do 10 najczęściej wskazywanych przepisów wraz z liczbą uczniów. Każdy przepis musi pojawić się na listach co najmniej 3 różnych uczniów. Raport nie zawiera nicków, etykiet ani identyfikatorów uczniów. Indywidualne listy nie są dostępne w tabeli wyników z nickami. Uczniowie nie otrzymują raportu.

**Usuwanie.** Wyłączenie rankingów wstrzymuje synchronizację i pozostawia zapis na serwerze. Opuszczenie klasy lub usunięcie profilu z serwera usuwa członkostwo wraz z listą i stanem początkowym. Usunięcie klasy lub konta nauczyciela usuwa te dane dla wszystkich członków usuwanych klas.

### Ponowna ocena deklaracji

W Data safety oceń identyfikatory użytkownika, aktywność w aplikacji i udostępnianie. W App Privacy oceń identyfikator użytkownika, dane rozgrywki i ich powiązanie z użytkownikiem. Potwierdź cele użycia, opcjonalność, odbiorców, szyfrowanie transmisji, logi, retencję i usuwanie danych. Porównaj z [audytem przepływu danych](../docs/09_prywatnosc_sklepy.md) i [checklistą wydawcy](../docs/BUILD_STORE.md).
