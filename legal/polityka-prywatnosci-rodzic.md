# Polityka prywatności dla rodzica

**SZABLON do weryfikacji przez prawnika**

- **Administrator** [pełna nazwa]
- **Adres** [adres pocztowy]
- **Kontakt w sprawach danych** [adres e-mail]
- **Data obowiązywania** [data]
- **Wersja gry** [wersja]

## Wspólne urządzenie

Na urządzeniu można mieć do czterech profili. Każdy użytkownik może wybrać dowolny z nich i zobaczyć jego postęp. Na urządzeniu zostają lista profili z czasem ostatniego użycia, żetony i wyposażenie Warsztatu, zadania Sezonu, naklejki, szczegóły odpowiedzi w quizie oraz ustawienia minimapy, kamery, tempa gry, podpowiedzi i dostępności.

„Usuń profil z urządzenia” w Strefie Rodzica po potwierdzeniu usuwa wybrany zapis i jego wpis na liście. Pozostałe profile zostają. Jeśli profil korzystał z rankingów i nadal ma dane do usunięcia na serwerze, gra najpierw czeka na potwierdzenie z serwera. Po błędzie zachowuje profil na urządzeniu, aby rodzic mógł ponowić próbę.

## Wariant A — wydanie bez rankingów

Gra nie zbiera danych graczy ani nie przesyła profilu lub postępów z urządzenia. Zapis gry, losowy identyfikator profilu (UUID), wygenerowany nick, identyfikator awatara, ustawienia i opcjonalny przedział wieku są przechowywane na urządzeniu. Przedział wieku dobiera wskazówki w grze. Zapis można usunąć w ustawieniach danych aplikacji lub witryny na urządzeniu.

Gra nie zawiera reklam, zewnętrznej analityki ani czatu. Linki do polityki prywatności i strony projektu są dostępne w Strefie Rodzica. Przed publikacją uzupełnij osobną informację o logach hostingu i działaniu stron otwieranych z tego miejsca, jeśli takie dane są przetwarzane.

## Wariant B — wydanie z rankingami

Gra działa lokalnie. Rankingi online są domyślnie wyłączone. Rodzic może włączyć je w Strefie Rodzica. Zgoda dotyczy tylko wybranego profilu. Do usługi rankingu trafiają UUID profilu, wygenerowany nick, identyfikator awatara, wyniki i dane do ich sprawdzenia (m.in. wersja trasy, ziarno losowania i skrót danych wejściowych). Serwer obsługujący tytuł „Legenda Szprychy” może otrzymać informację, czy wyświetlać tytuł przy nicku. Po ukryciu tytułu gra aktualizuje tę informację przy kolejnej synchronizacji. Przedział wieku i pozostałe dane zapisane w grze zostają na urządzeniu. W rankingu inni gracze widzą [uzupełnij zakres publicznych danych, np. nick, awatar i wynik].

Dane rankingu są przechowywane na serwerze w UE [operator, państwo, podmioty przetwarzające]. Cel przetwarzania: prowadzenie rankingów. Podstawa prawna: [uzupełnij]. Okres przechowywania: [uzupełnij]. Dane techniczne połączenia i logi: [uzupełnij po weryfikacji hostingu].

Rodzic może wyłączyć ranking w Strefie Rodzica. Przycisk „Usuń profil z serwera” usuwa jednym naciśnięciem profil rankingowy i jego wyniki oraz tytuł z usługi. [Uzupełnij zasady usuwania z kopii zapasowych i termin wykonania.] Na urządzeniu gra nadal może zachować lokalne postępy.

### Klasa i konto nauczyciela

Rodzic może zatwierdzić dołączenie do klasy kodem od nauczyciela. Serwer wiąże losowy identyfikator profilu z klasą oraz przechowuje wygenerowany nick, XP i wyniki opanowania modułów. Nick i wyniki klasy są widoczne dla jej członków oraz nauczyciela, który prowadzi klasę. Rodzic może opuścić klasę w Strefie Rodzica. Usunięcie profilu z serwera obejmuje też członkostwo i wyniki klasy. Wyłączenie rankingów wstrzymuje synchronizację. [Uzupełnij zasady udziału w klasie i role administratora oraz szkoły.]

Przy włączonych rankingach gra podczas dołączania do klasy i aktualizacji postępów przesyła także listę do 5 przepisów do ćwiczenia. Serwer zapisuje przy członkostwie wyłącznie ich identyfikatory, bez liczby, czasu ani miejsca błędów. Lista pomaga nauczycielowi zaplanować lekcję. Nauczyciel widzi osobny raport zbiorczy bez nicków. Pokazuje on do 10 przepisów i liczbę uczniów przy każdym z nich, jeśli wskazało go co najmniej 3 uczniów. Inni uczniowie nie dostają list ani raportu. Reset klasy wyłącza wcześniejsze wskazania z zestawienia. Opuszczenie klasy, usunięcie profilu z serwera, klasy lub konta nauczyciela usuwa powiązane listy.

Pełnoletni nauczyciel podaje adres e-mail i hasło. Serwer zapisuje adres, sól i skrót hasła oraz dane potrzebne do obsługi sesji i klas. Nauczyciel może usunąć konto wraz z klasami i ich wynikami. Może też zapisać własne etykiety dla nicków lokalnie w przeglądarce panelu. Etykiety nigdy nie są wysyłane do usługi. [Uzupełnij zasady stosowania etykiet przez szkołę oraz cel, podstawę prawną, retencję konta i zasady usuwania kopii.]

Zakres praw oraz sposób ich realizacji: [uzupełnij dostęp, sprostowanie, usunięcie, ograniczenie, przenoszenie, sprzeciw i wycofanie zgody stosownie do podstawy]. Skargę można złożyć do [właściwy organ nadzorczy].

## Do publikacji

Wybierz wariant zgodny z wydaniem i usuń tekst roboczy. Wariant B wymaga działającego serwera, zgody rodzica i funkcji usuwania. Po publikacji zaktualizuj deklaracje w sklepach zgodnie z faktycznym działaniem wydania.
